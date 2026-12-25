'use strict';
// Builds "out/Lumentable Setup.exe" from this folder. No packages to install: it uses Node, the C# compiler that comes with
// Windows, and a copy of cloudflared.
//
//   node build.cjs                      build the setup file
//   node build.cjs --folder <folder>    only lay the program out in a new folder, for a quick look
//
// cloudflared.exe is looked for in the CLOUDFLARED variable, then in the vendor folder, then on the PATH.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const vm = require('node:vm');

const root = __dirname;
const out = path.join(root, 'out');
const windows = process.env.SystemRoot || 'C:\\Windows';
const powershell = path.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const compiler = path.join(windows, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');

function run(program, args, env) {
  const r = cp.spawnSync(program, args, {
    encoding: 'utf8',
    windowsHide: true,
    env: { ...process.env, ...env }
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(path.basename(program) + ':\n' + r.stdout + r.stderr);
  return r.stdout.trim();
}
const ps = (args, env) =>
  run(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', ...args], env);

function findCloudflared() {
  const places = [process.env.CLOUDFLARED, path.join(root, 'vendor', 'cloudflared.exe')];
  for (const folder of (process.env.PATH || '').split(';'))
    if (folder) places.push(path.join(folder, 'cloudflared.exe'));
  const found = places.find(f => f && fs.existsSync(f));
  if (found) return fs.realpathSync(found);
  throw new Error(
    'cloudflared.exe was not found. Get it from https://github.com/cloudflare/cloudflared/releases\n' +
      '(cloudflared-windows-amd64.exe) and save it as vendor\\cloudflared.exe.'
  );
}

// The two programs that go into the setup file must be the makers' own signed copies.
function checkSigned(file, maker) {
  const answer = ps(
    [
      '-Command',
      '$s = Get-AuthenticodeSignature -LiteralPath $env:FILE_TO_CHECK; "$($s.Status)|$($s.SignerCertificate.Subject)"'
    ],
    { FILE_TO_CHECK: file }
  );
  if (!answer.startsWith('Valid|') || !answer.includes(maker))
    throw new Error(file + ' is not signed by ' + maker + '. Use the official download.');
}

// A typing mistake should stop the build, not the first start on someone's PC.
function checkScripts(folder) {
  for (const name of fs.readdirSync(folder)) {
    if (!/\.c?js$/.test(name) || name === 'three.min.js') continue;
    const code = fs.readFileSync(path.join(folder, name), 'utf8');
    const wrapped = name.endsWith('.cjs')
      ? '(function (exports, require, module, __filename, __dirname) {' + code + '\n})'
      : code;
    new vm.Script(wrapped, { filename: name });
  }
}

function layOut(stage, icon) {
  const app = path.join(stage, 'app');
  fs.cpSync(path.join(root, 'app'), app, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(app, 'studio-app.txt'), 'Lumentable 0.1.0, built ' + day + '\r\n');
  ps(['-File', path.join(root, 'installer', 'icon.ps1'), path.join(app, 'studio-icon.png'), icon]);
  checkScripts(app);

  const cloudflared = findCloudflared();
  checkSigned(process.execPath, 'OpenJS Foundation');
  checkSigned(cloudflared, 'Cloudflare, Inc.');
  fs.copyFileSync(process.execPath, path.join(stage, 'node.exe'));
  fs.copyFileSync(cloudflared, path.join(stage, 'cloudflared.exe'));

  fs.cpSync(path.join(root, 'licenses'), path.join(stage, 'licenses'), { recursive: true });
  fs.copyFileSync(path.join(root, 'LICENSE'), path.join(stage, 'licenses', 'Lumentable.txt'));
  fs.copyFileSync(path.join(root, 'GUIDE.txt'), path.join(stage, 'GUIDE.txt'));
  compile('Launcher.cs', path.join(stage, 'Lumentable.exe'), icon);
}

function compile(source, to, icon, extra = []) {
  run(compiler, [
    '/nologo',
    '/target:winexe',
    '/optimize+',
    '/win32manifest:' + path.join(root, 'installer', 'app.manifest'),
    '/win32icon:' + icon,
    ...extra,
    '/out:' + to,
    path.join(root, 'installer', source)
  ]);
}

function pack(stage, zip) {
  const script = `
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::Open($env:PACK_TO, 'Create')
    Get-ChildItem -LiteralPath $env:PACK_FROM -Recurse -File | ForEach-Object {
      $name = $_.FullName.Substring($env:PACK_FROM.Length + 1).Replace('\\', '/')
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name, 'Optimal')
    }
    $zip.Dispose()`;
  ps(['-Command', script], { PACK_FROM: stage, PACK_TO: zip });
}

const temp = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'studio-build-'));
try {
  const stage = path.join(temp, 'stage');
  const icon = path.join(temp, 'icon.ico');
  fs.mkdirSync(stage);
  layOut(stage, icon);
  const at = process.argv.indexOf('--folder');
  if (at > 0) {
    if (!process.argv[at + 1]) throw new Error('Name a new folder after --folder.');
    const folder = path.resolve(process.argv[at + 1]);
    fs.cpSync(stage, folder, { recursive: true, errorOnExist: true, force: false });
    console.log('Made ' + folder);
  } else {
    const zip = path.join(temp, 'payload.zip');
    const setup = path.join(out, 'Lumentable Setup.exe');
    pack(stage, zip);
    fs.mkdirSync(out, { recursive: true });
    compile('Setup.cs', setup, icon, [
      '/resource:' + zip + ',payload.zip',
      '/r:System.IO.Compression.dll',
      '/r:System.IO.Compression.FileSystem.dll'
    ]);
    fs.copyFileSync(path.join(root, 'GUIDE.txt'), path.join(out, 'GUIDE.txt'));
    console.log('Made ' + setup + ' (' + Math.round(fs.statSync(setup).size / 1048576) + ' MB)');
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
