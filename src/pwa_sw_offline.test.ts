import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('HEA-6 / HNX-PWA-01: Serwist Service Worker, Cache-Control & Offline Functionality', () => {
  const rootDir = process.cwd();
  const swPath = path.join(rootDir, 'src', 'app', 'sw.ts');
  const manifestPath = path.join(rootDir, 'public', 'manifest.json');
  const offlineHtmlPath = path.join(rootDir, 'public', 'offline.html');
  const nextConfigPath = path.join(rootDir, 'next.config.ts');
  const authContextPath = path.join(rootDir, 'src', 'contexts', 'AuthContext.tsx');

  describe('1. Service Worker & Serwist NetworkOnly Bypass for /api/* Routes', () => {
    it('verifies src/app/sw.ts exists and enforces NetworkOnly for all same-origin /api/* routes', () => {
      expect(fs.existsSync(swPath)).toBe(true);
      const swCode = fs.readFileSync(swPath, 'utf8');

      // Check for NetworkOnly import from serwist
      expect(swCode).toMatch(/import\s*\{[^}]*NetworkOnly[^}]*\}\s*from\s*["']serwist["']/);

      // Check runtimeCaching config with NetworkOnly matcher for /api/
      expect(swCode).toMatch(/sameOrigin\s*&&\s*pathname\.startsWith\(["']\/api\/["']\)/);
      expect(swCode).toMatch(/handler:\s*new\s+NetworkOnly\(\)/);

      // Check that the legacy apis cache rule is removed/filtered out
      expect(swCode).toMatch(/handler\.cacheName\s*===\s*["']apis["']/);
    });

    it('verifies activate event purges legacy apis caches upon SW activation', () => {
      const swCode = fs.readFileSync(swPath, 'utf8');
      expect(swCode).toContain('self.addEventListener("activate"');
      expect(swCode).toMatch(/name\s*===\s*["']apis["']\s*\|\|\s*name\.startsWith\(["']serwist-apis["']\)/);
      expect(swCode).toMatch(/caches\.delete\(name\)/);
    });

    it('verifies sw.ts configures offline fallbacks and setCatchHandler for document requests', () => {
      const swCode = fs.readFileSync(swPath, 'utf8');
      expect(swCode).toContain('fallbacks:');
      expect(swCode).toContain('url: "/offline.html"');
      expect(swCode).toMatch(/request\.destination\s*===\s*["']document["']/);
      expect(swCode).toContain('serwist.setCatchHandler');
      expect(swCode).toContain('serwist.matchPrecache("/offline.html")');
    });
  });

  describe('2. Sensitive Cache Purge on Logout', () => {
    it('verifies sw.ts listens for LOGOUT and PURGE_SENSITIVE_DATA messages and purges caches', () => {
      const swCode = fs.readFileSync(swPath, 'utf8');
      expect(swCode).toContain('self.addEventListener("message"');
      expect(swCode).toMatch(/event\.data\.type\s*===\s*["']PURGE_SENSITIVE_DATA["']\s*\|\|\s*event\.data\.type\s*===\s*["']LOGOUT["']/);
      expect(swCode).toContain('name.includes("rsc")');
      expect(swCode).toContain('name.includes("pages")');
      expect(swCode).toContain('name.includes("next-data")');
      expect(swCode).toContain('name.includes("others")');
    });

    it('verifies AuthContext.tsx purges sensitive caches and notifies SW on logout', () => {
      expect(fs.existsSync(authContextPath)).toBe(true);
      const authCode = fs.readFileSync(authContextPath, 'utf8');

      // Logout function should message service worker with LOGOUT
      expect(authCode).toContain("navigator.serviceWorker.controller.postMessage({ type: 'LOGOUT' })");

      // Logout function should purge window.caches
      expect(authCode).toContain('window.caches.keys()');
      expect(authCode).toContain("name === 'apis'");
      expect(authCode).toContain("name.startsWith('serwist-apis')");
      expect(authCode).toContain("name.includes('rsc')");
      expect(authCode).toContain("name.includes('pages')");
      expect(authCode).toContain("name.includes('next-data')");
      expect(authCode).toContain("name.includes('others')");
      expect(authCode).toContain('window.caches.delete(name)');
    });
  });

  describe('3. Offline Fallback Page Inspection (public/offline.html)', () => {
    it('verifies public/offline.html is a well-formed, styled, responsive HTML document', () => {
      expect(fs.existsSync(offlineHtmlPath)).toBe(true);
      const html = fs.readFileSync(offlineHtmlPath, 'utf8');

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0">');
      expect(html).toContain('<title>Offline - Health Surveillance</title>');
      expect(html).toContain("You're Offline");
      expect(html).toContain('window.location.reload()');
      expect(html).toContain('Submit reports offline');
      expect(html).toContain('Auto-sync when online');
    });
  });

  describe('4. PWA Web App Manifest (public/manifest.json)', () => {
    it('verifies manifest.json contains required PWA fields and valid JSON structure', () => {
      expect(fs.existsSync(manifestPath)).toBe(true);
      const raw = fs.readFileSync(manifestPath, 'utf8');
      const manifest = JSON.parse(raw);

      expect(manifest.name).toBeTruthy();
      expect(manifest.short_name).toBeTruthy();
      expect(manifest.start_url).toBe('/');
      expect(manifest.display).toBe('standalone');
      expect(manifest.background_color).toBeTruthy();
      expect(manifest.theme_color).toBeTruthy();
      expect(Array.isArray(manifest.icons)).toBe(true);
      expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

      // Verify each referenced icon exists on disk
      for (const icon of manifest.icons) {
        expect(icon.src).toBeTruthy();
        expect(icon.sizes).toBeTruthy();
        expect(icon.type).toBe('image/png');

        const iconFilePath = path.join(rootDir, 'public', icon.src.replace(/^\//, ''));
        expect(fs.existsSync(iconFilePath)).toBe(true);
      }
    });

    it('verifies next.config.ts configures appropriate Cache-Control and Content-Type headers for manifest.json', () => {
      expect(fs.existsSync(nextConfigPath)).toBe(true);
      const configCode = fs.readFileSync(nextConfigPath, 'utf8');

      expect(configCode).toContain("source: '/manifest.json'");
      expect(configCode).toContain("key: 'Content-Type', value: 'application/manifest+json'");
      expect(configCode).toMatch(/key:\s*['"]Cache-Control['"],\s*value:\s*['"]public,\s*max-age=\d+['"]/);
    });

    it('verifies next.config.ts integrates withSerwist with swSrc and swDest', () => {
      const configCode = fs.readFileSync(nextConfigPath, 'utf8');
      expect(configCode).toContain('withSerwistInit');
      expect(configCode).toContain('swSrc: "src/app/sw.ts"');
      expect(configCode).toContain('swDest: "public/sw.js"');
      expect(configCode).toContain('export default withSerwist(nextConfig)');
    });
  });
});
