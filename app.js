'use strict';
/* Teit QR — генератор QR-кодов. Всё работает в браузере, без сервера.
   Рендер: матрица (qrcode-generator) → SVG-строка (текст в кривых, Inter) → превью / PNG / SVG / PDF.
   Проверка: растеризация SVG → ZXing (два бинаризатора). */
(() => {

const CELL = 10;          // условных единиц на модуль
const QUIET = 2;          // тихая зона, модулей
const FONT = '"Inter","Segoe UI",-apple-system,"Helvetica Neue",Arial,sans-serif';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f  = v => Math.round(v * 100) / 100;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ───────── Язык ───────── */
// Язык задаёт сама страница: /ru/ или /en/. Выбор по браузеру — в lang-redirect.js на корне.
let LANG = document.documentElement.lang === 'en' ? 'en' : 'ru';
const t = (k, a) => {
  const v = (I18N[LANG] && I18N[LANG][k]) ?? I18N.ru[k] ?? k;
  return a !== undefined ? v.replace('%s', a) : v;
};

/* ───────── Состояние ───────── */
const S = {
  lang: LANG,
  type: 'text',                    // text | wifi | vcard | email | phone | sms | geo
  text: 'https://qr.teit.dev',
  wifiSsid: '', wifiPass: '', wifiSec: 'WPA', wifiHidden: false,
  vcFirst: '', vcLast: '', vcOrg: '', vcTitle: '', vcPhone: '', vcEmail: '', vcUrl: '', vcAddr: '',
  mailTo: '', mailSubject: '', mailBody: '',
  phone: '', smsNum: '', smsText: '', geoLat: '', geoLng: '',
  mode: 'style',                   // style | art | both
  ecc: 'H',
  fg: '#111827', fg2: '#4f46e5', gradient: false, bg: '#ffffff',
  shape: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded',
  eyeCustom: false, eyeFrameColor: '#111827', eyeBallColor: '#111827',
  bgImg: null, bgIsDemo: true, fade: 30, dotSize: 74, cellTint: 10,
  logo: null, logoSize: 22, logoBacking: 'circle', logoRound: true,
  cardRadius: 4, frameRadius: 7,
  frame: false, title: 'SCAN ME', subtitle: '',
  framePos: 'bottom', iconPos: 'left', icon: 'phone', iconImg: null,
  frameColor: '#2147e8', frameText: '#ffffff',
};

/* ───────── Иконки для рамки (сетка 24×24) ───────── */
const ICONS = {
  phone:  '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M11 17.5h2"/>',
  scan:   '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16"/>',
  camera: '<path d="M4 8.5h3l1.5-2h7l1.5 2h3v11H4z"/><circle cx="12" cy="13.5" r="3.3"/>',
  arrow:  '<path d="M12 5v14M6 13l6 6 6-6"/>',
  globe:  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><ellipse cx="12" cy="12" rx="4" ry="9"/>',
  heart:  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  wifi:   '<path d="M3 9a14 14 0 0 1 18 0M6 12.5a9.5 9.5 0 0 1 12 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
};

/* ───────── Быстрые пресеты ───────── */
const PRESETS = [
  { key: 'classic', dot: '#111827', set: { mode: 'style', fg: '#111827', bg: '#ffffff', gradient: false, shape: 'square', eyeFrame: 'square', eyeBall: 'square', eyeCustom: false, frame: false } },
  { key: 'blue', dot: '#2147e8', set: { mode: 'style', fg: '#1d3fbf', bg: '#ffffff', gradient: false, shape: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded', eyeCustom: false, frame: true, frameColor: '#2147e8', frameText: '#ffffff', title: 'SCAN ME', subtitle: '@sub', icon: 'phone', iconPos: 'left', framePos: 'bottom' } },
  { key: 'mint', dot: '#10b981', set: { mode: 'style', fg: '#0f766e', fg2: '#22c55e', gradient: true, bg: '#f0fdf4', shape: 'dot', eyeFrame: 'circle', eyeBall: 'circle', eyeCustom: false, frame: false } },
  { key: 'art', dot: '#ec4899', set: { mode: 'art', shape: 'dot', dotSize: 74, fade: 30, eyeFrame: 'rounded', eyeBall: 'rounded', eyeCustom: false, frame: false } },
  { key: 'artframe', dot: '#6366f1', set: { mode: 'both', shape: 'dot', dotSize: 74, fade: 32, eyeFrame: 'circle', eyeBall: 'circle', eyeCustom: false, frame: true, frameColor: '#111827', frameText: '#ffffff', title: 'SCAN ME', subtitle: '', icon: 'scan', iconPos: 'right', framePos: 'bottom' } },
];

/* ───────── Утилиты изображений ───────── */
function loadImageFile(file, max, asJpeg) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = reject;
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error('Не удалось открыть изображение'));
      im.onload = () => {
        const iw = im.naturalWidth || 512, ih = im.naturalHeight || 512;
        const k = Math.min(1, max / Math.max(iw, ih));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
        const x = c.getContext('2d');
        if (asJpeg) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(im, 0, 0, c.width, c.height);
        const url = c.toDataURL(asJpeg ? 'image/jpeg' : 'image/png', 0.92);
        const out = new Image();
        out.onload = () => resolve({ el: out, url, w: c.width, h: c.height });
        out.src = url;
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

function makeDemoBackground() {
  const N = 800;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, N, N);
  g.addColorStop(0, '#4338ca'); g.addColorStop(.5, '#c026d3'); g.addColorStop(1, '#f97316');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  const blob = (cx, cy, r, col) => {
    const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = rg; x.fillRect(0, 0, N, N);
  };
  blob(N * .82, N * .14, N * .55, 'rgba(34,211,238,.85)');
  blob(N * .10, N * .90, N * .55, 'rgba(250,204,21,.80)');
  blob(N * .15, N * .15, N * .45, 'rgba(99,102,241,.75)');
  blob(N * .88, N * .88, N * .45, 'rgba(244,63,94,.75)');
  x.lineWidth = N * .06; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    x.strokeStyle = `rgba(255,255,255,${0.10 + (i % 2) * 0.05})`;
    x.beginPath();
    for (let px = -20; px <= N + 20; px += 10) {
      const py = N * (0.12 + i * 0.16) + Math.sin(px / N * Math.PI * 2 + i) * N * .06;
      px === -20 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.stroke();
  }
  const url = c.toDataURL('image/jpeg', 0.9);
  const el = new Image(); el.src = url;
  return { el, url, w: N, h: N };
}

/* Цвета картинки под каждым модулем: total×total пикселей, «cover» */
function sampleGrid(img, total) {
  const big = total * 4;
  const c1 = document.createElement('canvas'); c1.width = c1.height = big;
  const x1 = c1.getContext('2d');
  x1.fillStyle = '#fff'; x1.fillRect(0, 0, big, big);
  x1.imageSmoothingQuality = 'high';
  const sc = Math.max(big / img.w, big / img.h);
  const dw = img.w * sc, dh = img.h * sc;
  x1.drawImage(img.el, (big - dw) / 2, (big - dh) / 2, dw, dh);
  const c2 = document.createElement('canvas'); c2.width = c2.height = total;
  const x2 = c2.getContext('2d');
  x2.imageSmoothingQuality = 'high';
  x2.drawImage(c1, 0, 0, total, total);
  return x2.getImageData(0, 0, total, total).data;
}

const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function darkOf(r, g, b) {                      // гарантированно тёмный, оттенок сохраняем
  const L = lum(r, g, b), k = L > 58 ? 58 / L : 1;
  return hex(r * k, g * k, b * k);
}
function lightOf(r, g, b) {                     // гарантированно светлый
  const L = lum(r, g, b), t = L < 218 ? (218 - L) / (255 - L) : 0;
  return hex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
}

/* ───────── Контуры фигур ───────── */
function pRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  if (r <= 0) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
  return `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(-(w - 2 * r))}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(-(h - 2 * r))}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}z`;
}
const pCircle = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
const pDiamond = (x, y, s) => { const h = s / 2; return `M${f(x + h)} ${f(y)}L${f(x + s)} ${f(y + h)}L${f(x + h)} ${f(y + s)}L${f(x)} ${f(y + h)}z`; };
function pPlus(x, y, s) {
  const a = s * 0.36, b = (s - a) / 2;
  return `M${f(x + b)} ${f(y)}h${f(a)}v${f(b)}h${f(b)}v${f(a)}h${f(-b)}v${f(b)}h${f(-a)}v${f(-b)}h${f(-b)}v${f(-a)}h${f(b)}z`;
}
function modulePath(shape, x, y, s) {
  switch (shape) {
    case 'square':  return pRect(x - .03, y - .03, s + .06, s + .06, 0);   // лёгкий нахлёст против швов
    case 'dot':     return pCircle(x + s / 2, y + s / 2, s / 2);
    case 'diamond': return pDiamond(x, y, s);
    case 'plus':    return pPlus(x, y, s);
    default:        return pRect(x, y, s, s, s * 0.32);
  }
}
function eyeFramePath(kind, x, y) {
  const u = CELL;
  if (kind === 'circle') return pCircle(x + 3.5 * u, y + 3.5 * u, 3.5 * u) + pCircle(x + 3.5 * u, y + 3.5 * u, 2.5 * u);
  const ro = kind === 'rounded' ? 2.1 * u : 0, ri = kind === 'rounded' ? 1.2 * u : 0;
  return pRect(x, y, 7 * u, 7 * u, ro) + pRect(x + u, y + u, 5 * u, 5 * u, ri);
}
function eyeBallPath(kind, x, y) {
  const u = CELL;
  if (kind === 'circle') return pCircle(x + 3.5 * u, y + 3.5 * u, 1.5 * u);
  return pRect(x + 2 * u, y + 2 * u, 3 * u, 3 * u, kind === 'rounded' ? 0.9 * u : 0);
}

/* ───────── Матрица ───────── */
function makeMatrix(text, ecc) {
  const qr = qrcode(0, ecc);
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const m = [];
  for (let r = 0; r < n; r++) { m.push([]); for (let c = 0; c < n; c++) m[r].push(qr.isDark(r, c)); }
  return { n, m };
}

/* ───────── Измерение текста ───────── */
let _mctx;
function textW(str, size, weight) {
  _mctx = _mctx || document.createElement('canvas').getContext('2d');
  _mctx.font = `${weight} ${size}px ${FONT}`;
  return _mctx.measureText(str).width;
}

/* ───────── Шрифт Inter: текст рисуем кривыми ───────── */
const FONT_SUBSETS = ['latin', 'cyrillic', 'cyrillic-ext', 'latin-ext'];
let FONTS = null;                          // { 500: [Font…], 800: [Font…] }

async function loadFonts() {
  if (typeof opentype === 'undefined') return;
  try {
    const out = { 500: [], 800: [] };
    await Promise.all([500, 800].flatMap(w => FONT_SUBSETS.map(async (sub, i) => {
      const r = await fetch(`/fonts/inter-${sub}-${w}.woff`);
      if (!r.ok) throw new Error(sub);
      out[w][i] = opentype.parse(await r.arrayBuffer());
    })));
    FONTS = out;
    schedule();
  } catch (_) { FONTS = null; }
}

/* Раскладка строки. build=false — только измерение. missing=true, если в шрифте нет какого-то символа. */
function layoutText(str, size, weight, spacing, x, y, build) {
  const list = FONTS[weight];
  let d = '', cx = x, missing = false, pg = null, pf = null;
  for (const ch of str) {
    let font = null;
    for (const ft of list) if (ft.charToGlyphIndex(ch) > 0) { font = ft; break; }
    if (!font) { missing = true; pg = null; continue; }
    const g = font.charToGlyph(ch), k = size / font.unitsPerEm;
    if (pg && pf === font) { try { cx += font.getKerningValue(pg, g) * k; } catch (_) {} }
    if (build) d += g.getPath(cx, y, size).toPathData(2);
    cx += g.advanceWidth * k + spacing; pg = g; pf = font;
  }
  return { d, width: Math.max(0, cx - x - (str.length ? spacing : 0)), missing };
}
function measureText(str, size, weight, spacing = 0) {
  if (FONTS) { const r = layoutText(str, size, weight, spacing, 0, 0, false); if (!r.missing) return r.width; }
  return textW(str, size, weight) + spacing * str.length;
}
function drawText(str, x, y, size, weight, anchor, fill, opacity, spacing, flags) {
  const op = opacity ? ` fill-opacity="${opacity}"` : '';
  if (FONTS) {
    const w = layoutText(str, size, weight, spacing, 0, 0, false);
    if (!w.missing) {
      const x0 = anchor === 'middle' ? x - w.width / 2 : x;
      return `<path d="${layoutText(str, size, weight, spacing, x0, y, true).d}" fill="${fill}"${op}/>`;
    }
  }
  flags.live = true;
  const ls = spacing ? ` letter-spacing="${f(spacing)}"` : '';
  return `<text x="${f(x)}" y="${f(y)}" font-family='${FONT}' font-size="${f(size)}" font-weight="${weight}" fill="${fill}"${op} text-anchor="${anchor}"${ls}>${esc(str)}</text>`;
}

/* ───────── Сборка SVG ───────── */
function buildSVG(cfg, matrix, px) {
  const { n, m } = matrix;
  const u = CELL;
  // Чем сильнее скруглена карточка, тем дальше от краёв отодвигается содержимое,
  // чтобы углы не срезали модули: нужный отступ a >= (1 - 1/√2) * R + запас.
  const pr = Math.min(50, cfg.cardRadius) / 100;
  const q = Math.max(QUIET, (0.293 * pr * n + 0.5) / (1 - 0.586 * pr));
  const total = n + 2 * q;
  const Sz = total * u;                     // сторона области QR
  const uid = 'q' + Math.random().toString(36).slice(2, 8);
  const art = cfg.mode === 'art' || cfg.mode === 'both';
  const useLogo = cfg.mode !== 'art' && cfg.logo;
  const defs = [];
  const flags = { live: false };

  /* геометрия рамки */
  const frame = cfg.frame;
  const pad = frame ? Sz * 0.055 : 0;
  const barH = frame ? Sz * 0.2 : 0;
  const W = Sz + 2 * pad;
  const qx = pad, qy = frame && cfg.framePos === 'top' ? barH : pad;
  const totalH = frame ? (cfg.framePos === 'top' ? barH + Sz + pad : pad + Sz + barH) : Sz;
  const outW = frame ? W : Sz;
  const qrR = Sz * Math.min(50, cfg.cardRadius) / 100;

  /* ── слой QR (локальные координаты 0..Sz) ── */
  let body = `<rect width="${f(Sz)}" height="${f(Sz)}" fill="${cfg.bg}"/>`;

  let samples = null, sampleN = 0;
  if (art && cfg.bgImg) {
    body += `<image x="0" y="0" width="${f(Sz)}" height="${f(Sz)}" preserveAspectRatio="xMidYMid slice" xlink:href="${cfg.bgImg.url}"/>`;
    if (cfg.fade > 0) body += `<rect width="${f(Sz)}" height="${f(Sz)}" fill="#fff" opacity="${f(cfg.fade / 100)}"/>`;
    sampleN = Math.ceil(total * 2);
    samples = sampleGrid(cfg.bgImg, sampleN);
  }

  /* область логотипа */
  let logoBox = null;
  if (useLogo) {
    const L = n * u * cfg.logoSize / 100;
    const rBack = L / 2 * (cfg.logoBacking === 'none' ? 1 : 1.14);
    logoBox = { L, rBack, clear: rBack + u * 0.35 };
  }
  const cleared = (r, c) => {
    if (!logoBox) return false;
    const dx = (c + q + .5) * u - Sz / 2, dy = (r + q + .5) * u - Sz / 2;
    return cfg.logoBacking === 'square'
      ? Math.max(Math.abs(dx), Math.abs(dy)) < logoBox.clear
      : Math.hypot(dx, dy) < logoBox.clear;
  };
  const isEye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  /* заливка точек */
  let fgFill = cfg.fg;
  if (cfg.gradient && cfg.mode === 'style') {
    defs.push(`<linearGradient id="${uid}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f(Sz)}" y2="${f(Sz)}"><stop offset="0" stop-color="${cfg.fg}"/><stop offset="1" stop-color="${cfg.fg2}"/></linearGradient>`);
    fgFill = `url(#${uid}g)`;
  }

  /* точки */
  if (!art) {
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!m[r][c] || isEye(r, c) || cleared(r, c)) continue;
      d += modulePath(cfg.shape, (c + q) * u, (r + q) * u, u);
    }
    body += `<path d="${d}" fill="${fgFill}"/>`;
  } else {
    const s = u * cfg.dotSize / 100;
    const tint = cfg.cellTint / 100;
    let marks = '', backDark = '', backLight = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (isEye(r, c) || cleared(r, c)) continue;
      const dark = m[r][c];
      const sr = Math.min(sampleN - 1, Math.floor((r + q + 0.5) / total * sampleN));
      const sc = Math.min(sampleN - 1, Math.floor((c + q + 0.5) / total * sampleN));
      const k = (sr * sampleN + sc) * 4;
      let col;
      if (samples) {
        const R = samples[k], G = samples[k + 1], B = samples[k + 2];
        col = dark ? darkOf(R, G, B) : lightOf(R, G, B);
      } else col = dark ? '#111827' : '#ffffff';
      const sz = dark ? s : s * 0.86;
      const x = (c + q) * u + (u - sz) / 2, y = (r + q) * u + (u - sz) / 2;
      if (tint > 0) {
        const cell = `M${(c + q) * u} ${(r + q) * u}h${u}v${u}h${-u}z`;
        if (dark) backDark += cell; else backLight += cell;
      }
      marks += `<path d="${modulePath(cfg.shape, x, y, sz)}" fill="${col}"/>`;
    }
    if (backLight) body += `<path d="${backLight}" fill="#fff" opacity="${f(tint)}"/>`;
    if (backDark)  body += `<path d="${backDark}" fill="#0b1020" opacity="${f(tint)}"/>`;
    body += marks;
  }

  /* «глаза» */
  const eyeCol = cfg.eyeCustom
    ? { frame: cfg.eyeFrameColor, ball: cfg.eyeBallColor }
    : (art ? { frame: '#0b1020', ball: '#0b1020' } : { frame: fgFill, ball: fgFill });
  const eyePos = [[q, q], [q + n - 7, q], [q, q + n - 7]];
  for (const [ex, ey] of eyePos) {
    const x = ex * u, y = ey * u;
    if (art) body += `<path d="${pRect(x - u, y - u, 9 * u, 9 * u, 2.6 * u)}" fill="${cfg.bg}" opacity=".94"/>`;
    body += `<path d="${eyeFramePath(cfg.eyeFrame, x, y)}" fill="${eyeCol.frame}" fill-rule="evenodd"/>`;
    body += `<path d="${eyeBallPath(cfg.eyeBall, x, y)}" fill="${eyeCol.ball}"/>`;
  }

  /* логотип */
  if (useLogo) {
    const cx = Sz / 2, cy = Sz / 2, L = logoBox.L;
    if (cfg.logoBacking === 'circle') body += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(logoBox.rBack)}" fill="${cfg.bg}"/>`;
    if (cfg.logoBacking === 'square') body += `<path d="${pRect(cx - logoBox.rBack, cy - logoBox.rBack, 2 * logoBox.rBack, 2 * logoBox.rBack, logoBox.rBack * 0.28)}" fill="${cfg.bg}"/>`;
    let clip = '';
    if (cfg.logoRound) {
      defs.push(`<clipPath id="${uid}l"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(L / 2)}"/></clipPath>`);
      clip = ` clip-path="url(#${uid}l)"`;
    }
    body += `<image x="${f(cx - L / 2)}" y="${f(cy - L / 2)}" width="${f(L)}" height="${f(L)}" preserveAspectRatio="${cfg.logoRound ? 'xMidYMid slice' : 'xMidYMid meet'}" xlink:href="${cfg.logo.url}"${clip}/>`;
  }

  defs.push(`<clipPath id="${uid}c"><rect width="${f(Sz)}" height="${f(Sz)}" rx="${f(qrR)}"/></clipPath>`);
  let out = `<g transform="translate(${f(qx)} ${f(qy)})"><g clip-path="url(#${uid}c)">${body}</g></g>`;

  /* ── рамка ── */
  if (frame) {
    const fr = `<rect width="${f(W)}" height="${f(totalH)}" rx="${f(W * Math.min(50, cfg.frameRadius) / 100)}" fill="${cfg.frameColor}"/>`;
    const barY = cfg.framePos === 'top' ? 0 : pad + Sz;
    const cy = barY + barH / 2 + (cfg.framePos === 'top' ? -pad * 0.1 : pad * 0.1);
    const hasIcon = cfg.iconPos !== 'none';
    const d = barH * 0.6, gap = d * 0.34, mx = W * 0.07;
    let textX, anchor, avail;
    let iconG = '';
    if (hasIcon) {
      const ix = cfg.iconPos === 'left' ? mx : W - mx - d;
      const iy = cy - d / 2;
      const sw = d * 0.055;
      let glyph;
      if (cfg.iconImg) {
        defs.push(`<clipPath id="${uid}i"><circle cx="${f(d / 2)}" cy="${f(d / 2)}" r="${f(d / 2)}"/></clipPath>`);
        glyph = `<image width="${f(d)}" height="${f(d)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${uid}i)" xlink:href="${cfg.iconImg.url}"/>`;
      } else {
        const sc = (d * 0.56) / 24, off = d * 0.22;
        glyph = `<circle cx="${f(d / 2)}" cy="${f(d / 2)}" r="${f(d / 2 - sw / 2)}" fill="none" stroke="${cfg.frameText}" stroke-width="${f(sw)}"/>` +
          `<g transform="translate(${f(off)} ${f(off)}) scale(${f(sc)})" fill="none" stroke="${cfg.frameText}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" color="${cfg.frameText}">${ICONS[cfg.icon] || ICONS.phone}</g>`;
      }
      iconG = `<g transform="translate(${f(ix)} ${f(iy)})">${glyph}</g>`;
      if (cfg.iconPos === 'left') { textX = mx + d + gap; anchor = 'start'; avail = W - textX - mx; }
      else { textX = mx; anchor = 'start'; avail = W - mx - d - gap - mx; }
    } else { textX = W / 2; anchor = 'middle'; avail = W - 2 * mx; }

    const title = cfg.title.trim(), sub = cfg.subtitle.trim();
    let txt = '';
    if (title || sub) {
      let ft = barH * (sub ? 0.33 : 0.42), fs = barH * 0.18;
      if (title) { const w = measureText(title, ft, 800, ft * 0.02); if (w > avail) ft *= avail / w; }
      if (sub)   { const w = measureText(sub, fs, 500, 0);           if (w > avail) fs *= avail / w; }
      const block = (title ? ft : 0) + (sub ? fs * (title ? 1.5 : 1) : 0);
      let y0 = cy - block / 2;
      if (title) {
        const ty = y0 + ft * 0.82;
        txt += drawText(title, textX, ty, ft, 800, anchor, cfg.frameText, 0, ft * 0.02, flags);
        y0 = ty;
      }
      if (sub) {
        const sy = title ? y0 + fs * 1.45 : y0 + fs * 0.85;
        txt += drawText(sub, textX, sy, fs, 500, anchor, cfg.frameText, '.92', 0, flags);
      }
    }
    out = fr + out + iconG + txt;
  }

  const sizeAttr = px ? ` width="${px}" height="${Math.round(px * totalH / outW)}"` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${f(outW)} ${f(totalH)}"${sizeAttr} role="img" aria-label="QR-код"><defs>${defs.join('')}</defs>${out}</svg>`;
  return { svg, W: outW, H: totalH, live: flags.live };
}


/* ───────── Содержимое QR ───────── */
const wesc = v => String(v).replace(/([\;,:"])/g, '\\$1');                                  // Wi-Fi
const vesc = v => String(v).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1'); // vCard
const phoneOf = v => String(v).replace(/[^\d+]/g, '');

function payload() {
  const v = k => String(S[k] ?? '').trim();
  switch (S.type) {
    case 'wifi': {
      if (!v('wifiSsid')) return '';
      const sec = S.wifiSec;
      return `WIFI:T:${sec};S:${wesc(S.wifiSsid)};` + (sec !== 'nopass' ? `P:${wesc(S.wifiPass)};` : '') + (S.wifiHidden ? 'H:true;' : '') + ';';
    }
    case 'vcard': {
      if (!(v('vcFirst') || v('vcLast') || v('vcOrg') || v('vcPhone') || v('vcEmail'))) return '';
      const fn = [v('vcFirst'), v('vcLast')].filter(Boolean).join(' ') || v('vcOrg');
      const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vesc(v('vcLast'))};${vesc(v('vcFirst'))};;;`, `FN:${vesc(fn)}`];
      if (v('vcOrg')) L.push(`ORG:${vesc(v('vcOrg'))}`);
      if (v('vcTitle')) L.push(`TITLE:${vesc(v('vcTitle'))}`);
      if (v('vcPhone')) L.push(`TEL;TYPE=CELL:${phoneOf(v('vcPhone'))}`);
      if (v('vcEmail')) L.push(`EMAIL:${v('vcEmail')}`);
      if (v('vcUrl')) L.push(`URL:${v('vcUrl')}`);
      if (v('vcAddr')) L.push(`ADR;TYPE=WORK:;;${vesc(v('vcAddr'))};;;;`);
      L.push('END:VCARD');
      return L.join('\n');
    }
    case 'email': {
      if (!v('mailTo')) return '';
      const q = [];
      if (v('mailSubject')) q.push('subject=' + encodeURIComponent(S.mailSubject.trim()));
      if (v('mailBody')) q.push('body=' + encodeURIComponent(S.mailBody.trim()));
      return 'mailto:' + v('mailTo') + (q.length ? '?' + q.join('&') : '');
    }
    case 'phone': return phoneOf(v('phone')) ? 'tel:' + phoneOf(v('phone')) : '';
    case 'sms':   return phoneOf(v('smsNum')) ? `SMSTO:${phoneOf(v('smsNum'))}:${S.smsText.trim()}` : '';
    case 'geo': {
      const la = parseFloat(v('geoLat').replace(',', '.')), lo = parseFloat(v('geoLng').replace(',', '.'));
      if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return '';
      return `geo:${la},${lo}`;
    }
    default: return S.text.trim() ? S.text : '';
  }
}

/* ───────── Рендер и проверка ───────── */
const stage = $('#stage'), checkEl = $('#check');
let last = null;           // { cfg, matrix }
let raf = 0, verifyTimer = 0, verifyToken = 0;

const currentCfg = () => ({ ...S, text: payload() });

function showStageMessage(html) {
  stage.innerHTML = `<div class="err" style="color:var(--muted)">${html}</div>`;
}

function render() {
  raf = 0;
  const text = payload();
  if (!text) {
    last = null;
    showStageMessage(esc(t(S.type === 'text' ? 'err.empty' : 'err.fill')));
    setCheck('', '');
    $('#fontWarn').hidden = true;
    return;
  }
  let matrix;
  try { matrix = makeMatrix(text, S.ecc); }
  catch (e) {
    last = null;
    stage.innerHTML = `<div class="err">${esc(t('err.long'))}</div>`;
    setCheck('', '');
    return;
  }
  const cfg = currentCfg();
  const built = buildSVG(cfg, matrix);
  last = { cfg, matrix };
  stage.innerHTML = built.svg;
  const fw = $('#fontWarn'); fw.hidden = !built.live; fw.textContent = built.live ? t('warn.nofont') : '';
  setCheck('', esc(t('chk.checking')));
  clearTimeout(verifyTimer);
  verifyTimer = setTimeout(verify, 260);
}
const schedule = () => { if (!raf) raf = requestAnimationFrame(render); };

function setCheck(cls, html) { checkEl.className = 'check ' + cls; checkEl.innerHTML = html; checkEl.hidden = !html; }

async function rasterize(px, paper) {
  const { cfg, matrix } = last;
  const { svg, W, H } = buildSVG(cfg, matrix, px);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round(px * H / W);
  const x = c.getContext('2d');
  if (paper) { x.fillStyle = paper; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* ZXing: пробуем два бинаризатора. Телефоны ведут себя как один из них или между ними. */
function decodeWith(Bin, lum, w, h) {
  try {
    const hints = new Map();
    hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.QR_CODE]);
    const reader = new ZXing.MultiFormatReader(); reader.setHints(hints);
    const src = new ZXing.RGBLuminanceSource(lum, w, h);
    return reader.decode(new ZXing.BinaryBitmap(new Bin(src))).getText();
  } catch (_) { return null; }
}

function tipsText() {
  const tips = [];
  if (S.mode !== 'style') tips.push(t('tip.art'));
  if (S.mode !== 'art' && S.logo) tips.push(t('tip.logo'));
  if (last && last.cfg.text.length > 60) tips.push(t('tip.short'));
  if (S.ecc !== 'H') tips.push(t('tip.ecc'));
  if (!tips.length) tips.push(t('tip.shape'));
  return tips.join(', ');
}

async function verify() {
  if (!last) return;
  const token = ++verifyToken;
  try {
    const c = await rasterize(720, '#ffffff');
    if (token !== verifyToken) return;
    const { data, width, height } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const lum = new Uint8ClampedArray(width * height);
    for (let i = 0; i < lum.length; i++) lum[i] = (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) | 0;
    const a = decodeWith(ZXing.GlobalHistogramBinarizer, lum, width, height);
    const b = decodeWith(ZXing.HybridBinarizer, lum, width, height);
    const want = last.cfg.text;
    const okA = a === want, okB = b === want;
    const dense = last.matrix.n > 57 ? ' ' + esc(t('hint.dense')) : '';
    if (okA && okB) setCheck('ok', `${esc(t('chk.ok'))} <small>${esc(t('chk.ok.d'))}${dense}</small>`);
    else if (okA || okB) setCheck('warn', `${esc(t('chk.warn'))} <small>${esc(t('chk.warn.d', tipsText()))}</small>`);
    else if (a || b) setCheck('bad', `${esc(t('chk.wrong'))} <small>${esc(t('chk.wrong.d', tipsText()))}</small>`);
    else setCheck('bad', `${esc(t('chk.fail'))} <small>${esc(t('chk.fail.d', tipsText()))}</small>`);
  } catch (e) {
    setCheck('', '');
  }
}

/* ───────── Экспорт ───────── */
const fname = ext => `teit-qr-${S.type}-${S.mode}.${ext}`;
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const toBlob = c => new Promise(res => c.toBlob(res, 'image/png'));
const loadScript = src => new Promise((res, rej) => {
  const el = document.createElement('script');
  el.src = src; el.onload = res; el.onerror = () => rej(new Error(src));
  document.head.appendChild(el);
});

$('#dlPng').addEventListener('click', async () => {
  if (!last) return;
  const c = await rasterize(+$('#pngSize').value);
  download(await toBlob(c), fname('png'));
});
$('#dlSvg').addEventListener('click', () => {
  if (!last) return;
  const { svg } = buildSVG(last.cfg, last.matrix, 1024);
  download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + svg], { type: 'image/svg+xml' }), fname('svg'));
});
$('#dlPdf').addEventListener('click', async e => {
  if (!last) return;
  const btn = e.currentTarget, old = btn.textContent;
  btn.textContent = t('pdf.busy'); btn.disabled = true;
  let holder;
  try {
    if (!window.jspdf) await loadScript('/vendor/jspdf.umd.min.js');
    if (!window.svg2pdf) await loadScript('/vendor/svg2pdf.umd.min.js');
    const mm = +$('#printSize').value;
    const { svg, W, H } = buildSVG(last.cfg, last.matrix);
    const hmm = mm * H / W;
    holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:1000px;visibility:hidden';
    holder.innerHTML = svg;
    document.body.appendChild(holder);
    const el = holder.firstElementChild;
    el.setAttribute('width', 1000); el.setAttribute('height', 1000 * H / W);
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: [mm, hmm], orientation: mm > hmm ? 'l' : 'p' });
    const run = (window.svg2pdf && window.svg2pdf.svg2pdf) || window.svg2pdf;
    await run(el, pdf, { x: 0, y: 0, width: mm, height: hmm });
    download(pdf.output('blob'), fname('pdf'));
    btn.textContent = old;
  } catch (err) {
    console.error(err);
    btn.textContent = t('pdf.fail');
    setTimeout(() => (btn.textContent = t('btn.pdf')), 1800);
  } finally {
    if (holder) holder.remove();
    btn.disabled = false;
  }
});
$('#copyPng').addEventListener('click', async e => {
  if (!last) return;
  const btn = e.currentTarget;
  try {
    const c = await rasterize(1024);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(c) })]);
    btn.textContent = t('copied');
  } catch (_) { btn.textContent = t('copyfail'); }
  setTimeout(() => (btn.textContent = t('btn.copy')), 1600);
});

/* ───────── Привязка контролов ───────── */
function readEl(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'range') return +el.value;
  return el.value;
}
function syncControls() {
  $$('[data-k]').forEach(el => {
    const k = el.dataset.k;
    if (el.classList.contains('seg')) {
      $$('[data-v]', el).forEach(b => b.classList.toggle('on', b.dataset.v === S[k]));
    } else if (el.type === 'checkbox') el.checked = !!S[k];
    else if (el.value !== String(S[k])) el.value = S[k];
  });
  $$('output[data-o]').forEach(o => (o.textContent = S[o.dataset.o] + (o.dataset.suffix || '')));
  $$('[data-show]').forEach(sec => (sec.hidden = !sec.dataset.show.split(' ').includes(S.mode)));
  $$('[data-type]').forEach(sec => (sec.hidden = !sec.dataset.type.split(' ').includes(S.type)));
  const cond = {
    gradient: S.gradient, eyeCustom: S.eyeCustom, logo: !!S.logo, frame: S.frame,
    iconOn: S.iconPos !== 'none', wifiPass: S.wifiSec !== 'nopass',
  };
  $$('[data-cond]').forEach(el => (el.hidden = !cond[el.dataset.cond]));
  $$('#icons button').forEach(b => b.classList.toggle('on', !S.iconImg && b.dataset.v === S.icon));
  $('#modeHint').textContent = t('hint.mode.' + S.mode);
  $('#bgNote').textContent = t(S.bgIsDemo ? 'note.demo' : 'note.crop');
}

$$('[data-k]').forEach(el => {
  const k = el.dataset.k;
  if (el.classList.contains('seg')) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      if (k === 'lang') {
        // обычный клик меняет язык на месте, чтобы не потерять настройки; новая вкладка открывается как ссылка
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); setLang(b.dataset.v); return;
      }
      S[k] = b.dataset.v;
      if (k === 'mode') onModeChange();
      syncControls(); schedule();
    });
  } else {
    el.addEventListener('input', () => { S[k] = readEl(el); syncControls(); schedule(); });
  }
});

function onModeChange() {
  if (S.mode !== 'style') S.ecc = 'H';
}

/* пресеты и иконки (подписи зависят от языка) */
function buildPresets() {
  const box = $('#presets'); box.innerHTML = '';
  PRESETS.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'preset';
    b.innerHTML = `<i style="background:${p.dot}"></i>${esc(t('p.' + p.key))}`;
    b.addEventListener('click', () => {
      const set = { ...p.set };
      if (set.subtitle === '@sub') set.subtitle = t('sub.default');
      Object.assign(S, set); onModeChange(); syncControls(); schedule();
    });
    box.appendChild(b);
  });
}
function buildIcons() {
  const box = $('#icons'); box.innerHTML = '';
  Object.keys(ICONS).forEach(name => {
    const b = document.createElement('button');
    const label = t('ic.' + name);
    b.type = 'button'; b.dataset.v = name; b.title = label; b.setAttribute('aria-label', label);
    b.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
    b.addEventListener('click', () => { S.icon = name; S.iconImg = null; syncControls(); schedule(); });
    box.appendChild(b);
  });
}

function applyI18n() {
  document.documentElement.lang = LANG;
  document.title = t('meta.title');
  $$('[data-i18n]').forEach(el => (el.textContent = t(el.dataset.i18n)));
  $$('[data-i18n-ph]').forEach(el => (el.placeholder = t(el.dataset.i18nPh)));
  $('.brand').href = `/${LANG}/`;
  const tl = $('#toolsLink');
  if (tl) tl.href = `https://tools.teit.dev/${LANG === 'en' ? 'en' : 'ru'}/?utm_source=qr&utm_medium=footer`;
  buildPresets(); buildIcons();
  S.lang = LANG;
  syncControls();
}
function setLang(l) {
  LANG = l;
  try { localStorage.setItem('teitqr.lang', l); } catch (_) {}
  history.replaceState(null, '', `/${l}/${location.search}${location.hash}`);
  applyI18n(); schedule();
}

/* геопозиция */
$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(pos => {
    S.geoLat = pos.coords.latitude.toFixed(6); S.geoLng = pos.coords.longitude.toFixed(6);
    syncControls(); schedule();
  }, () => {}, { enableHighAccuracy: true, timeout: 8000 });
});

/* загрузка файлов */
const imgError = err => alert(t('err.img') + (err && err.message && err.message !== t('err.img') ? ': ' + err.message : ''));
$('#bgFile').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try { S.bgImg = await loadImageFile(file, 1200, true); S.bgIsDemo = false; } catch (err) { imgError(err); }
  e.target.value = ''; syncControls(); schedule();
});
$('#bgReset').addEventListener('click', () => { S.bgImg = makeDemoBackground(); S.bgImg.el.onload = schedule; S.bgIsDemo = true; syncControls(); schedule(); });
$('#logoFile').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try { S.logo = await loadImageFile(file, 600, false); } catch (err) { imgError(err); }
  e.target.value = ''; syncControls(); schedule();
});
$('#logoReset').addEventListener('click', () => { S.logo = null; syncControls(); schedule(); });
$('#iconFile').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try { S.iconImg = await loadImageFile(file, 256, false); } catch (err) { imgError(err); }
  e.target.value = ''; syncControls(); schedule();
});

/* старт */
S.bgImg = makeDemoBackground();
S.bgImg.el.onload = () => schedule();
applyI18n();
schedule();
loadFonts();

})();
