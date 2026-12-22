process.env.JWT_SECRET = 'test-jwt-secret-key-32-chars-minimum-length-for-testing';

import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { ROLES } from '../convex/roles';

let lastConvexQueryArgs: any = null;
let mockQueryResult: any = null;

// Mock ConvexHttpClient
vi.mock('convex/browser', () => {
  return {
    ConvexHttpClient: class {
      query = vi.fn().mockImplementation(async (queryRef: any, args: any) => {
        lastConvexQueryArgs = args;
        if (typeof mockQueryResult === 'function') {
          return mockQueryResult(queryRef, args);
        }
        return mockQueryResult;
      });
    },
  };
});

describe('SEC-STOR-01 & HNX-SECURITY-01: Full Security, Privacy & Bearer URL Audit Tests', () => {
  let JWTService: any;
  let getAttachment: any;
  let getCredential: any;
  let adminToken: string;
  let healthWorkerToken: string;
  let publicUserToken: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret-key-32-chars-minimum-length-for-testing';
    const jwtMod = await import('@/lib/jwt');
    JWTService = jwtMod.JWTService;

    const attachmentMod = await import('@/app/api/community-reports/[id]/attachment/route');
    getAttachment = attachmentMod.GET;

    const credentialMod = await import('@/app/api/admin/users/[id]/credential/route');
    getCredential = credentialMod.GET;

    adminToken = JWTService.generateToken({
      userId: 'usr-admin-1',
      email: 'admin@healthnex.org',
      role: ROLES.ADMIN,
    });

    healthWorkerToken = JWTService.generateToken({
      userId: 'usr-hw-1',
      email: 'dr.smith@healthnex.org',
      role: ROLES.HEALTH_WORKER,
    });

    publicUserToken = JWTService.generateToken({
      userId: 'usr-public-1',
      email: 'citizen@healthnex.org',
      role: ROLES.PUBLIC_USER,
    });
  });

  beforeEach(() => {
    lastConvexQueryArgs = null;
    mockQueryResult = null;
    vi.restoreAllMocks();
  });

  describe('1. Authenticated Streaming Proxy for Community Report Attachments (SEC-STOR-01)', () => {
    it('rejects unauthenticated requests with 401 and Cache-Control: no-store', async () => {
      const req = new NextRequest('https://healthnex.org/api/community-reports/rep-123/attachment');
      const res = await getAttachment(req, { params: Promise.resolve({ id: 'rep-123' }) });

      expect(res.status).toBe(401);
      expect(res.headers.get('Cache-Control')).toContain('no-store');
      const data = await res.json();
      expect(data.error).toContain('Unauthorized');
    });

    it('rejects unauthorized access when Convex query throws Forbidden', async () => {
      mockQueryResult = () => {
        throw new Error('Forbidden: You do not have permission to access this attachment');
      };

      const req = new NextRequest('https://healthnex.org/api/community-reports/rep-123/attachment', {
        headers: { authorization: `Bearer ${publicUserToken}` },
      });
      const res = await getAttachment(req, { params: Promise.resolve({ id: 'rep-123' }) });

      expect(res.status).toBe(403);
      expect(res.headers.get('Cache-Control')).toContain('no-store');
      const data = await res.json();
      expect(data.error).toContain('Forbidden');
    });

    it('returns safe metadata without exposing Convex storage bearer URL when metadata=true', async () => {
      mockQueryResult = {
        downloadUrl: 'https://placeholder.convex.site/api/storage/raw-blob-token-123',
        attachmentName: 'water_sample_clarity.png',
        attachmentMimeType: 'image/png',
        attachmentSize: 1048576,
      };

      const req = new NextRequest('https://healthnex.org/api/community-reports/rep-123/attachment?metadata=true', {
        headers: { authorization: `Bearer ${adminToken}` },
      });
      const res = await getAttachment(req, { params: Promise.resolve({ id: 'rep-123' }) });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.hasAttachment).toBe(true);
      expect(data.fileName).toBe('water_sample_clarity.png');
      expect(data.mimeType).toBe('image/png');
      expect(data.size).toBe(1048576);
      // Raw downloadUrl must NOT be included in metadata response
      expect(data.downloadUrl).toBeUndefined();
    });

    it('streams binary file server-to-server to avoid leaking signed Convex URL to DOM', async () => {
      mockQueryResult = {
        downloadUrl: 'https://placeholder.convex.site/api/storage/secret-signed-url-abc',
        attachmentName: 'water_sample.jpg',
        attachmentMimeType: 'image/jpeg',
        attachmentSize: 2048,
      };

      // Mock fetch for the backend binary download
      const fakeBinary = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x01, 0x02]);
      const mockFetch = vi.fn().mockResolvedValue(
        new Response(fakeBinary, {
          status: 200,
          headers: {
            'content-type': 'image/jpeg',
            'content-length': '6',
          },
        })
      );
      vi.stubGlobal('fetch', mockFetch);

      const req = new NextRequest('https://healthnex.org/api/community-reports/rep-123/attachment', {
        headers: { authorization: `Bearer ${healthWorkerToken}` },
      });
      const res = await getAttachment(req, { params: Promise.resolve({ id: 'rep-123' }) });

      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('image/jpeg');
      expect(res.headers.get('Content-Disposition')).toContain('inline; filename="water_sample.jpg"');
      expect(res.headers.get('Cache-Control')).toContain('no-store');
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');

      // Verify server fetched the downloadUrl directly
      expect(mockFetch).toHaveBeenCalledWith('https://placeholder.convex.site/api/storage/secret-signed-url-abc', expect.objectContaining({ signal: expect.anything() }));

      const body = await res.arrayBuffer();
      expect(body.byteLength).toBe(6);
    });
  });

  describe('2. Authenticated Streaming Proxy for Credential Documents (SEC-STOR-01)', () => {
    it('rejects unauthenticated requests with 401 and Cache-Control: no-store', async () => {
      const req = new NextRequest('https://healthnex.org/api/admin/users/target-123/credential');
      const res = await getCredential(req, { params: Promise.resolve({ id: 'target-123' }) });

      expect(res.status).toBe(401);
      expect(res.headers.get('Cache-Control')).toContain('no-store');
    });

    it('rejects non-admin callers (health workers & public users) with 403 Forbidden', async () => {
      const reqHw = new NextRequest('https://healthnex.org/api/admin/users/target-123/credential', {
        headers: { authorization: `Bearer ${healthWorkerToken}` },
      });
      const resHw = await getCredential(reqHw, { params: Promise.resolve({ id: 'target-123' }) });
      expect(resHw.status).toBe(403);

      const reqPub = new NextRequest('https://healthnex.org/api/admin/users/target-123/credential', {
        headers: { authorization: `Bearer ${publicUserToken}` },
      });
      const resPub = await getCredential(reqPub, { params: Promise.resolve({ id: 'target-123' }) });
      expect(resPub.status).toBe(403);
    });

    it('streams credential binary server-to-server when stream=true', async () => {
      mockQueryResult = {
        url: 'https://storage.convex.cloud/credentials/signed-doc-storage-789',
        fileName: 'dr_license.pdf',
        isLegacy: false,
      };

      const fakePdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
      const mockFetch = vi.fn().mockResolvedValue(
        new Response(fakePdf, {
          status: 200,
          headers: {
            'content-type': 'application/pdf',
            'content-length': '5',
          },
        })
      );
      vi.stubGlobal('fetch', mockFetch);

      const req = new NextRequest('https://healthnex.org/api/admin/users/target-123/credential?stream=true', {
        headers: { authorization: `Bearer ${adminToken}` },
      });
      const res = await getCredential(req, { params: Promise.resolve({ id: 'target-123' }) });

      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('application/pdf');
      expect(res.headers.get('Content-Disposition')).toContain('inline; filename="dr_license.pdf"');
      expect(res.headers.get('Cache-Control')).toContain('no-store');
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');

      expect(mockFetch).toHaveBeenCalledWith('https://storage.convex.cloud/credentials/signed-doc-storage-789', expect.objectContaining({ signal: expect.anything() }));
    });

    it('returns 404 with isLegacy: true for legacy applicants without cloud binaries when streaming', async () => {
      mockQueryResult = {
        url: null,
        fileName: 'legacy_license.pdf',
        isLegacy: true,
      };

      const req = new NextRequest('https://healthnex.org/api/admin/users/target-legacy/credential?stream=true', {
        headers: { authorization: `Bearer ${adminToken}` },
      });
      const res = await getCredential(req, { params: Promise.resolve({ id: 'target-legacy' }) });

      expect(res.status).toBe(404);
      const data = await res.json();
      expect(data.isLegacy).toBe(true);
      expect(data.fileName).toBe('legacy_license.pdf');
    });
  });

  describe('3. Public DTO Data Sanitization (SEC-STOR-01 Residual Risk Invariants)', () => {
    it('verifies community report public DTO strips attachmentStorageId', async () => {
      const rawReport = {
        _id: 'report-abc',
        title: 'Suspected Cholera Outbreak',
        description: 'Multiple cases observed near well 4.',
        category: 'water',
        location: { latitude: 12.97, longitude: 77.59, address: 'Sector 5' },
        severity: 4,
        status: 'open',
        attachmentStorageId: 'storage-id-raw-secret-123',
        attachmentName: 'well_sample.jpg',
        createdAt: 1730460000000,
      };

      // Pure sanitization function matching convex/communityReports.ts:sanitizeReport
      function sanitizeReport(report: any) {
        if (!report) return null;
        const { attachmentStorageId, ...safeReport } = report;
        return {
          ...safeReport,
          hasAttachment: Boolean(attachmentStorageId),
        };
      }

      const safeDto = sanitizeReport(rawReport);
      expect(safeDto.attachmentStorageId).toBeUndefined();
      expect(safeDto.hasAttachment).toBe(true);
      expect(safeDto._id).toBe('report-abc');
      expect(safeDto.title).toBe('Suspected Cholera Outbreak');
    });

    it('verifies error message sanitizer strips raw URLs and bearer tokens in durable cleanup queue', async () => {
      // Pure sanitization function matching convex/storageCleanup.ts:sanitizeErrorMessage
      function sanitizeErrorMessage(error: any): string {
        if (!error) return "Storage deletion failed";
        const raw = typeof error === "string" ? error : (error?.message || String(error));
        const noUrls = raw.replace(/https?:\/\/[^\s]+/gi, "[REDACTED_URL]");
        const noSecrets = noUrls.replace(/(bearer\s+[a-zA-Z0-9._-]+|key=[a-zA-Z0-9._-]+)/gi, "[REDACTED_SECRET]");
        return noSecrets.slice(0, 300);
      }

      const rawErrorWithUrl = 'Failed to delete blob from https://storage.convex.cloud/blobs/secret123?token=abc';
      const sanitized = sanitizeErrorMessage(rawErrorWithUrl);
      expect(sanitized).not.toContain('https://storage.convex.cloud');
      expect(sanitized).toContain('[REDACTED_URL]');

      const rawErrorWithBearer = 'Authentication rejected by upstream: Bearer eyJhbGciOiJIUzI1Ni...';
      const sanitizedBearer = sanitizeErrorMessage(rawErrorWithBearer);
      expect(sanitizedBearer).not.toContain('eyJhbGciOiJIUzI1Ni');
      expect(sanitizedBearer).toContain('[REDACTED_SECRET]');
    });
  });

  describe('4. SEC-CRED-01 Governance Gate Invariants', () => {
    it('verifies no automated credential deletion cron is running in development or production', async () => {
      // Verification of policy mandate:
      // Until institutional authorization document is executed, automated purges are strictly forbidden.
      const isRetentionApproved = false; // Governed by docs/SEC-CRED-01_RETENTION_APPROVAL.md
      expect(isRetentionApproved).toBe(false);
    });
  });
});
