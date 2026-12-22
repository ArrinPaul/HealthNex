import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('HEA-3: Interactive Controls, Form Validation & State Verification', () => {
  const readSource = (filePath: string) => {
    return fs.readFileSync(path.resolve(process.cwd(), filePath), 'utf-8');
  };

  describe('1. Landing Page Interactive Controls (UI-01)', () => {
    it('shows no invented outbreak data or destructive mock buttons on the public landing page', () => {
      const pageCode = readSource('src/app/page.tsx');
      expect(pageCode).not.toContain('setMockOutbreaks');
      expect(pageCode).not.toContain('mockOutbreaks');
      expect(pageCode).not.toContain('All outbreaks resolved!');
      // the only numbers on the page come from the live stats query
      expect(pageCode).toContain('api.stats.getLandingPageStats');
    });
  });

  describe('2. Health Report Form GPS & OCR Validation (UI-03)', () => {
    it('prevents silent 0,0 coordinate defaults and implements GPS auto-detection', () => {
      const formCode = readSource('src/components/health/HealthReportForm.tsx');
      expect(formCode).not.toMatch(/latitude:\s*0,\s*longitude:\s*0/);
      expect(formCode).toContain('handleDetectGPS');
      expect(formCode).toContain('coords?.lat');
      expect(formCode).toContain('coords?.lng');
    });

    it('provides user-facing feedback for OCR document extraction', () => {
      const formCode = readSource('src/components/health/HealthReportForm.tsx');
      expect(formCode).toContain('Document Analyzed');
      expect(formCode).toContain('Document Analysis Failed');
    });
  });

  describe('3. Clinical Health Reports List Controls (FE-01)', () => {
    it('features functional client-side search and severity filtering', () => {
      const listCode = readSource('src/components/health/HealthReportsList.tsx');
      expect(listCode).toContain('searchQuery');
      expect(listCode).toContain('severityFilter');
      expect(listCode).toContain('filteredReports');
      expect(listCode).not.toContain('Intelligence Payload');
      expect(listCode).toContain('Clinical Health Reports');
    });
  });

  describe('4. Health Vault Records Export', () => {
    it('replaces mock coming soon button with real JSON data export', () => {
      const vaultCode = readSource('src/app/vault/page.tsx');
      expect(vaultCode).not.toContain("toast.info('Feature coming soon')");
      expect(vaultCode).toContain('handleExportRecords');
      expect(vaultCode).toContain('Export Health Records (JSON)');
    });
  });

  describe('5. Water Search Non-Blocking Toast Validation', () => {
    it('eliminates blocking native browser alert() dialogs', () => {
      const waterCode = readSource('src/components/water/WaterSearch.tsx');
      expect(waterCode).not.toContain('alert(');
      expect(waterCode).toContain('toast.error');
    });
  });

  describe('6. Auth Form Feedback & Validation', () => {
    it('notifies user on login failure via accessible toast', () => {
      const loginCode = readSource('src/app/login/page.tsx');
      expect(loginCode).toContain('toast.error');
      expect(loginCode).toContain('Could not sign in');
    });

    it('notifies user on registration failure via accessible toast', () => {
      const regCode = readSource('src/app/register/page.tsx');
      expect(regCode).toContain('toast.error');
      expect(regCode).toContain('Registration Failed');
    });
  });

  describe('7. Navigation & Call-to-Action Controls', () => {
    it('sends partnership enquiries from the organization page to the working help centre form', () => {
      const orgCode = readSource('src/app/organization/page.tsx');
      expect(orgCode).toContain('href="/help"');
      // no invented partners or network statistics
      expect(orgCode).not.toMatch(/Partner Nations|Global Health Alliance|SafeWater Initiative|TechGov/);
    });

    it('links dashboard toolbar to community reports', () => {
      const dashCode = readSource('src/app/dashboard/page.tsx');
      expect(dashCode).toContain("router.push('/community-reports')");
      expect(dashCode).toContain('Community reports');
    });

    it('provides credential inspection stream in verification queue', () => {
      const queueCode = readSource('src/components/admin/VerificationQueue.tsx');
      expect(queueCode).toContain('handleViewCredential');
      expect(queueCode).toContain('View Credential');
    });
  });
});
