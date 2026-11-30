// Build the site: Vite bundles the React app in site/src, then each page (English at /, Chinese at /zh/) is rendered
// to static HTML at build time, the full table included, so it reads without JavaScript. React takes over in the browser.
import { writeFileSync, mkdirSync, cpSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';
import { ROOT } from './lib.mjs';
import { STR } from '../site/src/strings.js';
import { slim } from '../site/src/format.js';

const SITE = join(ROOT, 'site');
const SSR_OUT = join(ROOT, 'node_modules', '.cache', 'ai-plans-ssr');

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

async function bundle(dist) {
  const common = {
    root: SITE,
    configFile: false,
    base: './',
    logLevel: 'warn',
    publicDir: false,
    oxc: { jsx: { runtime: 'automatic', importSource: 'react' } },
  };
  await viteBuild({
    ...common,
    build: { outDir: dist, emptyOutDir: false, assetsDir: 'assets', manifest: true, rollupOptions: { input: join(SITE, 'src', 'main.jsx') } },
  });
  const manifestPath = join(dist, '.vite', 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  rmSync(join(dist, '.vite'), { recursive: true, force: true });
  const entry = manifest['src/main.jsx'];
  const fonts = Object.values(manifest)
    .map((x) => x.file)
    .filter((f) => /ibm-plex-sans-latin-(400|500)-normal.*\.woff2$/.test(f));
  await viteBuild({
    ...common,
    ssr: { noExternal: ['gsap', 'motion'] },
    build: { ssr: join(SITE, 'src', 'server.jsx'), outDir: SSR_OUT, emptyOutDir: true },
  });
  const { render } = await import(pathToFileURL(join(SSR_OUT, 'server.js')).href + `?t=${Date.now()}`);
  return { js: entry.file, css: entry.css || [], fonts, render };
}

function page({ lang, dataset, data, siteUrl, assets }) {
  const S = STR[lang];
  const base = lang === 'en' ? '' : '../';
  const url = lang === 'en' ? siteUrl : siteUrl + 'zh/';
  const desc = S.desc(dataset.vendors.length, dataset.plans.length);
  const body = assets.render({ lang, data, base });
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: lang === 'en' ? 'AI Plans: consumer AI subscription prices and limits' : 'AI 会员套餐价格和额度',
    description: desc,
    url,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    dateModified: dataset.generated_at,
    creator: { '@type': 'Organization', name: 'LynShen-Team' },
    distribution: [
      { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: siteUrl + 'v1/plans.json' },
      { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: siteUrl + 'v1/plans.csv' },
    ],
  }).replace(/</g, '\\u003c');
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${S.htmlLang}" data-type="software" data-radius="soft" data-buttons="tonal" data-motion="on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(S.title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="page-type" content="software">
<meta name="site-kind" content="software">
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="en" href="${esc(siteUrl)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(siteUrl)}zh/">
<link rel="alternate" hreflang="x-default" href="${esc(siteUrl)}">
<link rel="alternate" type="application/json" href="${esc(siteUrl)}v1/plans.json" title="plans.json">
<meta property="og:title" content="${esc(S.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(siteUrl)}share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
${assets.fonts.map((f) => `<link rel="preload" href="${base}${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${assets.css.map((f) => `<link rel="stylesheet" href="${base}${f}">`).join('\n')}
<script type="module" src="${base}${assets.js}"></script>
<script type="application/ld+json">${ld}</script>
</head>
<body>
<div id="app" data-lang="${lang}" data-base="${base}">${body}</div>
<script type="application/json" id="data">${json}</script>
</body>
</html>
`;
}

function llmsTxt({ dataset, siteUrl, repoUrl }) {
  const byVendor = dataset.vendors.map((v) => {
    const ps = dataset.plans.filter((p) => p.vendor === v.id);
    return `- ${v.name}${v.name_zh !== v.name ? ` (${v.name_zh})` : ''}: ${ps.map((p) => `${p.product_name} ${p.plan_name}`).join(', ')}`;
  });
  return [
    '# AI Plans',
    '',
    `> Prices, included models and usage limits of ${dataset.plans.length} consumer AI subscription plans from ${dataset.vendors.length} vendors (chat assistants and coding assistants, global and Chinese). Prices are in the currency each vendor publishes; every price links to the vendor's own page and carries a check date. Data CC BY 4.0.`,
    '',
    `- Dataset (JSON): ${siteUrl}v1/plans.json`,
    `- Dataset (CSV): ${siteUrl}v1/plans.csv`,
    `- JSON Schema: ${siteUrl}v1/plans.schema.json`,
    `- Source and docs: ${repoUrl}`,
    `- Generated: ${dataset.generated_at}`,
    '',
    '## Plans',
    '',
    ...byVendor,
    '',
    '## Notes',
    '',
    '- `monthly` is one month on monthly billing; `annual` is the total for one year on annual billing; null = not offered; "unverified" = not stated clearly on official pages.',
    '- `converted` holds display-only conversions at the ECB reference rate named in `fx`. They are not official prices.',
    '- Lines in models / limits / features with `unverified: true` could not be confirmed on an official page.',
    '',
  ].join('\n');
}

export async function renderSite({ dataset, dist, siteUrl, repoUrl }) {
  const assets = await bundle(dist);
  const data = slim(dataset);
  writeFileSync(join(dist, 'index.html'), page({ lang: 'en', dataset, data, siteUrl, assets }));
  mkdirSync(join(dist, 'zh'), { recursive: true });
  writeFileSync(join(dist, 'zh', 'index.html'), page({ lang: 'zh', dataset, data, siteUrl, assets }));
  cpSync(join(SITE, 'icons'), join(dist, 'icons'), { recursive: true });
  cpSync(join(SITE, 'public'), dist, { recursive: true });
  writeFileSync(join(dist, 'llms.txt'), llmsTxt({ dataset, siteUrl, repoUrl }));
  writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`);
  const today = dataset.generated_at.slice(0, 10);
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      [siteUrl, siteUrl + 'zh/', siteUrl + 'v1/plans.json', siteUrl + 'v1/plans.csv']
        .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
        .join('\n') +
      `\n</urlset>\n`,
  );
  writeFileSync(join(dist, '.nojekyll'), '');
}
