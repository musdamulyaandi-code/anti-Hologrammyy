// Menyiapkan folder www/ (isi APK) dari web/:
//  1. salin web/ -> www/ (tanpa sw.js: semua file sudah ada di dalam APK)
//  2. unduh Google Fonts ke www/fonts/ supaya tampilan tetap sama saat offline
//     (kalau gagal, APK tetap jalan dengan font online)
//  3. sisipkan scripts/apk-shim.js di awal <head>
//  4. ganti beberapa pesan yang hanya relevan untuk versi Chrome
// Pemakaian: node scripts/prepare-web.mjs [--edition lifeos]
//  --edition: terapkan edisi dari editions/<nama>/ (isi, nama, tema, ikon web)
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'web');
const OUT = path.join(ROOT, 'www');
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const SUBSETS = new Set(['latin', 'latin-ext']);
const GOOGLE_CSS = 'https://fonts.googleapis.com/css2?family=';

const TEXT_PATCHES = [
  ['Kartu status butuh versi aplikasi (unggah file zip-nya)', 'Notifikasi belum siap. Tutup lalu buka lagi aplikasinya.'],
  ['Izinkan mic di pengaturan situs Chrome.', 'Izinkan mikrofon: Pengaturan HP, Aplikasi, ANTI-HOLOGRAM, Izin, Mikrofon.'],
  ['Izinkan mic di Chrome, atau pakai “Transkrip Saja”.', 'Izinkan mikrofon di Pengaturan HP, atau pakai “Transkrip Saja”.'],
  ['(batasan Chrome Android)', '(Android hanya mengizinkan satu fitur memakai mic)'],
];

async function copyDir(src, dst) {
  await fs.mkdir(dst, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

async function get(url, binary = false) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} untuk ${url}`);
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

// Unduh satu stylesheet Google Fonts beserta file fontnya. Hasil: path CSS lokal (relatif ke www/).
async function bundleFont(cssUrl, name) {
  const css = await get(cssUrl);
  const faces = [...css.matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?(@font-face\s*\{[^}]*\})/g)];
  if (!faces.length) throw new Error('tidak ada @font-face di ' + cssUrl);
  const bySubset = faces.some(m => m[1]);
  let out = '';
  for (const [, subset, face] of faces) {
    if (bySubset && !SUBSETS.has(subset)) continue;
    let local = face;
    for (const [, url] of face.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)\s'"]+)\)/g)) {
      const ext = (/\.(woff2|woff|ttf|otf)$/.exec(url.split('?')[0]) || [null, 'woff2'])[1];
      const file = crypto.createHash('sha1').update(url).digest('hex').slice(0, 16) + '.' + ext;
      const dest = path.join(OUT, 'fonts', 'files', file);
      try { await fs.access(dest); } catch { await fs.writeFile(dest, await get(url, true)); }
      local = local.split(url).join('files/' + file);
    }
    out += (subset ? `/* ${subset} */\n` : '') + local + '\n';
  }
  await fs.writeFile(path.join(OUT, 'fonts', name + '.css'), out);
  return 'fonts/' + name + '.css';
}

const argv = process.argv.slice(2);
const EDITION = argv.includes('--edition') ? argv[argv.indexOf('--edition') + 1] : '';
const ED_DIR = EDITION ? path.join(ROOT, 'editions', EDITION) : '';
const ed = EDITION ? await import(pathToFileURL(path.join(ED_DIR, 'transform.mjs')).href) : null;
const edCfg = EDITION ? JSON.parse(await fs.readFile(path.join(ED_DIR, 'edition.json'), 'utf8')) : null;

await fs.rm(OUT, { recursive: true, force: true });
await copyDir(SRC, OUT);
await fs.rm(path.join(OUT, 'sw.js'), { force: true });
if (EDITION) {
  // ikon & manifest edisi menimpa milik web/, file yang tidak dipakai dibuang
  try { await copyDir(path.join(ED_DIR, 'web'), OUT); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  for (const f of edCfg.removeWeb || []) await fs.rm(path.join(OUT, f), { force: true });
  console.log('Edisi:', edCfg.fullName || EDITION);
}

const htmlPath = path.join(OUT, 'index.html');
let html = await fs.readFile(htmlPath, 'utf8');
if (ed) html = ed.transformHtml(html);

// 1) Font offline
const fontMap = {};
try {
  await fs.mkdir(path.join(OUT, 'fonts', 'files'), { recursive: true });
  const jobs = [];
  const link = /<link\b[^>]*\bhref="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"[^>]*>/.exec(html);
  if (link) jobs.push([link[1], link[1].replace(/&amp;/g, '&'), 'dasar']);
  const decl = /const\s+FONTS\s*=\s*(\[[\s\S]*?\]\s*\]);/.exec(html);
  if (decl) {
    for (const m of decl[1].matchAll(/\[\s*'([\w-]+)'\s*,\s*'[^']*'\s*,\s*'([^']+)'\s*\]/g)) {
      const url = GOOGLE_CSS + m[2] + '&display=swap';
      jobs.push([url, url, 'font-' + m[1]]);
    }
  }
  for (const [key, url, name] of jobs) fontMap[key] = await bundleFont(url, name);
  if (link) html = html.replace(link[1], fontMap[link[1]]);
  const files = await fs.readdir(path.join(OUT, 'fonts', 'files'));
  console.log(`Font offline: ${jobs.length} stylesheet, ${files.length} file font`);
} catch (err) {
  console.log(`::warning title=Font online::Font tidak bisa diunduh (${err.message}). APK tetap jalan dengan font online.`);
  for (const k of Object.keys(fontMap)) delete fontMap[k];
  await fs.rm(path.join(OUT, 'fonts'), { recursive: true, force: true });
}

// 2) Pesan khusus Chrome -> pesan versi APK
for (const [from, to] of TEXT_PATCHES) {
  if (html.includes(from)) html = html.split(from).join(to);
}

// 2b) Edisi: tema premium (akhir <head>) dan layar sambutan (akhir <body>)
if (EDITION) {
  const version = (await fs.readFile(path.join(ED_DIR, 'VERSION'), 'utf8')).trim();
  const inject = edCfg.inject || { css: ['premium.css'], js: [EDITION + '.js'] };
  let css = '';
  for (const f of inject.css) css += (await fs.readFile(path.join(ED_DIR, f), 'utf8')) + '\n';
  // Skrip kecil yang harus jalan sebelum halaman tampil (mis. ukuran tampilan)
  let headJs = '';
  for (const f of inject.head || []) headJs += `<script>\n${await fs.readFile(path.join(ED_DIR, f), 'utf8')}</script>\n`;
  const endHead = html.lastIndexOf('</head>');
  html = html.slice(0, endHead) + `<style id="edition-${EDITION}">\n${css}</style>\n` + headJs + html.slice(endHead);
  let js = '';
  for (const f of inject.js) js += `<script>\n${(await fs.readFile(path.join(ED_DIR, f), 'utf8')).replace('__LO_VERSION__', version)}</script>\n`;
  const eb = html.lastIndexOf('</body>');
  html = html.slice(0, eb) + js + html.slice(eb);
}

// 3) Shim APK di awal <head>
const shim = (await fs.readFile(path.join(ROOT, 'scripts', 'apk-shim.js'), 'utf8'))
  .replace('__FONT_MAP__', JSON.stringify(fontMap));
const tag = `<script>\n${shim}</script>\n`;
const head = /<head\b[^>]*>/i.exec(html);
html = head
  ? html.slice(0, head.index + head[0].length) + '\n' + tag + html.slice(head.index + head[0].length)
  : tag + html;

// 4) Mode launcher di akhir <body> (butuh DOM dan fungsi aplikasi yang sudah dimuat)
const launcher = await fs.readFile(path.join(ROOT, 'scripts', 'apk-launcher.js'), 'utf8');
const endBody = html.lastIndexOf('</body>');
const launcherTag = `<script>\n${launcher}</script>\n`;
html = endBody >= 0 ? html.slice(0, endBody) + launcherTag + html.slice(endBody) : html + launcherTag;

if (ed) html = ed.transformScript(html); // nama aplikasi di pesan APK & skrip sisipan
await fs.writeFile(htmlPath, html);
console.log('www/ siap:', (await fs.readdir(OUT)).join(', '));
