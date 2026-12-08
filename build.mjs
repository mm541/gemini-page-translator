import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.join(__dirname, 'src');
const META_PATH = path.join(SRC_DIR, 'meta.txt');
const PKG_PATH = path.join(__dirname, 'package.json');
const DIST_DIR = path.join(__dirname, 'dist');
const OUT_PATH = path.join(DIST_DIR, 'gemini-page-translator.user.js');
const MIRROR_PATH = path.resolve(__dirname, '..', 'gemini-page-translator.user.js');

const isWatch = process.argv.includes('--watch');
const isDev = process.argv.includes('--dev');

export function buildHeader() {
  let meta = fs.readFileSync(META_PATH, 'utf8').replace(/\r\n/g, '\n').trimEnd();
  let pkg = {};
  try {
    pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
  } catch (_) {
    pkg = {};
  }

  const userscriptMeta = (pkg && pkg.userscript) || {};
  const extraDirectives = [];
  if (
    typeof userscriptMeta.updateUrl === 'string' &&
    userscriptMeta.updateUrl.trim() &&
    !/^\/\/\s*@updateURL\b/m.test(meta)
  ) {
    extraDirectives.push(`// @updateURL    ${userscriptMeta.updateUrl.trim()}`);
  }
  if (
    typeof userscriptMeta.downloadUrl === 'string' &&
    userscriptMeta.downloadUrl.trim() &&
    !/^\/\/\s*@downloadURL\b/m.test(meta)
  ) {
    extraDirectives.push(`// @downloadURL  ${userscriptMeta.downloadUrl.trim()}`);
  }

  if (extraDirectives.length > 0) {
    meta = meta.replace(
      /^(\/\/\s*==\/UserScript==)/m,
      `${extraDirectives.join('\n')}\n$1`
    );
  }

  return `${meta}\n// Auto-generated from gemini-page-translator/src — edit files in src/ and run: npm run build\n`;
}

function verifyAndReport() {
  execFileSync(process.execPath, ['--check', OUT_PATH], { stdio: 'inherit' });
  const parentDir = path.dirname(MIRROR_PATH);
  if (path.basename(parentDir) === 'scripts' && fs.existsSync(parentDir)) {
    fs.copyFileSync(OUT_PATH, MIRROR_PATH);
  }
  const content = fs.readFileSync(OUT_PATH, 'utf8');
  const lines = content.split('\n').length - 1;
  const kb = (Buffer.byteLength(content, 'utf8') / 1024).toFixed(1);
  const modeLabel = isDev ? 'dev+sourcemap' : 'prod';
  console.log(
    `Built ${path.relative(process.cwd(), OUT_PATH) || OUT_PATH} [${modeLabel}] (${lines} lines, ${kb} KB)`
  );
}

function makeEsbuildOptions() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  return {
    entryPoints: [path.join(SRC_DIR, 'main.js')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome110', 'edge110'],
    outfile: OUT_PATH,
    charset: 'utf8',
    banner: { js: buildHeader() },
    sourcemap: isDev ? 'inline' : false,
    minify: false,
    legalComments: 'none',
    plugins: [
      {
        name: 'userscript-post-build',
        setup(build) {
          build.onEnd((result) => {
            if (result.errors && result.errors.length > 0) return;
            try {
              verifyAndReport();
            } catch (err) {
              console.error('Syntax check failed:', err.message);
            }
          });
        },
      },
    ],
  };
}

async function run() {
  if (!isWatch) {
    await esbuild.build(makeEsbuildOptions());
    return;
  }

  let ctx = await esbuild.context(makeEsbuildOptions());
  await ctx.watch();
  console.log(`Watching ${SRC_DIR} (and meta.txt / package.json) for changes...`);

  let metaTimer = null;
  const restartOnMetaChange = () => {
    if (metaTimer) clearTimeout(metaTimer);
    metaTimer = setTimeout(async () => {
      metaTimer = null;
      try {
        await ctx.dispose();
        ctx = await esbuild.context(makeEsbuildOptions());
        await ctx.watch();
      } catch (err) {
        console.error('Rebuild failed:', err.message);
      }
    }, 150);
  };

  const w1 = fs.watch(META_PATH, restartOnMetaChange);
  const w2 = fs.watch(PKG_PATH, restartOnMetaChange);

  const shutdown = async () => {
    w1.close();
    w2.close();
    await ctx.dispose();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
