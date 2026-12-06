// Build: bundles src/ into dist/ and enforces the performance budget (CONTRIBUTING.md 3.4).
import { build, transform } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const budgets = JSON.parse(readFileSync('performance-budgets.json', 'utf8'));
const limits = {
  'dist/timber.min.js': budgets.javascriptGzipBytes,
  'dist/timber.min.css': budgets.cssGzipBytes,
};
for (const [file, limit] of Object.entries(limits)) {
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error(`Invalid gzip budget for ${file}: ${limit}`);
  }
}

const baseSha = process.env.TIMBER_BUILD_BASE_SHA;
if (baseSha && !/^[0-9a-f]{40}$/i.test(baseSha)) {
  throw new Error('TIMBER_BUILD_BASE_SHA must be a full Git commit SHA.');
}

const common = {
  bundle: true,
  minify: true,
  sourcemap: true,
  target: ['es2020', 'safari14'],
  legalComments: 'none',
  logLevel: 'warning',
};

await build({
  ...common,
  entryPoints: ['src/main.js'],
  outfile: 'dist/timber.min.js',
  format: 'iife',
  define: { __VERSION__: JSON.stringify(`v${pkg.version}`) },
  // Shoptet My Order uses an open shadow root. Bundle its local CSS as a
  // minified string; normal page CSS cannot style across that boundary.
  plugins: [
    {
      name: 'shadow-css',
      setup(plugin) {
        plugin.onResolve({ filter: /\.css\?shadow$/ }, (args) => ({
          // The virtual source name is emitted in the source map.
          path: relative(process.cwd(), resolve(args.resolveDir, args.path.replace(/\?shadow$/, ''))),
          namespace: 'shadow-css',
        }));
        plugin.onLoad({ filter: /.*/, namespace: 'shadow-css' }, async (args) => {
          const result = await transform(readFileSync(args.path, 'utf8'), {
            loader: 'css',
            minify: true,
            target: common.target,
          });
          return { contents: `export default ${JSON.stringify(result.code)}`, loader: 'js' };
        });
      },
    },
  ],
});

await build({
  ...common,
  entryPoints: ['src/main.css'],
  outfile: 'dist/timber.min.css',
});

function measure(bytes) {
  return { raw: bytes.length, gzip: gzipSync(bytes).length };
}

function delta(value) {
  return value > 0 ? `+${value}` : String(value);
}

let failed = false;
const report = [
  '### Bundle sizes (bytes)',
  '',
  baseSha ? `Reference: checked-in assets at \`${baseSha}\`.` : 'Reference: none selected.',
  '',
  '| Asset | Raw | Gzip | Raw Δ | Gzip Δ | Gzip limit | Gzip remaining | Status |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
];

for (const [file, limit] of Object.entries(limits)) {
  const size = measure(readFileSync(file));
  const baseline = baseSha ? measure(execFileSync('git', ['show', `${baseSha}:${file}`])) : null;
  const remaining = limit - size.gzip;
  failed ||= remaining < 0;
  const row = [
    file,
    size.raw,
    size.gzip,
    baseline ? delta(size.raw - baseline.raw) : '—',
    baseline ? delta(size.gzip - baseline.gzip) : '—',
    limit,
    remaining,
    remaining < 0 ? 'FAIL' : 'OK',
  ];
  report.push(`| ${row.join(' | ')} |`);
}

const summary = report.join('\n') + '\n';
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
}
if (failed) {
  console.error('Performance budget exceeded — see CONTRIBUTING.md 3.4');
  process.exitCode = 1;
}
