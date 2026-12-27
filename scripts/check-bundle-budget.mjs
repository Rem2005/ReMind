// scripts/check-bundle-budget.mjs
import fs from 'node:fs';
import path from 'node:path';

const KB = 1024;
const BUDGETS = {
  // App entry chunk (measured: ~230 kB); guards against eager route/SDK imports.
  entryChunkMaxBytes: 300 * 1000,
  // Total JS downloaded on initial "/" load (measured: ~1,207 kB across entry + react/mui/firebase).
  initialTotalJsMaxBytes: 1400 * 1000,
  // Optimized WebP backgrounds (measured: bg.webp ~533 KB, bg-1280.webp ~181 KB, bgblur.webp ~14.5 KB).
  bgWebpMaxBytes: 600 * KB,
  bg1280WebpMaxBytes: 250 * KB,
  bgBlurWebpMaxBytes: 50 * KB,
};

function assertCondition(condition, message) {
  if (!condition) {
    console.error(`BUDGET CHECK FAILED: ${message}`);
    process.exit(1);
  }
}

const distDir = path.resolve('dist');
const indexHtmlPath = path.join(distDir, 'index.html');
assertCondition(fs.existsSync(indexHtmlPath), 'dist/index.html missing (run npm run build first)');

const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

const entryMatch = indexHtml.match(/<script[^>]+src="(\/assets\/index-[^"]+\.js)"/);
assertCondition(Boolean(entryMatch), 'Could not find entry index-*.js script in dist/index.html');
const entryRel = entryMatch[1].replace(/^\//, '');
const entryBytes = fs.statSync(path.join(distDir, entryRel)).size;
const entryContent = fs.readFileSync(path.join(distDir, entryRel), 'utf8');

assertCondition(
  !entryContent.includes('AgoraRTC'),
  'Entry bundle unexpectedly contains AgoraRTC (must stay lazy-loaded)'
);
assertCondition(
  !indexHtml.includes('vendor-agora'),
  'dist/index.html unexpectedly preloads vendor-agora on initial route'
);

const preloadMatches = [...indexHtml.matchAll(/href="(\/assets\/[^"]+\.js)"/g)].map((m) =>
  m[1].replace(/^\//, '')
);
const initialJsFiles = [entryRel, ...preloadMatches];
let initialTotalBytes = 0;

console.log('Initial route JS chunks:');
for (const rel of initialJsFiles) {
  const bytes = fs.statSync(path.join(distDir, rel)).size;
  initialTotalBytes += bytes;
  console.log(`  - ${rel}: ${(bytes / 1000).toFixed(2)} kB`);
}
console.log(`Total initial JS: ${(initialTotalBytes / 1000).toFixed(2)} kB`);

assertCondition(
  entryBytes <= BUDGETS.entryChunkMaxBytes,
  `Entry chunk ${(entryBytes / 1000).toFixed(2)} kB exceeds ${(BUDGETS.entryChunkMaxBytes / 1000).toFixed(2)} kB`
);
assertCondition(
  initialTotalBytes <= BUDGETS.initialTotalJsMaxBytes,
  `Initial JS ${(initialTotalBytes / 1000).toFixed(2)} kB exceeds ${(BUDGETS.initialTotalJsMaxBytes / 1000).toFixed(2)} kB`
);

const assetChecks = [
  ['public/bg.webp', BUDGETS.bgWebpMaxBytes],
  ['public/bg-1280.webp', BUDGETS.bg1280WebpMaxBytes],
  ['public/bgblur.webp', BUDGETS.bgBlurWebpMaxBytes],
];

console.log('Optimized image assets:');
for (const [rel, maxBytes] of assetChecks) {
  const full = path.resolve(rel);
  assertCondition(fs.existsSync(full), `Missing asset: ${rel}`);
  const bytes = fs.statSync(full).size;
  console.log(`  - ${rel}: ${(bytes / KB).toFixed(2)} KB`);
  assertCondition(
    bytes <= maxBytes,
    `${rel} (${(bytes / KB).toFixed(2)} KB) exceeds ${(maxBytes / KB).toFixed(2)} KB`
  );
}

console.log('All bundle and asset budgets passed.');
