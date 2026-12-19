#!/usr/bin/env node
// Static site lint. Node standard library only. Run from anywhere: node scripts/lint-site.mjs
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', '.github', '.kiro', 'node_modules', 'docs', 'tests', 'scripts', 'assets']);
const ORIGIN = 'https://dataobs.co.uk';
const FORBIDDEN = [
  'production-ready', 'production ready', 'certified',
  'generally available', 'vendor-neutral', 'consultancy-only',
];
const NAV_LINKS = ['/', '/product/', '/elasticsearch-consultancy/', '/observability-consultancy/', '/services/', '/contact/'];

const errors = [];
const warnings = [];
const fail = (page, msg) => errors.push(`${page ? page + ': ' : ''}${msg}`);

// ---- Page discovery (HTML pages only, never docs) ----
function findPages(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(name)) out.push(...findPages(full));
    } else if (name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const pageFiles = findPages(ROOT).sort();
const allPages = pageFiles.map((file) => {
  const rel = relative(ROOT, file).split(sep).join('/');
  let url;
  if (rel === 'index.html') url = '/';
  else if (rel.endsWith('/index.html')) url = '/' + rel.slice(0, -'index.html'.length);
  else url = '/' + rel;
  const html = readFileSync(file, 'utf8');
  return { rel, url, html, is404: rel === '404.html' };
});
// Redirect stubs (meta refresh) get their own checks and skip page, header/footer and sitemap checks.
const isRedirect = (p) => tagsOf(stripComments(p.html), 'meta').some((t) => (attr(t, 'http-equiv') || '').toLowerCase() === 'refresh');


// ---- Helpers ----
const stripComments = (h) => h.replace(/<!--[\s\S]*?-->/g, '');
const stripScriptBodies = (h) => h.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2');
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3]) : null;
};
const tagsOf = (h, name) => h.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) || [];
const metaContent = (h, key, val) => {
  const t = tagsOf(h, 'meta').find((x) => attr(x, key) === val);
  return t ? (attr(t, 'content') || '').trim() : null;
};
const block = (h, name) => {
  const m = h.match(new RegExp(`<${name}\\b[\\s\\S]*?</${name}>`, 'i'));
  return m ? m[0] : null;
};
const normalizeMarkup = (s) =>
  s.replace(/\saria-current\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/\s+/g, ' ').trim();

function resolvesToFile(pageUrl, ref) {
  let p = ref.split('#')[0].split('?')[0];
  if (p === '') return true;
  let abs = p.startsWith('/') ? p : posix.normalize(posix.join(pageUrl.endsWith('/') ? pageUrl : posix.dirname(pageUrl) + '/', p));
  abs = abs.replace(/^\/+/, '');
  const target = join(ROOT, abs);
  if (!target.startsWith(ROOT)) return false;
  if (!existsSync(target)) return false;
  if (statSync(target).isDirectory()) return existsSync(join(target, 'index.html'));
  return true;
}

const pages = allPages.filter((p) => !isRedirect(p));
const redirects = allPages.filter(isRedirect);
if (pages.length === 0) fail('', 'no HTML pages found');
// ---- Redirect stub checks ----
for (const r of redirects) {
  const html = stripComments(r.html);
  const robots = metaContent(html, 'name', 'robots') || '';
  if (!/\bnoindex\b/i.test(robots)) fail(r.rel, 'redirect stub must have <meta name="robots" content="noindex">');
  const refresh = tagsOf(html, 'meta').find((t) => (attr(t, 'http-equiv') || '').toLowerCase() === 'refresh');
  const target = ((attr(refresh, 'content') || '').match(/url\s*=\s*(\S+)/i) || [])[1];
  if (!target) fail(r.rel, 'redirect stub refresh has no url=');
  else if (!resolvesToFile(r.url, target)) fail(r.rel, `redirect target "${target}" does not resolve to a page`);
  else if (target === r.url) fail(r.rel, 'redirect target is the stub itself');
}
// ---- Per page checks ----
const titles = new Map();
const descriptions = new Map();
const headers = new Map();
const footers = new Map();

for (const page of pages) {
  const { rel, url, is404 } = page;
  const html = stripComments(page.html);
  const noScript = stripScriptBodies(html);

  // 1. Internal href/src resolve
  for (const tag of noScript.match(/<[a-z][^>]*>/gi) || []) {
    for (const name of ['href', 'src']) {
      const v = attr(tag, name);
      if (v === null) continue;
      const ref = v.trim();
      if (ref === '' || ref.startsWith('#') || ref.startsWith('//') ||
          /^[a-z][a-z0-9+.-]*:/i.test(ref)) continue; // mailto:, https:, tel:, data:, ...
      if (!resolvesToFile(url, ref)) fail(rel, `broken internal ${name} "${ref}"`);
    }
  }

  // 2. SEO and structure
  const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').trim();
  if (!title) fail(rel, 'missing or empty <title>');
  const desc = metaContent(html, 'name', 'description');
  if (!desc) fail(rel, 'missing or empty meta description');
  const canon = tagsOf(html, 'link').find((t) => (attr(t, 'rel') || '').toLowerCase() === 'canonical');
  if (!canon || !(attr(canon, 'href') || '').trim()) fail(rel, 'missing or empty canonical link');
  else if (!is404 && attr(canon, 'href') !== ORIGIN + url) fail(rel, `canonical "${attr(canon, 'href')}" should be "${ORIGIN + url}"`);
  for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) {
    if (!metaContent(html, 'property', p)) fail(rel, `missing or empty ${p}`);
  }
  if (title) titles.set(title, [...(titles.get(title) || []), rel]);
  if (desc) descriptions.set(desc, [...(descriptions.get(desc) || []), rel]);

  const body = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
  const first = body.replace(/^\s+/, '').match(/^<[a-z][^>]*>/i)?.[0] || '';
  if (!/^<a\b/i.test(first) || !/skip/i.test(attr(first, 'class') || '') || attr(first, 'href') !== '#main') {
    fail(rel, 'skip link (<a class="skip-link" href="#main">) must be the first element in <body>');
  }
  if (!/\sid\s*=\s*["']main["']/i.test(body)) fail(rel, 'no element with id="main" for the skip link');

  const h1s = (noScript.match(/<h1\b/gi) || []).length;
  if (h1s !== 1) fail(rel, `expected exactly one <h1>, found ${h1s}`);

  // aria-current in desktop and mobile navs
  const navs = noScript.match(/<nav\b[\s\S]*?<\/nav>/gi) || [];
  const desktop = navs.find((n) => /desktop-nav/.test(attr(n.match(/<nav\b[^>]*>/i)[0], 'class') || ''));
  const mobile = navs.find((n) => /^mobile$/i.test(attr(n.match(/<nav\b[^>]*>/i)[0], 'aria-label') || ''));
  const expected = NAV_LINKS.includes(url) ? url : null;
  for (const [label, nav] of [['desktop', desktop], ['mobile', mobile]]) {
    if (!nav) { fail(rel, `${label} nav not found`); continue; }
    const current = (nav.match(/<a\b[^>]*>/gi) || []).filter((a) => attr(a, 'aria-current') === 'page');
    if (expected === null) {
      if (current.length) fail(rel, `${label} nav must have no aria-current="page"`);
    } else if (current.length !== 1) {
      fail(rel, `${label} nav must have exactly one aria-current="page", found ${current.length}`);
    } else if (attr(current[0], 'href') !== expected) {
      fail(rel, `${label} nav aria-current is on "${attr(current[0], 'href')}", expected "${expected}"`);
    }
  }

  // 4. header/footer identical
  const header = block(html, 'header');
  const footer = block(html, 'footer');
  if (!header) fail(rel, 'missing <header>'); else headers.set(rel, normalizeMarkup(header));
  if (!footer) fail(rel, 'missing <footer>');
  else {
    footers.set(rel, normalizeMarkup(footer));
    if (!/<a\b[^>]*\shref\s*=\s*["']\/privacy\/["']/i.test(footer)) fail(rel, 'footer must link to /privacy/');
  }

  // Shared assets and fonts
  const css = tagsOf(html, 'link').filter((t) => attr(t, 'href') === '/assets/site.css').length;
  const js = tagsOf(html, 'script').filter((t) => attr(t, 'src') === '/assets/site.js').length;
  if (css !== 1) fail(rel, `expected exactly one /assets/site.css reference, found ${css}`);
  if (js !== 1) fail(rel, `expected exactly one /assets/site.js reference, found ${js}`);
  for (const t of tagsOf(html, 'link').filter((x) => /stylesheet/i.test(attr(x, 'rel') || ''))) {
    const h = attr(t, 'href') || '';
    if (h.startsWith('/') && !h.startsWith('//') && h !== '/assets/site.css' && !h.startsWith('/assets/pages/')) fail(rel, `stylesheet "${h}" must be /assets/site.css or under /assets/pages/`);
  }
  for (const t of tagsOf(html, 'script')) {
    const v = attr(t, 'src') || '';
    if (v.startsWith('/') && !v.startsWith('//') && v !== '/assets/site.js' && !v.startsWith('/assets/pages/')) fail(rel, `script "${v}" must be /assets/site.js or under /assets/pages/`);
  }
  const fonts = tagsOf(html, 'link').filter((t) => /fontshare/i.test(attr(t, 'href') || ''));
  if (fonts.length === 0) fail(rel, 'no Fontshare stylesheet link');
  for (const f of fonts) if (!/[?&]display=swap\b/.test(attr(f, 'href'))) fail(rel, 'Fontshare link is missing display=swap');

  // JSON-LD
  const ld = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  ld.forEach((m, i) => {
    try { JSON.parse(m[1]); } catch (e) { fail(rel, `JSON-LD block ${i + 1} does not parse: ${e.message}`); }
  });

  // Contact mailto
  if (url === '/contact/' && !/href\s*=\s*["']mailto:hello@dataobs\.co\.uk(?:[?"'])/i.test(html)) {
    fail(rel, 'contact page must contain a mailto:hello@dataobs.co.uk link');
  }

  // 7. Forbidden phrases (page HTML only, case-insensitive)
  const lower = page.html.toLowerCase();
  for (const phrase of FORBIDDEN) if (lower.includes(phrase)) fail(rel, `forbidden phrase "${phrase}"`);
}

// 3. Uniqueness
for (const [label, map] of [['title', titles], ['meta description', descriptions]]) {
  for (const [value, files] of map) {
    if (files.length > 1) fail('', `duplicate ${label} "${value}" in: ${files.join(', ')}`);
  }
}

// 4. Header/footer identical across pages
for (const [label, map] of [['header', headers], ['footer', footers]]) {
  const entries = [...map.entries()];
  if (entries.length === 0) continue;
  const [baseFile, baseMarkup] = entries[0];
  for (const [file, markup] of entries.slice(1)) {
    if (markup !== baseMarkup) fail(file, `${label} markup differs from ${baseFile}`);
  }
}

// 5. Sitemap
const sitemapPath = join(ROOT, 'sitemap.xml');
if (!existsSync(sitemapPath)) {
  fail('', 'sitemap.xml not found');
} else {
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => m[1]);
  const pageUrls = new Set(pages.map((p) => p.url));
  const seen = new Set();
  for (const loc of locs) {
    if (!loc.startsWith(ORIGIN + '/')) { fail('sitemap.xml', `entry "${loc}" is not under ${ORIGIN}/`); continue; }
    const path = loc.slice(ORIGIN.length);
    seen.add(path);
    if (!pageUrls.has(path)) fail('sitemap.xml', `entry "${loc}" does not map to a page`);
  }
  for (const p of pages) {
    if (!p.is404 && !seen.has(p.url)) fail('sitemap.xml', `page ${p.url} (${p.rel}) is missing from the sitemap`);
    if (p.is404 && seen.has(p.url)) fail('sitemap.xml', '404 page must not be in the sitemap');
  }
}

// 6. CNAME
const cnamePath = join(ROOT, 'CNAME');
if (!existsSync(cnamePath)) fail('', 'CNAME not found');
else if (readFileSync(cnamePath, 'utf8').trim() !== 'dataobs.co.uk') fail('CNAME', 'must equal dataobs.co.uk');

// Lead endpoint warning
const contact = pages.find((p) => p.url === '/contact/');
if (contact) {
  const ep = (contact.html.match(/data-endpoint\s*=\s*["']([^"']*)["']/i) || [])[1];
  if (ep === undefined || ep.trim() === '') warnings.push('contact: data-endpoint is not configured; the form falls back to mailto');
}

for (const w of warnings) console.warn(`WARN  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`FAIL  ${e}`);
  console.error(`\nlint-site: ${errors.length} problem(s) in ${pages.length} page(s), ${redirects.length} redirect stub(s)`);
  process.exit(1);
}
console.log(`lint-site: OK (${pages.length} pages and ${redirects.length} redirect stubs checked)`);
