// Dijalankan setelah `npx cap add android`:
//  - ikon, warna, dan layar pembuka dari native/res
//  - izin mikrofon (Studio Yapping), getar, dan wake lock
//  - nomor versi: versionName dari file VERSION, versionCode dari nomor build
// Pemakaian: node scripts/patch-android.mjs <versi> <nomor-build>
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'android', 'app');
const MAIN = path.join(APP, 'src', 'main');
const RES = path.join(MAIN, 'res');
const [version = '1.0.0', build = '1'] = process.argv.slice(2);
const stem = f => f.replace(/\.[^.]+$/, '');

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
const missing = PERMISSIONS.filter(p => !manifest.includes(`"${p}"`));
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

// 2b) Kode Java: widget, plugin jembatan, dan MainActivity yang mendaftarkan plugin
const javaDir = path.join(MAIN, 'java', 'com', 'antihologram', 'app');
await fs.mkdir(javaDir, { recursive: true });
for (const f of await fs.readdir(path.join(ROOT, 'native', 'java'))) {
  await fs.copyFile(path.join(ROOT, 'native', 'java', f), path.join(javaDir, f));
  console.log('java:', f);
}

// 2c) Daftarkan widget di manifest
if (!manifest.includes('AhWidgetProvider')) {
  const receiver = `
        <receiver
            android:name="com.antihologram.app.AhWidgetProvider"
            android:exported="true"
            android:label="ANTI-HOLOGRAM">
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
            android:taskAffinity="com.antihologram.app.home"
            android:theme="@style/AhHomeTheme"
            android:label="ANTI-HOLOGRAM">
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

// 4) Nomor versi
const gradlePath = path.join(APP, 'build.gradle');
let gradle = await fs.readFile(gradlePath, 'utf8');
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${parseInt(build, 10) || 1}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${version}"`);
await fs.writeFile(gradlePath, gradle);
console.log(`versi ${version} (build ${build})`);
