// The site's addresses, against the built site served by the local server
// (contracts/site.md HTTP behavior, research R3).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, test, vi } from 'vitest';
import { builtSite, serveBuilt } from './helpers/site.ts';
import { openPage } from './helpers/browser.ts';
import { REPO_ROOT } from './helpers/copy.ts';

vi.setConfig({ testTimeout: 60_000 });

type Response = { status: number; headers: http.IncomingHttpHeaders; body: Buffer };

// A raw HTTP request, with no redirect following or decompression.
function request(base: string, target: string, { method = 'GET', headers = {} }: { method?: string; headers?: Record<string, string> } = {}): Promise<Response> {
  const { hostname, port } = new URL(base);
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname, port, path: target, method, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

const builtFile = (file: string) => fs.readFileSync(path.join(builtSite().dir, file));

// Whether a Cache-Control value lets a cache store the response.
const allowsStoring = (value: string | undefined) => value !== undefined && !/no-store/i.test(value);

describe('004-cv-page-FR-017: the CV page answers at /cv, with or without a trailing slash, a query or a fragment', () => {
  test('/cv, /cv/, /cv?x=1 and /cv#a answer 200 with the same page', async () => {
    const { url } = await serveBuilt();
    const page = builtFile('cv.html');
    for (const target of ['/cv', '/cv/', '/cv?x=1', '/cv#a']) {
      const response = await request(url, target);
      expect(response.status, target).toBe(200);
      expect(response.body.equals(page), target).toBe(true);
    }
  });

  test('/cv/ declares the same canonical address as /cv, at the domain', async () => {
    const { url } = await serveBuilt();
    const html = (await request(url, '/cv/')).body.toString('utf8');
    expect(html).toContain('<link rel="canonical" href="https://alexprofir.dev/cv"/>');
  });
});

describe('005-os-shell-FR-001 005-os-shell-FR-050: the site root is a page', () => {
  test('/ and / with a query answer 200 with the shell, revalidated on every visit', async () => {
    const { url } = await serveBuilt();
    const page = builtFile('index.html');
    for (const target of ['/', '/?utm_source=x']) {
      const response = await request(url, target);
      expect(response.status, target).toBe(200);
      expect(response.headers['content-type'], target).toBe('text/html; charset=utf-8');
      expect(response.headers['cache-control'], target).toBe('no-cache');
      expect(response.body.equals(page), target).toBe(true);
      expect(response.body.toString('utf8'), target).toMatch(/<div id="os"/);
    }
  });

  test('/index.html is not found', async () => {
    const { url } = await serveBuilt();
    const response = await request(url, '/index.html');
    expect(response.status).toBe(404);
    expect(response.body.equals(builtFile('404.html'))).toBe(true);
  });

  test('the manifest lists / as a page with index.html, and no redirect', () => {
    const { routes } = builtSite().manifest;
    expect(routes.pages).toContainEqual({ path: '/', aliases: [], file: 'index.html' });
    expect(routes.redirects).toEqual([]);
  });
});

describe('004-cv-page-FR-019: any other address answers 404 with the not-found page', () => {
  test('/nope, /cv.html and /cv/x answer 404 with 404.html, which links to /cv', async () => {
    const { url } = await serveBuilt();
    const notFound = builtFile('404.html');
    expect(notFound.toString('utf8')).toMatch(/<a\b[^>]*\bhref="\/cv"/);
    for (const target of ['/nope', '/cv.html', '/cv/x']) {
      const response = await request(url, target);
      expect(response.status, target).toBe(404);
      expect(response.body.equals(notFound), target).toBe(true);
    }
  });
});

describe('HTTP behavior (contracts/site.md)', () => {
  test('HEAD /cv answers as GET, with no body', async () => {
    const { url } = await serveBuilt();
    const get = await request(url, '/cv');
    const head = await request(url, '/cv', { method: 'HEAD' });
    expect(head.status).toBe(get.status);
    for (const name of ['content-type', 'cache-control', 'content-length']) expect(head.headers[name], name).toBe(get.headers[name]);
    expect(head.body.length).toBe(0);
  });

  test('POST /cv answers 405 with Allow: GET, HEAD', async () => {
    const { url } = await serveBuilt();
    const response = await request(url, '/cv', { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.allow).toBe('GET, HEAD');
    expect(response.body.length).toBe(0);
  });

  test('a listed asset is cached for a year as immutable, and HTML is revalidated', async () => {
    const { url } = await serveBuilt();
    const asset = builtSite().manifest.files.find((file) => file.path.startsWith('/assets/'));
    expect(asset).toBeDefined();
    const response = await request(url, asset!.path);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe(asset!.type);
    expect(response.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    for (const target of ['/cv', '/nope']) {
      const html = await request(url, target);
      expect(html.headers['content-type'], target).toBe('text/html; charset=utf-8');
      expect(html.headers['cache-control'], target).toBe('no-cache');
    }
  });

  test('HTML is compressed with Brotli when the request accepts it', async () => {
    const { url } = await serveBuilt();
    const response = await request(url, '/cv', { headers: { 'Accept-Encoding': 'br' } });
    expect(response.headers['content-encoding']).toBe('br');
    expect(zlib.brotliDecompressSync(response.body).equals(builtFile('cv.html'))).toBe(true);
  });
});

type VercelRoute = { src?: string; handle?: string; status?: number; headers?: Record<string, string>; continue?: boolean; dest?: string };

describe('011-cv-pdf-FR-010, 011-cv-pdf-FR-030: /cv.pdf on the host', () => {
  test('vercel.json serves /cv.pdf revalidated, before the filesystem handler and the not-found catch-all, and builds with the host script', () => {
    const config = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as { buildCommand: string; routes: VercelRoute[] };
    expect(config.buildCommand).toBe('bash packages/web/scripts/vercel-build.sh');
    const pdf = config.routes.findIndex((route) => route.src === '/cv\\.pdf');
    expect(pdf).toBeGreaterThanOrEqual(0);
    expect(config.routes[pdf]).toEqual({ src: '/cv\\.pdf', headers: { 'Cache-Control': 'no-cache' }, continue: true });
    const filesystem = config.routes.findIndex((route) => route.handle === 'filesystem');
    const catchAll = config.routes.findIndex((route) => route.src === '/.*' && route.status === 404);
    expect(filesystem).toBeGreaterThan(pdf);
    expect(catchAll).toBeGreaterThan(filesystem);
  });
});

describe('004-cv-page-FR-060: robots.txt and the sitemap', () => {
  test('/robots.txt lets every crawler in and names the sitemap; /sitemap.xml lists the two pages and not the PDF', async () => {
    const { url } = await serveBuilt();
    const robots = await request(url, '/robots.txt');
    expect(robots.status).toBe(200);
    expect(robots.headers['content-type']).toBe('text/plain');
    expect(robots.body.toString('utf8')).toBe('User-agent: *\nAllow: /\n\nSitemap: https://alexprofir.dev/sitemap.xml\n');
    const sitemap = await request(url, '/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers['content-type']).toBe('application/xml');
    expect(sitemap.body.toString('utf8')).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url><loc>https://alexprofir.dev/</loc></url>',
        '  <url><loc>https://alexprofir.dev/cv</loc></url>',
        '</urlset>',
        '',
      ].join('\n'),
    );
  });
});
