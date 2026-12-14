// Dijalankan setelah `npx cap add android`:
//  - ikon, warna, dan layar pembuka dari native/res
//  - izin mikrofon (Studio Yapping), getar, dan wake lock
//  - nomor versi: versionName dari file VERSION, versionCode dari nomor build
// Pemakaian: node scripts/patch-android.mjs <versi> <nomor-build> [--edition lifeos]
//  --edition: ikon, warna widget, nama, ID aplikasi, dan target SDK dari editions/<nama>/edition.json
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'android', 'app');
const MAIN = path.join(APP, 'src', 'main');
const RES = path.join(MAIN, 'res');
const argv = process.argv.slice(2);
const ei = argv.indexOf('--edition');
const EDITION = ei >= 0 ? argv[ei + 1] : '';
const [version = '1.0.0', build = '1'] = argv.filter((_, i) => ei < 0 || (i !== ei && i !== ei + 1));
const ED = EDITION ? JSON.parse(await fs.readFile(path.join(ROOT, 'editions', EDITION, 'edition.json'), 'utf8')) : null;
const APP_NAME = ED ? ED.appName : 'ANTI-HOLOGRAM';
const stem = f => f.replace(/\.[^.]+$/, '');

// Warna & nama khusus edisi untuk file milik kita (ah_*.xml dan kode Java).
function recolor(text, java) {
  if (!ED) return text;
  for (const [from, to] of Object.entries(ED.colorMap || {})) {
    const re = java ? new RegExp('0x[Ff]{2}' + from.slice(1), 'gi') : new RegExp(from, 'gi');
    text = text.replace(re, java ? '0xFF' + to.slice(1).toUpperCase() : to);
  }
  text = text.split('ANTI-HOLOGRAM').join(APP_NAME);
  if (java) for (const [a, b] of ED.javaReplace || []) text = text.split(a).join(b);
  return text;
}

async function readIf(p) {
  try { return await fs.readFile(p, 'utf8'); } catch { return null; }
}

// 1) Salin native/res ke proyek Android. File bernama sama tapi beda ekstensi
//    (mis. ic_launcher.webp) dibuang supaya tidak bentrok saat build.
async function overlay(src, dst) {
  await fs.mkdir(dst, { recursive: true });
  const existing = await fs.readdir(dst);
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) { await overlay(s, d); continue; }
    if (!path.basename(dst).startsWith('values')) {
      for (const other of existing) {
        if (other !== e.name && stem(other) === stem(e.name)) await fs.rm(path.join(dst, other), { force: true });
      }
    }
    await fs.copyFile(s, d);
    console.log('res:', path.relative(RES, d));
  }
}
await overlay(path.join(ROOT, 'native', 'res'), RES);
if (ED) {
  await overlay(path.join(ROOT, 'editions', EDITION, 'res'), RES);
  for (const dir of ['layout', 'drawable', 'values']) {
    for (const f of await fs.readdir(path.join(RES, dir)).catch(() => [])) {
      if (!/^ah_.*\.xml$/.test(f) || f === 'ah_colors.xml') continue;
      const p = path.join(RES, dir, f);
      await fs.writeFile(p, recolor(await fs.readFile(p, 'utf8'), false));
    }
  }
  console.log('edisi:', ED.fullName, '(warna widget & ikon)');
}

// 2) Izin tambahan
const manifestPath = path.join(MAIN, 'AndroidManifest.xml');
let manifest = await fs.readFile(manifestPath, 'utf8');
const PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.VIBRATE',
  'android.permission.WAKE_LOCK',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.CAMERA',
];
const DROP = new Set(ED ? ED.dropPermissions || [] : []);
const missing = PERMISSIONS.filter(p => !DROP.has(p) && !manifest.includes(`"${p}"`));
if (missing.length) {
  const at = manifest.lastIndexOf('</manifest>');
  let lines = missing.map(p => `    <uses-permission android:name="${p}" />`).join('\n');
  // Android 9 ke bawah: menulis ke folder Download butuh izin penyimpanan (Android 10+ tidak).
  if (!manifest.includes('WRITE_EXTERNAL_STORAGE')) lines += '\n    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />';
  // Kamera opsional: aplikasi tetap bisa dipasang di perangkat tanpa kamera.
  if (!manifest.includes('android.hardware.camera')) lines += '\n    <uses-feature android:name="android.hardware.camera" android:required="false" />';
  manifest = manifest.slice(0, at) + lines + '\n' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
}
console.log('izin ditambahkan:', missing.join(', ') || '-');

// 2a) Izin khusus edisi (mis. Akses penggunaan untuk Kontrak Komitmen LIFE OS)
const EXTRA_PERMS = (ED && ED.addPermissions) || [];
if (EXTRA_PERMS.length) {
  if (!/xmlns:tools=/.test(manifest)) manifest = manifest.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
  const add = EXTRA_PERMS.filter(p => !manifest.includes(`"${p}"`));
  if (add.length) {
    const at = manifest.lastIndexOf('</manifest>');
    manifest = manifest.slice(0, at) + add.map(p => `    <uses-permission android:name="${p}" tools:ignore="ProtectedPermissions" />`).join('\n') + '\n' + manifest.slice(at);
  }
  await fs.writeFile(manifestPath, manifest);
  console.log('izin edisi:', add.join(', ') || '-');
}

// 2b) Kode Java: widget, plugin jembatan, dan MainActivity yang mendaftarkan plugin
const javaDir = path.join(MAIN, 'java', 'com', 'antihologram', 'app');
await fs.mkdir(javaDir, { recursive: true });
for (const f of await fs.readdir(path.join(ROOT, 'native', 'java'))) {
  const src = await fs.readFile(path.join(ROOT, 'native', 'java', f), 'utf8');
  await fs.writeFile(path.join(javaDir, f), recolor(src, true));
  console.log('java:', f);
}
// Kode Java khusus edisi (mis. layar kunci Lite LIFE OS): hanya ikut di edisinya.
if (ED) {
  for (const f of await fs.readdir(path.join(ROOT, 'editions', EDITION, 'java')).catch(() => [])) {
    if (!f.endsWith('.java')) continue;
    const src = await fs.readFile(path.join(ROOT, 'editions', EDITION, 'java', f), 'utf8');
    await fs.writeFile(path.join(javaDir, f), recolor(src, true));
    console.log('java edisi:', f);
  }
}

// 2c) Daftarkan widget di manifest
if (!manifest.includes('AhWidgetProvider')) {
  const receiver = `
        <receiver
            android:name="com.antihologram.app.AhWidgetProvider"
            android:exported="true"
            android:label="${APP_NAME}">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/ah_widget_info" />
        </receiver>
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + receiver.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
  console.log('widget terdaftar di manifest');
}

// 2c2) FileProvider untuk berbagi gambar ringkasan (WhatsApp)
if (!manifest.includes('AhShareProvider')) {
  const prov = `
        <provider
            android:name="com.antihologram.app.AhShareProvider"
            android:authorities="\${applicationId}.ahshare"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/ah_share_paths" />
        </provider>
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + prov.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
  console.log('FileProvider berbagi terdaftar');
}

// 2c3) Perekam latar (edisi dengan "recorder": true): layanan latar depan bertipe mikrofon
if (ED && ED.recorder && !manifest.includes('AhRecService')) {
  const svc = `
        <service
            android:name="com.antihologram.app.AhRecService"
            android:exported="false"
            android:foregroundServiceType="microphone" />
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + svc.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
  console.log('perekam latar terdaftar di manifest');
}

// 2c4) Perlindungan hapus (edisi dengan "uninstallGuard": true): admin perangkat tanpa kebijakan apa pun,
//      supaya Android menolak penghapusan sampai perlindungan dimatikan dulu di Pengaturan.
if (ED && ED.uninstallGuard && !manifest.includes('AhAdminReceiver')) {
  const rcv = `
        <receiver
            android:name="com.antihologram.app.AhAdminReceiver"
            android:exported="true"
            android:label="${APP_NAME}: perlindungan hapus"
            android:description="@string/ah_guard_desc"
            android:permission="android.permission.BIND_DEVICE_ADMIN">
            <meta-data
                android:name="android.app.device_admin"
                android:resource="@xml/ah_device_admin" />
            <intent-filter>
                <action android:name="android.app.action.DEVICE_ADMIN_ENABLED" />
            </intent-filter>
        </receiver>
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + rcv.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
  console.log('perlindungan hapus terdaftar di manifest');
}

// 2c5) Layar kunci Lite (edisi dengan "lockLite": true): kartu di layar kunci + Layar Lite di atas layar kunci
if (ED && ED.lockLite && !manifest.includes('AhLiteActivity')) {
  const lite = `
        <activity
            android:name="com.antihologram.app.AhLiteActivity"
            android:exported="false"
            android:showWhenLocked="true"
            android:excludeFromRecents="true"
            android:launchMode="singleTask"
            android:taskAffinity="${ED.appId}.lite"
            android:theme="@style/AhLiteTheme"
            android:windowSoftInputMode="adjustResize"
            android:configChanges="orientation|screenSize|screenLayout|smallestScreenSize|keyboard|keyboardHidden|navigation|uiMode|density|fontScale"
            android:label="${APP_NAME} Lite" />
        <receiver
            android:name="com.antihologram.app.AhLiteReceiver"
            android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + lite.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  await fs.writeFile(manifestPath, manifest);
  console.log('layar kunci Lite terdaftar di manifest');
}

// 2d) Mode launcher: HomeActivity sebagai layar utama + izin melihat daftar aplikasi
if (!manifest.includes('HomeActivity')) {
  const home = `
        <activity
            android:name="com.antihologram.app.HomeActivity"
            android:exported="true"
            android:excludeFromRecents="true"
            android:launchMode="singleTask"
            android:stateNotNeeded="true"
            android:clearTaskOnLaunch="true"
            android:resumeWhilePausing="true"
            android:taskAffinity="${ED ? ED.appId : 'com.antihologram.app'}.home"
            android:theme="@style/AhHomeTheme"
            android:label="${APP_NAME}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>
`;
  const at = manifest.lastIndexOf('</application>');
  manifest = manifest.slice(0, at) + home.trimStart().replace(/^/, '    ') + '    ' + manifest.slice(at);
  console.log('HomeActivity terdaftar di manifest');
}
if (!manifest.includes('android.intent.category.LAUNCHER" />\n        </intent>')) {
  const queries = `    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.HOME" />
        </intent>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.media.action.IMAGE_CAPTURE" />
        </intent>
    </queries>
`;
  const at = manifest.lastIndexOf('</manifest>');
  manifest = manifest.slice(0, at) + queries + manifest.slice(at);
  console.log('queries ditambahkan (daftar aplikasi)');
}
await fs.writeFile(manifestPath, manifest);

// 3) Layar pembuka: warna latar ikon (Android 12+) dan gambar sendiri (Android 11 ke bawah)
const stylesPath = path.join(RES, 'values', 'styles.xml');
let styles = await readIf(stylesPath);
if (styles) {
  styles = styles.replace(/@drawable\/splash</g, '@drawable/ah_splash<');
  const launch = /<style\s+name="AppTheme\.NoActionBarLaunch"\s+parent="Theme\.SplashScreen"\s*>/.exec(styles);
  if (launch && !styles.includes('windowSplashScreenBackground')) {
    const at = launch.index + launch[0].length;
    styles = styles.slice(0, at) + '\n        <item name="windowSplashScreenBackground">@color/ah_icon_bg</item>' + styles.slice(at);
  }
  await fs.writeFile(stylesPath, styles);
  console.log('layar pembuka:', launch ? 'Android 12+ dan lama' : 'Android lama saja');
}

// 4) Nomor versi (+ ID aplikasi edisi: kode tetap di paket com.antihologram.app)
const gradlePath = path.join(APP, 'build.gradle');
let gradle = await fs.readFile(gradlePath, 'utf8');
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${parseInt(build, 10) || 1}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${version}"`);
if (ED && ED.appId) {
  if (!/applicationId\s+"[^"]*"/.test(gradle)) throw new Error('applicationId tidak ditemukan di build.gradle');
  gradle = gradle.replace(/applicationId\s+"[^"]*"/, `applicationId "${ED.appId}"`);
}
await fs.writeFile(gradlePath, gradle);
console.log(`versi ${version} (build ${build})${ED ? ' · ID ' + ED.appId : ''}`);

// 5) Edisi: nama di HP dan target SDK (syarat Google Play)
if (ED) {
  const stringsPath = path.join(RES, 'values', 'strings.xml');
  let strings = await fs.readFile(stringsPath, 'utf8');
  for (const key of ['app_name', 'title_activity_main']) {
    strings = strings.replace(new RegExp(`(<string name="${key}">)[^<]*(</string>)`), `$1${APP_NAME}$2`);
  }
  await fs.writeFile(stringsPath, strings);
  const varsPath = path.join(ROOT, 'android', 'variables.gradle');
  let vars = await fs.readFile(varsPath, 'utf8');
  if (ED.compileSdk) vars = vars.replace(/compileSdkVersion\s*=\s*\d+/, `compileSdkVersion = ${ED.compileSdk}`);
  if (ED.targetSdk) vars = vars.replace(/targetSdkVersion\s*=\s*\d+/, `targetSdkVersion = ${ED.targetSdk}`);
  await fs.writeFile(varsPath, vars);
  console.log('SDK:', (/compileSdkVersion\s*=\s*\d+/.exec(vars) || [''])[0], (/targetSdkVersion\s*=\s*\d+/.exec(vars) || [''])[0]);
}
