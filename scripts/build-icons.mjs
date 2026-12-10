// Copies the desktop icons out of the Tango icon theme (public domain, tango.freedesktop.org) into public/icons.
// 16 and 32 px are Tango's own pixel-hinted PNGs; 64 px (for 2x screens) is rendered from the SVG with headless Chrome.
// The PDF icon is Tango's text document with a red "PDF" band, composed here.
// vc, sa, flash and disc-yellow are drawn for this site (scripts/icons/*.svg) in the same style.
//   usage: node scripts/build-icons.mjs <path to .../icons/Tango>
// Get the theme from the Debian package tango-icon-theme (0.8.90) or gitlab.freedesktop.org/tango.
import { copyFileSync, mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tango = process.argv[2];
if (!tango || !existsSync(join(tango, 'scalable'))) { console.error('usage: node scripts/build-icons.mjs <path to Tango icon theme>'); process.exit(1); }
const chrome = process.env.CHROME_PATH || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const out = join(root, 'public', 'icons'), tmp = join(root, 'public', 'icons', '.tmp');
mkdirSync(tmp, { recursive: true });

// our name -> Tango path
const ICONS = {
  computer: 'devices/computer', terminal: 'apps/utilities-terminal', image: 'mimetypes/image-x-generic', text: 'mimetypes/text-x-generic',
  gamepad: 'devices/input-gaming', games: 'categories/applications-games',
  folder: 'places/folder', 'folder-open': 'status/folder-open', trash: 'places/user-trash', harddisk: 'devices/drive-harddisk', optical: 'devices/drive-optical',
  home: 'places/user-home', 'folder-shared': 'places/folder-remote', warning: 'status/dialog-warning', info: 'status/dialog-information',
  update: 'status/software-update-available', volume: 'status/audio-volume-high', network: 'status/network-idle', web: 'apps/internet-web-browser',
  back: 'actions/go-previous', forward: 'actions/go-next', up: 'actions/go-up', search: 'actions/system-search', save: 'actions/document-save',
  print: 'actions/document-print', 'zoom-in': 'actions/list-add', 'zoom-out': 'actions/list-remove', logoff: 'actions/system-log-out',
  shutdown: 'actions/system-shutdown', mail: 'apps/internet-mail', 'mail-new': 'actions/mail-message-new', 'mail-send': 'actions/mail-send-receive',
  cut: 'actions/edit-cut', copy: 'actions/edit-copy', paste: 'actions/edit-paste', undo: 'actions/edit-undo', help: 'apps/help-browser', shortcut: 'emblems/emblem-symbolic-link',
  'trash-full': 'status/user-trash-full', 'volume-muted': 'status/audio-volume-muted', exe: 'mimetypes/application-x-executable',
  dll: 'categories/applications-system', notepad: 'apps/accessories-text-editor',
};

function shot(html, size, file) {
  const page = join(tmp, 'p.html'); writeFileSync(page, html);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${size},${size}`, `--screenshot=${file}`, `file://${page}`], { stdio: 'ignore' });
}
const frame = (inner, size) => `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;position:relative;background:transparent">${inner}</body></html>`;

for (const [name, path] of Object.entries(ICONS)) {
  for (const s of [16, 32]) copyFileSync(join(tango, `${s}x${s}`, `${path}.png`), join(out, `${name}-${s}.png`));
  const svg = 'data:image/svg+xml;base64,' + readFileSync(join(tango, 'scalable', `${path}.svg`)).toString('base64');
  shot(frame(`<img src="${svg}" width="64" height="64" style="display:block">`, 64), 64, join(out, `${name}-64.png`));
}

// pdf: the text document with a red band, drawn at each size so the band stays sharp
const doc = (s) => 'data:image/png;base64,' + readFileSync(join(s === 64 ? out : join(tango, `${s}x${s}`), s === 64 ? 'text-64.png' : 'mimetypes/text-x-generic.png')).toString('base64');
for (const s of [16, 32, 64]) {
  const k = s / 32, band = `position:absolute;left:${Math.round(1 * k)}px;top:${Math.round(18 * k)}px;width:${Math.round(22 * k)}px;height:${Math.max(6, Math.round(10 * k))}px;background:linear-gradient(#e8352b,#b3140d);border:${Math.max(1, Math.round(k))}px solid #7a0a05;border-radius:${Math.round(1.5 * k)}px;color:#fff;font:bold ${Math.max(5, Math.round(8 * k))}px/1 Verdana,Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;letter-spacing:${s === 16 ? 0 : .3}px;box-sizing:border-box`;
  shot(frame(`<img src="${doc(s)}" width="${s}" height="${s}" style="display:block"><div style="${band}">${s === 16 ? '' : 'PDF'}</div>`, s), s, join(out, `pdf-${s}.png`));
}

// our own drawings, rendered at each size
const OWN = ['vc', 'sa', 'flash', 'disc-yellow', 'khaata', 'marga', 'kshetra'];
for (const name of OWN) {
  const svg = 'data:image/svg+xml;base64,' + readFileSync(join(root, 'scripts', 'icons', `${name}.svg`)).toString('base64');
  for (const s of [16, 32, 64]) shot(frame(`<img src="${svg}" width="${s}" height="${s}" style="display:block">`, s), s, join(out, `${name}-${s}.png`));
}

rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(out, 'CREDITS.txt'), `Icons from the Tango Icon Library 0.8.90 (tango.freedesktop.org), released into the public domain by its authors.
pdf-*.png is Tango's text-x-generic with a red band added. vc-*, sa-*, flash-* and disc-yellow-*.png are drawn for this site (scripts/icons). khaata-*.png and marga-*.png are those apps' own icons; kshetra-*.png is drawn for this site. File names here are our own.
`);
console.log('wrote', Object.keys(ICONS).length + 1 + OWN.length, 'icons to', out);
