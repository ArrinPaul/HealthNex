import { NextRequest } from 'next/server';
import { JWTService } from '@/lib/jwt';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../../../convex/_generated/api';
import { ROLES } from '../../../../../../../convex/roles';
import { privateJsonResponse } from '@/lib/apiResponse';

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const isValidUrl = convexUrl && (convexUrl.startsWith('http://') || convexUrl.startsWith('https://'));
const convex = new ConvexHttpClient(isValidUrl ? convexUrl : 'https://placeholder.convex.cloud');

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetUserId } = await params;

    const token = JWTService.extractTokenFromRequest(request);
    if (!token) {
      return privateJsonResponse({ error: 'Unauthorized: Authentication required' }, { status: 401 });
    }

    const payload = JWTService.verifyToken(token);
    if (!payload || payload.role !== ROLES.ADMIN) {
      return privateJsonResponse(
        { error: 'Forbidden: Only administrators can retrieve verification documents' },
        { status: 403 }
      );
    }

    // Convex ids are letters and digits; a short or odd value cannot be a user.
    if (!/^[A-Za-z0-9_-]{5,64}$/.test(targetUserId)) {
      return privateJsonResponse({ error: 'User not found' }, { status: 404 });
    }

    const result = await convex.query(api.users.getVerificationDocumentUrl, {
      token,
      targetUserId: targetUserId as any,
    });

    const isStreamRequested = request.nextUrl.searchParams.get('stream') === 'true';

    if (isStreamRequested) {
      if (!result?.url) {
        return privateJsonResponse(
          {
            error: result?.isLegacy
              ? 'Legacy registration: Document was not stored in cloud storage'
              : 'No document was uploaded with this request',
            isLegacy: Boolean(result?.isLegacy),
            fileName: result?.fileName || null,
          },
          { status: 404 }
        );
      }

      // Stream the binary asset server-to-server to avoid exposing signed Convex storage bearer URL (SEC-STOR-01)
      const fileRes = await fetch(result.url, { signal: AbortSignal.timeout(30000) });
      if (!fileRes.ok) {
        return privateJsonResponse(
          { error: 'Failed to retrieve credential document from storage service.' },
          { status: 502 }
        );
      }

      const safeName = (result.fileName || 'credential_document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
      const contentType = fileRes.headers.get('content-type') || 'application/pdf';

      const headers = new Headers();
      headers.set('Content-Type', contentType);
      headers.set('Content-Disposition', `inline; filename="${safeName}"`);
      headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      headers.set('Pragma', 'no-cache');
      headers.set('X-Content-Type-Options', 'nosniff');
      const contentLength = fileRes.headers.get('content-length');
      if (contentLength) {
        headers.set('Content-Length', contentLength);
      }

      return new Response(fileRes.body, {
        status: 200,
        headers,
      });
    }

    return privateJsonResponse({
      success: true,
      url: result?.url || null,
      fileName: result?.fileName || null,
      isLegacy: Boolean(result?.isLegacy),
    });
  } catch (error: any) {
    // A well-formed id that is not a user (or not an id for this table) is "not found", not a server error.
    if (/Target user not found|ArgumentValidationError|Invalid argument/i.test(String(error?.message))) {
      return privateJsonResponse({ error: 'User not found' }, { status: 404 });
    }
    console.error('Failed to retrieve credential document URL:', error);
    return privateJsonResponse(
      { error: 'Failed to retrieve verification document' },
      { status: 500 }
    );
  }
}
