// Aset Google Play untuk LIFE OS: 7 screenshot ponsel (1080x1920) dan feature graphic (1024x500).
// Dirender dari isi APK (www/) dengan font aslinya, jadi tampilannya sama dengan aplikasi.
// Pemakaian: node editions/lifeos/store/make-store-assets.mjs <folder-www> <folder-keluaran>
// Butuh Playwright (playwright-core) dan Google Chrome. Lokal: PW_LIB=/path/ke/playwright/index.mjs
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [WWW = 'www', OUT = 'store-out'] = process.argv.slice(2);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const pw = await import(process.env.PW_LIB || 'playwright-core');
const chromium = pw.chromium || pw.default.chromium;
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const KEY = 'anti_hologram_cockpit_v4_complete';
const MARK = (await fs.readFile(path.join(HERE, '..', 'brand', 'mark-bold.svg'), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');

// ---------- server statis kecil (dengan CORS supaya font bisa dipakai bingkai) ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
let FRAME = '';
const server = http.createServer(async (req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (u === '/__frame') { res.setHeader('Content-Type', TYPES['.html']); res.end(FRAME); return; }
  const f = path.join(WWW, u === '/' ? 'index.html' : u);
  try { const b = await fs.readFile(f); res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(b); }
  catch { res.statusCode = 404; res.end('404'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const hasFonts = await fs.access(path.join(WWW, 'fonts', 'font-compact.css')).then(() => true, () => false);

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
await fs.mkdir(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));

async function appShot({ theme = 'lo-compact', font = 'compact', onboarded = true, name = 'Rina', setup }) {
  // Jam & zona waktu tetap: hasil sama kapan pun CI jalan (pagi hari tab Rutin terbuka sendiri).
  const ctx = await browser.newContext({ viewport: { width: 390, height: 693 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Makassar', locale: 'id-ID' });
  const seed = { ah_look_v1: JSON.stringify({ theme, font }), lo_name_v1: name, lo_compact_v1: '1' };
  if (onboarded) seed.lo_onboarded_v1 = '1';
  await ctx.addInitScript(s => {
    if (sessionStorage.getItem('__seed')) return;
    for (const k in s) localStorage.setItem(k, s[k]);
    sessionStorage.setItem('__seed', '1');
  }, seed);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  if (page.clock) await page.clock.install({ time: new Date('2026-12-14T10:15:00+08:00') });
  await page.goto(BASE + '/index.html');
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await wait(900);
  if (setup) await setup(page);
  await page.addStyleTag({ content: '.toast{display:none!important}' });
  await wait(350);
  const png = await page.screenshot();
  if (errors.length) console.log('  peringatan:', errors.join(' | ').slice(0, 300));
  await ctx.close();
  return png;
}

async function startFocus(page, target) {
  await page.evaluate(() => { try { AH18.setTab('fokus', { force: true, restore: false, quiet: true }); } catch (e) { } });
  await wait(300);
  // Di beranda ringkas (1.4.0) Kokpit tersembunyi sampai dibuka, jadi target diisi lewat skrip.
  await page.evaluate(t => {
    const el = document.getElementById('abcTarget');
    el.value = t; el.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('startBtn').click();
  }, target);
  await wait(800);
}
// Beranda ringkas: Sorotan (jam & tugas berjalan) ada di atas; beranda lengkap: Kokpit di tengah.
const SHOW_RUN = "(document.documentElement.classList.contains('lm') ? window.scrollTo(0, 0) : document.getElementById('phase2View').scrollIntoView({ block: 'center', behavior: 'instant' }))";

const SHOTS = [
  { file: '1-sambutan', title: 'Rencana jadi langkah nyata', sub: 'Sistem kerja pribadi: fokus, lapor, anti macet.', opt: { onboarded: false } },
  {
    file: '2-fokus', title: 'Fokus dulu, sisanya nanti', sub: 'Satu aksi kecil, timer jalan, alarm tetap bunyi.',
    opt: { setup: async p => { await startFocus(p, 'Tulis 1 halaman draf laporan bagian pembuka'); await p.evaluate(SHOW_RUN); } }
  },
  {
    file: '3-lapor', title: 'Selesai sesi? Wajib lapor', sub: 'Jujur pada progres, bukan sekadar sibuk.',
    opt: { setup: async p => {
      await startFocus(p, 'Tulis 1 halaman draf laporan bagian pembuka');
      // Jam dimajukan supaya catatan menunjukkan rentang waktu yang wajar (mis. 10:15 – 10:35).
      if (p.clock) await p.clock.fastForward('19:59');
      else await p.evaluate(() => { appState.activeTimer.endMs = Date.now() + 500; saveState(); });
      await wait(2600);
      await p.evaluate(() => { try { stopBell && stopBell(); } catch (e) { } try { window.LO_SOROT && document.documentElement.classList.contains('lm') && LO_SOROT.openRow('kokpit'); } catch (e) { } const v = document.getElementById('phase3View'); v && v.scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: -78, behavior: 'instant' }); });
    } }
  },
  {
    file: '4-buntu', title: 'Buntu? Tekan satu tombol', sub: 'Pecah tugas, Crush GRIND, atau Sesi Bedah.',
    opt: { setup: async p => { await p.click('.stuck-btn'); await wait(500); } }
  },
  {
    file: '5-project', title: 'Project jadi langkah kecil', sub: 'Tujuan, fase, dan langkah konkret di satu tempat.',
    opt: { setup: async p => {
      await p.evaluate(k => {
        const st = JSON.parse(localStorage.getItem(k));
        const pr = st.projectsList[0];
        pr.phases[0].steps.forEach(s => { s.done = true; });
        pr.updates = [{ id: 'u_demo', timestamp: '2 Des, 09.10', pct: 40, text: 'Data bulan ini terkumpul, kerangka laporan jadi.' }];
        localStorage.setItem(k, JSON.stringify(st));
      }, KEY);
      await p.reload(); await wait(1200);
      await p.click('#mainTabs [data-tab=project]'); await wait(800);
      for (let i = 0; i < 2; i++) {
        await p.evaluate(() => { const s = document.getElementById('projectWorkspaceSection'); s && s.scrollIntoView({ block: 'start', behavior: 'instant' }); });
        await wait(500);
      }
    } }
  },
  {
    file: '6-gelap', title: 'Tenang dipakai malam hari', sub: 'Lima gaya premium, ganti kapan saja.',
    opt: { theme: 'lo-compact-malam', setup: async p => { await startFocus(p, 'Rangkum bab 3 dalam 1 halaman'); await p.evaluate(SHOW_RUN); } }
  },
  {
    file: '7-gaya', title: 'Pilih gayamu sendiri', sub: 'Tanpa akun, tanpa iklan, bisa offline.',
    opt: { onboarded: false, setup: async p => { for (let i = 0; i < 2; i++) { await p.click('#loOnb [data-act=next]'); await wait(450); } } }
  },
];

function frameHtml({ title, sub, img, dark }) {
  const bg = dark ? 'radial-gradient(900px 600px at 50% 0,rgba(106,90,232,.30),transparent 70%),#0b0d1a' : 'radial-gradient(900px 600px at 50% 0,rgba(106,90,232,.14),transparent 70%),#f1f2f7';
  const ink = dark ? '#eef0fb' : '#151834', mute = dark ? '#a3a9c6' : '#585e76', acc = dark ? '#c8f65a' : '#4b39c2';
  return `<!doctype html><html><head><meta charset="utf-8">
${hasFonts ? `<link rel="stylesheet" href="${BASE}/fonts/font-compact.css">` : ''}
<style>html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{background:${bg};font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:${ink}}
.k{position:absolute;top:112px;left:0;right:0;text-align:center;font:800 26px/1 'Plus Jakarta Sans',sans-serif;letter-spacing:.42em;color:${acc};padding-left:.42em}
h1{position:absolute;top:168px;left:80px;right:80px;margin:0;text-align:center;font:700 76px/1.08 'Space Grotesk','Plus Jakarta Sans',sans-serif;letter-spacing:-.015em}
p{position:absolute;top:356px;left:110px;right:110px;margin:0;text-align:center;font:500 36px/1.38 'Plus Jakarta Sans',sans-serif;color:${mute}}
.ph{position:absolute;left:50%;top:520px;transform:translateX(-50%);width:744px;height:1322px;padding:14px;border-radius:72px;background:#11142a;box-shadow:0 40px 90px -40px rgba(0,0,0,.55),0 0 0 2px rgba(255,255,255,.06) inset}
.ph img{display:block;width:744px;height:1322px;border-radius:58px}
</style></head><body><div class="k">LIFE OS</div><h1>${title}</h1><p>${sub}</p><div class="ph"><img src="data:image/png;base64,${img}"></div></body></html>`;
}

async function render(html, w, h, file) {
  FRAME = html;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(BASE + '/__frame');
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await wait(250);
  await page.screenshot({ path: file });
  await ctx.close();
}

for (const s of SHOTS) {
  const png = await appShot(s.opt || {});
  await fs.writeFile(path.join(OUT, `raw-${s.file}.png`), png);
  await render(frameHtml({ title: s.title, sub: s.sub, img: png.toString('base64'), dark: /malam|gelap/.test((s.opt || {}).theme || '') }), 1080, 1920, path.join(OUT, `screenshot-${s.file}.png`));
  console.log('screenshot', s.file);
}

// ---------- feature graphic 1024x500 ----------
const phone = (await fs.readFile(path.join(OUT, 'raw-2-fokus.png'))).toString('base64');
await render(`<!doctype html><html><head><meta charset="utf-8">${hasFonts ? `<link rel="stylesheet" href="${BASE}/fonts/font-compact.css">` : ''}
<style>html,body{margin:0;width:1024px;height:500px;overflow:hidden}
body{background:radial-gradient(700px 420px at 15% 0,rgba(106,90,232,.18),transparent 70%),#f1f2f7;font-family:'Plus Jakarta Sans',sans-serif;color:#151834}
.m{position:absolute;left:72px;top:92px;width:92px;height:92px;border-radius:28px;display:grid;place-items:center;background:#1d2152;color:#c8f65a;box-shadow:0 18px 38px -18px rgba(29,33,82,.85)}
.m svg{width:56px;height:56px}
h1{position:absolute;left:72px;top:206px;margin:0;font:700 76px/1 'Space Grotesk','Plus Jakarta Sans',sans-serif;letter-spacing:.02em}
.k{position:absolute;left:76px;top:296px;font:800 20px/1 'Plus Jakarta Sans',sans-serif;letter-spacing:.42em;color:#4b39c2}
p{position:absolute;left:74px;top:338px;width:470px;margin:0;font:500 25px/1.4 'Plus Jakarta Sans',sans-serif;color:#585e76}
.ph{position:absolute;right:86px;top:46px;width:300px;height:533px;padding:9px;border-radius:44px;background:#11142a;transform:rotate(4deg);box-shadow:0 30px 60px -28px rgba(0,0,0,.55)}
.ph img{display:block;width:300px;height:533px;border-radius:36px}
</style></head><body><div class="m">${MARK}</div><h1>LIFE OS</h1><div class="k">ANTI MACET</div>
<p>Ubah rencana jadi langkah nyata, satu sesi fokus kecil setiap kali.</p><div class="ph"><img src="data:image/png;base64,${phone}"></div></body></html>`, 1024, 500, path.join(OUT, 'feature-graphic.png'));
console.log('feature graphic', hasFonts ? '(font asli)' : '(font cadangan)');

await fs.copyFile(path.join(HERE, 'icon-512.png'), path.join(OUT, 'icon-512.png'));
for (const f of await fs.readdir(OUT)) if (f.startsWith('raw-')) await fs.rm(path.join(OUT, f));
await browser.close();
server.close();
