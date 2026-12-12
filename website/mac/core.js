/* Dottie's interactive Mac for the website: the desktop, windows, menu bar, dock, Spotlight and Control Center.
   Apps live in apps.js (DM.apps), Dottie herself (cursor, voice, demos, watch me) in dottie.js.
   The screen is a fixed 1440x900 page scaled to fit, so every position in here is in those logical pixels. */
(function () {
  'use strict';
  const DM = window.DM = window.DM || {};
  DM.apps = DM.apps || {};

  /* ---------- small helpers ---------- */
  DM.esc = text => String(text == null ? '' : text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  DM.clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  DM.seeded = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  DM.money = amount => '$' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  DM.uid = (() => { let counter = 1000; return prefix => (prefix || 'id') + (++counter); })();
  const cssValue = value => String(value).replace(/["\\]/g, '\\$&');

  /* ---------- icons: drawn here, Mac-like but our own ---------- */
  const squircle = (fill, glyph, id) => `<svg viewBox="0 0 64 64"><defs>${fill.defs || ''}</defs><rect x="3" y="3" width="58" height="58" rx="14" fill="${fill.paint}"/>` +
    `<rect x="3" y="3" width="58" height="58" rx="14" fill="url(#gl)" opacity=".0"/>${glyph}</svg>`;
  const grad = (id, top, bottom) => ({ defs: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`, paint: `url(#${id})` });
  const ICON = {
    finder: squircle(grad('gf', '#5ab0ff', '#1c6fe8'), '<path d="M14 24a4 4 0 0 1 4-4h10l4 4h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#fff" opacity=".95"/><circle cx="26" cy="34" r="2.2" fill="#1c6fe8"/><circle cx="38" cy="34" r="2.2" fill="#1c6fe8"/><path d="M26 39q6 4 12 0" stroke="#1c6fe8" stroke-width="2" fill="none" stroke-linecap="round"/>'),
    mail: squircle(grad('gm', '#6cc4ff', '#2d7cf6'), '<rect x="13" y="20" width="38" height="25" rx="4" fill="#fff"/><path d="M14 22l18 13 18-13" stroke="#2d7cf6" stroke-width="2.6" fill="none" stroke-linejoin="round"/>'),
    messages: squircle(grad('gs', '#6ef08a', '#1fbf4b'), '<path d="M32 15c-10.5 0-19 7-19 15.5 0 5 3 9.4 7.6 12.2L19 50l8.2-4.3c1.5.3 3.1.5 4.8.5 10.5 0 19-7 19-15.5S42.5 15 32 15z" fill="#fff"/>'),
    notes: squircle(grad('gn', '#fffdf4', '#f3eedb'), '<rect x="3" y="3" width="58" height="15" rx="14" fill="#f6c843"/><rect x="3" y="11" width="58" height="7" fill="#f6c843"/><g stroke="#d8d1bb" stroke-width="1.6"><path d="M12 28h40M12 36h40M12 44h40M12 52h28"/></g>'),
    calendar: squircle(grad('gc', '#ffffff', '#f2f2f4'), '<text x="32" y="19" font-size="9" font-weight="700" fill="#f2423a" text-anchor="middle" font-family="system-ui">WED</text><text x="32" y="48" font-size="27" font-weight="300" fill="#222" text-anchor="middle" font-family="system-ui">10</text>'),
    reminders: squircle(grad('gr', '#ffffff', '#f1f1f4'), '<circle cx="17" cy="21" r="4.2" fill="#3b82f6"/><circle cx="17" cy="33" r="4.2" fill="#f59e0b"/><circle cx="17" cy="45" r="4.2" fill="#ef4444"/><g stroke="#cfcbd6" stroke-width="2.4" stroke-linecap="round"><path d="M27 21h22M27 33h22M27 45h16"/></g>'),
    music: squircle(grad('gu', '#ff6b8a', '#f2244f'), '<path d="M26 44V22l18-4v22" stroke="#fff" stroke-width="3.2" fill="none" stroke-linejoin="round"/><circle cx="22" cy="44" r="5" fill="#fff"/><circle cx="40" cy="40" r="5" fill="#fff"/>'),
    sheets: squircle(grad('gh', '#3fdc94', '#0e9f63'), '<rect x="14" y="16" width="36" height="32" rx="3" fill="#fff"/><g stroke="#0e9f63" stroke-width="2"><path d="M14 26h36M14 37h36M26 16v32M38 16v32"/></g>'),
    photos: squircle(grad('gp', '#ffffff', '#f4f2f7'), '<rect x="12" y="15" width="40" height="34" rx="5" fill="url(#gpp)"/><defs><linearGradient id="gpp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><circle cx="23" cy="25" r="4" fill="#fff8d6"/><path d="M12 44l12-11 9 8 6-5 13 11v2H12z" fill="#fff" opacity=".85"/>'),
    meet: squircle(grad('gt', '#38e0c6', '#0e9488'), '<rect x="13" y="22" width="26" height="21" rx="5" fill="#fff"/><path d="M41 29l10-6v19l-10-6z" fill="#fff"/>'),
    settings: squircle(grad('gg', '#b9b6c0', '#7d7987'), '<circle cx="32" cy="32" r="13" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="5.1 3.1"/><circle cx="32" cy="32" r="8.5" fill="#fff"/><circle cx="32" cy="32" r="4" fill="#8d8996"/>'),
    dottie: squircle(grad('gd', '#2a2338', '#0f0c17'), '<defs><linearGradient id="gdm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6c768"/><stop offset=".5" stop-color="#ea7fa6"/><stop offset="1" stop-color="#9a6bff"/></linearGradient></defs><circle cx="32" cy="32" r="15" fill="url(#gdm)"/><rect x="26" y="27" width="4" height="8" rx="2" fill="#1a1222"/><rect x="34" y="27" width="4" height="8" rx="2" fill="#1a1222"/>'),
    trash: '<svg viewBox="0 0 64 64"><path d="M16 18h32l-3 38a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z" fill="rgba(235,235,245,.55)" stroke="rgba(255,255,255,.8)" stroke-width="1.5"/><g stroke="rgba(80,80,95,.45)" stroke-width="1.6"><path d="M26 24v30M32 24v30M38 24v30"/></g><rect x="13" y="13" width="38" height="6" rx="3" fill="rgba(240,240,248,.85)"/></svg>',
    trashFull: '<svg viewBox="0 0 64 64"><path d="M16 18h32l-3 38a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z" fill="rgba(235,235,245,.55)" stroke="rgba(255,255,255,.8)" stroke-width="1.5"/><path d="M20 22h24l-2 10H22z" fill="#f4f1e8"/><path d="M24 17l8-6 9 5" fill="#e9e3d2"/><rect x="13" y="13" width="38" height="6" rx="3" fill="rgba(240,240,248,.85)"/></svg>',
    preview: squircle(grad('gv', '#e8f0ff', '#b8cdf6'), '<rect x="16" y="14" width="32" height="38" rx="3" fill="#fff"/><circle cx="36" cy="34" r="8" fill="none" stroke="#2d7cf6" stroke-width="3"/><path d="M42 40l6 6" stroke="#2d7cf6" stroke-width="3.5" stroke-linecap="round"/>')
  };
  const fileColors = { pdf: '#ef4444', doc: '#3b82f6', sheet: '#10b981', key: '#f97316', img: '#8b5cf6', shot: '#64748b', zip: '#a3a3a3', mov: '#0ea5e9', txt: '#71717a', mp3: '#ec4899', dmg: '#94a3b8' };
  DM.fileIcon = (file) => {
    if (file.kind === 'folder') {
      const tint = file.tint || '#5aa8f5';
      return `<svg viewBox="0 0 64 64"><path d="M6 16a5 5 0 0 1 5-5h14l5 5h23a5 5 0 0 1 5 5v4H6z" fill="${tint}" opacity=".75"/><rect x="6" y="20" width="52" height="34" rx="5" fill="${tint}"/><rect x="6" y="20" width="52" height="6" fill="#fff" opacity=".18"/>${file.glyph ? `<text x="32" y="44" text-anchor="middle" font-size="15" fill="#fff" opacity=".7" font-family="system-ui">${file.glyph}</text>` : ''}</svg>`;
    }
    if (file.type === 'img' || file.type === 'shot') {
      const hue = file.hue == null ? 220 : file.hue;
      return `<svg viewBox="0 0 64 64"><rect x="8" y="12" width="48" height="40" rx="3" fill="#fff" stroke="#d4d0da"/><rect x="11" y="15" width="42" height="34" fill="hsl(${hue} 60% 62%)"/>` +
        (file.type === 'shot' ? `<rect x="14" y="19" width="22" height="3" fill="#fff" opacity=".8"/><rect x="14" y="25" width="30" height="3" fill="#fff" opacity=".55"/><rect x="14" y="31" width="18" height="3" fill="#fff" opacity=".55"/>` : `<circle cx="22" cy="25" r="4" fill="#fff" opacity=".85"/><path d="M11 45l13-11 9 7 7-5 13 9v4H11z" fill="#fff" opacity=".6"/>`) + '</svg>';
    }
    const color = fileColors[file.type] || '#71717a';
    const label = (file.type || 'file').toUpperCase().replace('SHEET', 'XLSX').replace('KEY', 'DECK');
    return `<svg viewBox="0 0 64 64"><path d="M14 6h26l12 12v38a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#fff" stroke="#d4d0da"/><path d="M40 6v12h12" fill="#eeebf2" stroke="#d4d0da"/>` +
      `<g stroke="#e3e0e8" stroke-width="2"><path d="M18 26h22M18 31h26M18 36h18"/></g><rect x="13" y="42" width="38" height="11" rx="2.5" fill="${color}"/><text x="32" y="50.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff" font-family="system-ui">${label}</text></svg>`;
  };
  DM.icon = id => ICON[id] || ICON.preview;
  const UI = {
    x: '<svg viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="#4a0002" stroke-width="1.4"/></svg>',
    min: '<svg viewBox="0 0 10 10"><path d="M2 5h6" stroke="#5a3a00" stroke-width="1.4"/></svg>',
    zoom: '<svg viewBox="0 0 10 10"><path d="M2.6 6.8V2.6h4.2zM7.4 3.2v4.2H3.2z" fill="#0a4a00"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.4a9.3 9.3 0 0 1 12.4 0M9 15.7a4.6 4.6 0 0 1 6 0"/><circle cx="12" cy="19" r="1.3" fill="currentColor" stroke="none"/></svg>',
    wifiOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".45"><path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.4a9.3 9.3 0 0 1 12.4 0M9 15.7a4.6 4.6 0 0 1 6 0M4 4l16 16"/></svg>',
    battery: '<svg viewBox="0 0 28 14" style="width:26px"><rect x="1" y="1.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity=".6"/><rect x="3" y="3.5" width="15" height="7" rx="1.5" fill="currentColor"/><rect x="24.5" y="5" width="2" height="4" rx="1" fill="currentColor" opacity=".6"/></svg>',
    cc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="5" rx="2.5"/><rect x="3" y="14" width="18" height="5" rx="2.5"/><circle cx="16.5" cy="7.5" r="1.4" fill="currentColor"/><circle cx="7.5" cy="16.5" r="1.4" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    bt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l10 10-5 4V3l5 4L7 17"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
    half: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    airdrop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7.5 16.5a6.5 6.5 0 1 1 9 0M10 13.5a3 3 0 1 1 4 0"/><path d="M12 13v8"/></svg>'
  };
  DM.ui = UI;
  DM.walls = ['dusk', 'sea', 'grape', 'mint'];

  /* ---------- the starting state of every Mac (apps add their own parts in DM.appStates) ---------- */
  DM.appStates = DM.appStates || [];
  function baseFiles() {
    const files = {};
    const add = (id, name, kind, parent, extra) => { files[id] = Object.assign({ id, name, kind, parent }, extra || {}); };
    add('root', 'Macintosh HD', 'folder', null);
    add('desktop', 'Desktop', 'folder', 'root');
    add('documents', 'Documents', 'folder', 'root');
    add('downloads', 'Downloads', 'folder', 'root');
    add('pictures', 'Pictures', 'folder', 'root');
    add('trash', 'Trash', 'folder', 'root');
    add('f_projects', 'Projects', 'folder', 'desktop', { x: 1330, y: 50 });
    add('f_q3', 'Q3 deck.key', 'file', 'desktop', { type: 'key', x: 1330, y: 160, size: '8.4 MB' });
    add('f_shot1', 'Screenshot 2026-12-09 at 9.41.22.png', 'file', 'desktop', { type: 'shot', hue: 205, x: 1330, y: 270, size: '1.2 MB', shows: 'Kaggle leaderboard, rank 312' });
    add('f_budget', 'Budget 2027.xlsx', 'file', 'desktop', { type: 'sheet', x: 1330, y: 380, size: '84 KB' });
    add('f_tokyo', 'Tokyo ideas.txt', 'file', 'desktop', { type: 'txt', x: 1230, y: 50, size: '2 KB', text: 'Shibuya at night\nTsukiji outer market breakfast\nteamLab\nDay trip to Hakone' });
    add('f_resume', 'Resume.pdf', 'file', 'documents', { type: 'pdf', size: '220 KB' });
    add('f_cover', 'Cover letter.docx', 'file', 'documents', { type: 'doc', size: '34 KB' });
    add('f_taxes', 'Taxes 2026', 'folder', 'documents');
    add('f_w2', 'W-2.pdf', 'file', 'f_taxes', { type: 'pdf', size: '96 KB' });
    add('f_receipts', 'Receipts.xlsx', 'file', 'f_taxes', { type: 'sheet', size: '41 KB' });
    add('f_notes2', 'Meeting notes.docx', 'file', 'documents', { type: 'doc', size: '28 KB' });
    add('f_site', 'website', 'folder', 'f_projects');
    add('f_logo', 'logo.png', 'file', 'f_projects', { type: 'img', hue: 310, size: '640 KB' });
    add('f_brief', 'Brief.pdf', 'file', 'f_projects', { type: 'pdf', size: '1.1 MB' });
    add('f_dmg', 'Dottie.dmg', 'file', 'downloads', { type: 'dmg', size: '48 MB' });
    add('f_zip', 'photos-export.zip', 'file', 'downloads', { type: 'zip', size: '312 MB' });
    add('f_inv', 'invoice-4471.pdf', 'file', 'downloads', { type: 'pdf', size: '88 KB' });
    add('f_song', 'demo track.mp3', 'file', 'downloads', { type: 'mp3', size: '6.3 MB' });
    add('f_vid', 'screen recording.mov', 'file', 'downloads', { type: 'mov', size: '220 MB' });
    ['Beach', 'Sunset', 'Dog', 'Birthday', 'Hike', 'Coffee'].forEach((name, index) => add('f_pic' + index, name + '.jpg', 'file', 'pictures', { type: 'img', hue: (index * 57 + 20) % 360, size: '3.4 MB' }));
    return files;
  }
  function makeState() {
    const state = { wall: 'dusk', bright: 100, volume: 60, dark: false, wifi: true, wifiName: 'Home', bt: true, dnd: false, airdrop: false, files: baseFiles(), smallIcons: false };
    DM.appStates.forEach(addPart => addPart(state));
    return state;
  }

  /* ---------- the Mac ---------- */
  class DottieMac {
    constructor(mount, options) {
      this.mount = mount;
      this.kind = (options && options.kind) || 'demos';
      this.wins = [];
      this.z = 20;
      this.listeners = {};
      this.build();
      this.S = makeState();
      this.renderAll();
      this.bind();
      this.fit();
      this.tickClock();
      this.clockTimer = setInterval(() => this.tickClock(), 15000);
    }

    /* events other parts listen to: 'act' (a click the visitor made), 'type', 'drop', 'winmove', 'open' */
    on(name, handler) { (this.listeners[name] = this.listeners[name] || []).push(handler); }
    emit(name, detail) { (this.listeners[name] || []).forEach(handler => { try { handler(detail); } catch (error) { console.warn('[dottie mac]', error); } }); }

    build() {
      this.mount.innerHTML = `
        <div class="dm-stage"><div class="dm-laptop"><div class="dm-viewport">
          <div class="dm-screen" tabindex="-1">
            <div class="dm-wall"></div>
            <div class="dm-desk" data-drop="desktop"></div>
            <div class="dm-wins"></div>
            <div class="dm-menubar"></div>
            <div class="dm-notch"><i class="dm-eye"></i><i class="dm-eye"></i><span class="dm-wave"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
            <div class="dm-card2"></div>
            <div class="dm-phrases"></div>
            <div class="dm-notifs"></div>
            <div class="dm-timer"></div>
            <div class="dm-rec"><i></i><span>Dottie is watching you</span></div>
            <div class="dm-dock"></div>
            <div class="dm-fx-layer"></div>
            <div class="dm-bright"></div>
          </div>
          <div class="dm-glare"></div>
        </div></div><div class="dm-deck"></div></div>`;
      const pick = selector => this.mount.querySelector(selector);
      this.stage = pick('.dm-stage');
      this.laptop = pick('.dm-laptop');
      this.viewport = pick('.dm-viewport');
      this.screen = pick('.dm-screen');
      this.wall = pick('.dm-wall');
      this.desk = pick('.dm-desk');
      this.winLayer = pick('.dm-wins');
      this.menubar = pick('.dm-menubar');
      this.notch = pick('.dm-notch');
      this.card = pick('.dm-card2');
      this.phrases = pick('.dm-phrases');
      this.notifs = pick('.dm-notifs');
      this.timerEl = pick('.dm-timer');
      this.recEl = pick('.dm-rec');
      this.dock = pick('.dm-dock');
      this.fxLayer = pick('.dm-fx-layer');
      this.brightEl = pick('.dm-bright');
      this.blinkTimer = setInterval(() => { this.notch.classList.add('blink'); setTimeout(() => this.notch.classList.remove('blink'), 140); }, 4200);
    }

    fit() {
      /* as wide as the page allows, but never taller than the window, so the whole Mac is usable at once */
      const tallest = Math.max(420, window.innerHeight - 96);
      const widest = Math.round(tallest * 1440 / 900) + 28;
      if (this.laptop.style.maxWidth !== widest + 'px') this.laptop.style.maxWidth = widest + 'px';
      const width = this.viewport.clientWidth || 1200;
      this.scale = width / 1440;
      this.screen.style.transform = `scale(${this.scale})`;
      this.viewport.style.height = Math.round(900 * this.scale) + 'px';
    }
    /* page coordinates → the screen's own 1440x900 coordinates */
    local(clientX, clientY) {
      const box = this.viewport.getBoundingClientRect();
      return { x: (clientX - box.left) / this.scale, y: (clientY - box.top) / this.scale };
    }
    rectOf(element) {
      const box = element.getBoundingClientRect();
      const topLeft = this.local(box.left, box.top);
      return { x: topLeft.x, y: topLeft.y, w: box.width / this.scale, h: box.height / this.scale, cx: topLeft.x + box.width / this.scale / 2, cy: topLeft.y + box.height / this.scale / 2 };
    }
    inView() {
      const box = this.viewport.getBoundingClientRect();
      const visible = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0));
      return box.height ? visible / Math.min(box.height, innerHeight) : 0;
    }

    /* ---------- drawing everything ---------- */
    renderAll() {
      this.wall.dataset.w = this.S.wall;
      this.screen.classList.toggle('dm-light', this.S.wall === 'mint');
      this.brightEl.style.opacity = String((100 - this.S.bright) / 100 * 0.85);
      this.renderMenubar();
      this.renderDesk();
      this.renderDock();
      this.wins.forEach(win => this.render(win.app));
    }
    frontApp() {
      const front = this.wins.filter(win => !win.min).sort((a, b) => b.z - a.z)[0];
      return front ? front.app : 'finder';
    }
    renderMenubar() {
      const appId = this.frontApp();
      const app = DM.apps[appId] || { name: 'Finder' };
      const menuNames = Object.keys(this.menusFor(appId)).filter(name => name !== 'app');
      this.menubar.innerHTML =
        `<button class="dm-mb-item" data-act="mb.menu" data-arg="dottie" aria-label="Dottie menu"><span class="dm-mb-logo"></span></button>` +
        `<button class="dm-mb-item dm-mb-app" data-act="mb.menu" data-arg="app">${DM.esc(app.name)}</button>` +
        menuNames.map(name => `<button class="dm-mb-item" data-act="mb.menu" data-arg="${name}">${name}</button>`).join('') +
        `<div class="dm-mb-right">` +
        `<button class="dm-mb-item" data-act="mb.menu" data-arg="battery">${UI.battery}</button>` +
        `<button class="dm-mb-item" data-act="mb.menu" data-arg="wifi">${this.S.wifi ? UI.wifi : UI.wifiOff}</button>` +
        `<button class="dm-mb-item" data-act="mac.spot">${UI.search}</button>` +
        `<button class="dm-mb-item" data-act="mb.menu" data-arg="cc">${UI.cc}</button>` +
        `<button class="dm-mb-item" data-act="mb.menu" data-arg="clock"><span class="dm-clock"></span></button></div>`;
      this.tickClock();
    }
    tickClock() {
      const clock = this.menubar.querySelector('.dm-clock');
      if (!clock) return;
      const now = new Date();
      clock.textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + '  ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    deskFiles() { return Object.values(this.S.files).filter(file => file.parent === 'desktop'); }
    renderDesk() {
      const files = this.deskFiles();
      const small = this.S.smallIcons;
      this.desk.innerHTML = files.map(file => this.iconHtml(file, small)).join('');
    }
    iconHtml(file, small) {
      const dropTarget = file.kind === 'folder' ? ` data-drop="${file.id}"` : '';
      const name = file.renaming ? `<input data-k="rename" value="${DM.esc(file.name)}">` : `<span>${DM.esc(file.name)}</span>`;
      return `<div class="dm-icon${small ? ' small' : ''}${file.sel ? ' sel' : ''}" style="left:${file.x}px;top:${file.y}px" data-file="${file.id}" data-drag="icon" data-act="desk.sel" data-arg="${file.id}" data-dact="file.open" data-ctx="file.ctx"${dropTarget}>` +
        `<div class="dm-ig">${DM.fileIcon(file)}</div>${name}</div>`;
    }
    dockApps() { return ['finder', 'mail', 'messages', 'notes', 'calendar', 'reminders', 'music', 'sheets', 'photos', 'meet', 'settings', 'dottie']; }
    renderDock() {
      const trashFull = Object.values(this.S.files).some(file => file.parent === 'trash');
      this.dock.innerHTML = this.dockApps().map(appId =>
        `<button class="dm-dk${this.wins.some(win => win.app === appId) || appId === 'finder' ? ' run' : ''}" data-act="dock.open" data-arg="${appId}" data-dock="${appId}">${DM.icon(appId)}<span class="dm-tip">${DM.esc((DM.apps[appId] || {}).name || appId)}</span></button>`).join('') +
        `<span class="dm-dk-sep"></span><button class="dm-dk" data-act="dock.open" data-arg="trash" data-dock="trash" data-drop="trash">${trashFull ? ICON.trashFull : ICON.trash}<span class="dm-tip">Trash</span></button>`;
    }

    /* ---------- windows ---------- */
    win(appId) { return this.wins.find(win => win.app === appId); }
    open(appId, options) {
      options = options || {};
      const app = DM.apps[appId];
      if (!app) return null;
      let win = this.win(appId);
      if (win) {
        if (options.arg !== undefined && app.reopen) app.reopen(this, win, options.arg);
        if (win.min) this.unminimize(win);
        this.focus(win);
        if (options.x != null) this.place(win, options);
        this.render(appId);
        return win;
      }
      const cascade = this.wins.length * 26;
      const size = { w: options.w || app.w || 900, h: options.h || app.h || 560 };
      win = { id: DM.uid('w'), app: appId, w: size.w, h: size.h, x: options.x != null ? options.x : Math.round((1440 - size.w) / 2 + cascade - 60), y: options.y != null ? options.y : Math.round(Math.max(44, (860 - size.h) / 2 - 10 + cascade)), z: 0, min: false };
      const element = document.createElement('div');
      element.className = 'dm-win opening';
      element.dataset.win = appId;
      element.innerHTML = `<div class="dm-tb${app.tall ? ' tall' : ''}" data-drag="win" data-dact="win.zoom"><div class="dm-lights">` +
        `<button class="c" data-act="win.close" aria-label="Close">${UI.x}</button><button class="m" data-act="win.min" aria-label="Minimize">${UI.min}</button><button class="z" data-act="win.zoom" aria-label="Zoom">${UI.zoom}</button>` +
        `</div><div class="dm-title"></div><div class="dm-tools"></div></div><div class="dm-body"></div><div class="dm-resize" data-drag="resize"></div>`;
      if (app.cls) element.classList.add(app.cls);
      win.el = element;
      win.titleEl = element.querySelector('.dm-title');
      win.toolsEl = element.querySelector('.dm-tools');
      win.body = element.querySelector('.dm-body');
      this.place(win, win);
      this.winLayer.appendChild(element);
      this.wins.push(win);
      if (app.init) app.init(this, win, options.arg);
      this.render(appId);
      this.focus(win);
      setTimeout(() => element.classList.remove('opening'), 260);
      this.renderDock();
      this.emit('open', { app: appId });
      return win;
    }
    place(win, box) {
      ['x', 'y', 'w', 'h'].forEach(key => { if (box[key] != null) win[key] = Math.round(box[key]); });
      Object.assign(win.el.style, { left: win.x + 'px', top: win.y + 'px', width: win.w + 'px', height: win.h + 'px' });
    }
    async placeAnimated(win, box) {
      win.el.classList.add('anim');
      this.place(win, box);
      await new Promise(resolve => setTimeout(resolve, 320));
      win.el.classList.remove('anim');
    }
    focus(win) {
      win.z = ++this.z;
      win.el.style.zIndex = win.z;
      this.wins.forEach(other => other.el.classList.toggle('inactive', other !== win));
      this.renderMenubar();
    }
    close(appIdOrWin) {
      const win = typeof appIdOrWin === 'string' ? this.win(appIdOrWin) : appIdOrWin;
      if (!win) return;
      const app = DM.apps[win.app];
      if (app.closing) app.closing(this, win);
      this.wins = this.wins.filter(other => other !== win);
      win.el.classList.add('closing');
      setTimeout(() => win.el.remove(), 200);
      const next = this.wins.filter(other => !other.min).sort((a, b) => b.z - a.z)[0];
      if (next) this.focus(next); else this.renderMenubar();
      this.renderDock();
    }
    minimize(win) {
      const dockIcon = this.dock.querySelector(`[data-dock="${win.app}"]`);
      const target = dockIcon ? this.rectOf(dockIcon) : { cx: 720, cy: 860 };
      const dx = target.cx - (win.x + win.w / 2), dy = target.cy - (win.y + win.h / 2);
      win.el.classList.add('minimizing');
      win.el.style.transform = `translate(${dx}px,${dy}px) scale(.08)`;
      win.min = true;
      setTimeout(() => { if (win.min) win.el.style.display = 'none'; }, 380);
      const next = this.wins.filter(other => !other.min).sort((a, b) => b.z - a.z)[0];
      if (next) this.focus(next); else this.renderMenubar();
    }
    unminimize(win) {
      win.min = false;
      win.el.style.display = '';
      requestAnimationFrame(() => { win.el.style.transform = ''; win.el.style.opacity = ''; setTimeout(() => win.el.classList.remove('minimizing'), 400); });
    }
    zoom(win) {
      if (win.zoomedFrom) { this.placeAnimated(win, win.zoomedFrom); win.zoomedFrom = null; }
      else { win.zoomedFrom = { x: win.x, y: win.y, w: win.w, h: win.h }; this.placeAnimated(win, { x: 8, y: 36, w: 1424, h: 772 }); }
    }
    /* lay windows out side by side: used by the demos so every app shows at once */
    async tile(appIds, area) {
      area = area || { x: 14, y: 40, w: 1412, h: 764 };
      const count = appIds.length;
      const columns = count <= 2 ? count : count <= 4 ? 2 : 3;
      const rows = Math.ceil(count / columns);
      const gap = 12;
      const cellWidth = (area.w - gap * (columns - 1)) / columns, cellHeight = (area.h - gap * (rows - 1)) / rows;
      const placed = appIds.map((appId, index) => {
        const win = this.open(appId);
        const column = index % columns, row = Math.floor(index / columns);
        return this.placeAnimated(win, { x: area.x + column * (cellWidth + gap), y: area.y + row * (cellHeight + gap), w: cellWidth, h: cellHeight });
      });
      await Promise.all(placed);
      appIds.forEach(appId => this.render(appId));
    }
    render(appId) {
      const win = this.win(appId);
      if (!win) return;
      const app = DM.apps[appId];
      const scrolls = [...win.el.querySelectorAll('[data-scroll]')].map(element => [element.dataset.scroll, element.scrollTop, element.scrollLeft]);
      const active = document.activeElement;
      const activeKey = active && win.el.contains(active) && active.dataset ? active.dataset.k : null;
      let selection = null;
      if (activeKey && 'selectionStart' in active) { try { selection = [active.selectionStart, active.selectionEnd]; } catch (error) { selection = null; } }
      win.titleEl.textContent = app.title ? app.title(this, win) : app.name;
      win.toolsEl.innerHTML = app.tools ? app.tools(this, win) : '';
      win.body.innerHTML = app.render(this, win);
      scrolls.forEach(([key, top, left]) => { const element = win.el.querySelector(`[data-scroll="${key}"]`); if (element) { element.scrollTop = top; element.scrollLeft = left; } });
      if (activeKey) {
        const again = win.el.querySelector(`[data-k="${cssValue(activeKey)}"]`);
        if (again) { again.focus({ preventScroll: true }); if (selection && 'setSelectionRange' in again) { try { again.setSelectionRange(selection[0], selection[1]); } catch (error) { /* not a text box */ } } }
      }
      if (app.after) app.after(this, win);
    }
    /* re-render only part of a window (keeps the text box being typed in) */
    patch(appId, selector, html) {
      const win = this.win(appId);
      const element = win && win.el.querySelector(selector);
      if (element) element.innerHTML = html;
    }

    /* ---------- files ---------- */
    children(folderId) {
      return Object.values(this.S.files).filter(file => file.parent === folderId).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.kind === 'folder' ? -1 : 1));
    }
    pathOf(folderId) {
      const parts = [];
      let file = this.S.files[folderId];
      while (file) { parts.unshift(file); file = this.S.files[file.parent]; }
      return parts;
    }
    freeDeskSpot() {
      const taken = this.deskFiles();
      for (let column = 0; column < 14; column++) for (let row = 0; row < 7; row++) {
        const x = 1330 - column * 100, y = 50 + row * 110;
        if (!taken.some(file => Math.abs(file.x - x) < 50 && Math.abs(file.y - y) < 55)) return { x, y };
      }
      return { x: 700, y: 400 };
    }
    moveFile(fileId, folderId, position) {
      const file = this.S.files[fileId];
      if (!file || fileId === folderId) return false;
      for (let parent = this.S.files[folderId]; parent; parent = this.S.files[parent.parent]) if (parent.id === fileId) return false; /* no folder into itself */
      if (folderId === 'desktop') {
        const spot = position || (file.parent === 'desktop' ? { x: file.x, y: file.y } : this.freeDeskSpot());
        file.x = Math.round(DM.clamp(spot.x, 0, 1350)); file.y = Math.round(DM.clamp(spot.y, 4, 740));
      }
      if (folderId === 'trash' && file.parent !== 'trash') file.from = file.parent;
      file.parent = folderId;
      file.sel = false;
      this.afterFiles();
      return true;
    }
    newFolder(parentId, name, position) {
      const siblings = this.children(parentId).map(file => file.name);
      let folderName = name || 'untitled folder', count = 2;
      while (siblings.includes(folderName)) folderName = (name || 'untitled folder') + ' ' + count++;
      const id = DM.uid('f');
      const spot = parentId === 'desktop' ? (position || this.freeDeskSpot()) : {};
      this.S.files[id] = { id, name: folderName, kind: 'folder', parent: parentId, x: spot.x, y: spot.y };
      this.afterFiles();
      return id;
    }
    duplicate(fileId) {
      const file = this.S.files[fileId];
      if (!file) return null;
      const id = DM.uid('f');
      const dot = file.name.lastIndexOf('.');
      const name = file.kind === 'file' && dot > 0 ? file.name.slice(0, dot) + ' copy' + file.name.slice(dot) : file.name + ' copy';
      const spot = file.parent === 'desktop' ? this.freeDeskSpot() : {};
      this.S.files[id] = Object.assign({}, file, { id, name, sel: false, x: spot.x, y: spot.y });
      this.afterFiles();
      return id;
    }
    emptyTrash() {
      const remove = id => { this.children(id).forEach(child => remove(child.id)); delete this.S.files[id]; };
      this.children('trash').forEach(file => remove(file.id));
      this.afterFiles();
    }
    afterFiles() {
      this.renderDesk();
      this.renderDock();
      ['finder', 'photos'].forEach(appId => this.render(appId));
    }
    openFile(fileId) {
      const file = this.S.files[fileId];
      if (!file) return;
      if (file.kind === 'folder') { this.open('finder', { arg: file.id }); return; }
      if (file.type === 'sheet') { this.open('sheets'); return; }
      if (file.type === 'mp3') { this.open('music'); return; }
      if (file.type === 'dmg') { this.dottieSays && this.dottieSays('dmg'); this.notify('dottie', 'This is a pretend Mac', 'The real Dottie is in private beta. Join from the page below.'); return; }
      this.open('preview', { arg: file.id });
    }

    /* ---------- menus ---------- */
    menusFor(appId) {
      const app = DM.apps[appId] || DM.apps.finder;
      const name = app.name;
      const own = app.menus ? app.menus(this) : {};
      const windowItems = [['Minimize', 'mac.minFront', '', '⌘M'], ['Zoom', 'mac.zoomFront'], ['Bring All to Front', 'mac.allFront'], '-'].concat(this.wins.map(win => [DM.apps[win.app].name, 'mac.focus', win.app]));
      return Object.assign({
        app: [[`About ${name}`, 'mac.about', appId], '-', ['Settings…', 'dock.open', 'settings', '⌘,'], '-', [`Hide ${name}`, 'mac.hide', appId, '⌘H'], [`Quit ${name}`, 'mac.quit', appId, '⌘Q']],
        File: own.File || [['New Window', 'dock.open', appId], ['Close Window', 'mac.closeFront', '', '⌘W']],
        Edit: [['Undo', 'mac.undo', '', '⌘Z'], '-', ['Cut', 'mac.edit', 'cut', '⌘X'], ['Copy', 'mac.edit', 'copy', '⌘C'], ['Paste', 'mac.edit', 'paste', '⌘V'], ['Select All', 'mac.edit', 'selectAll', '⌘A']],
        View: own.View || [['Enter Full Screen', 'mac.zoomFront']],
        Window: windowItems,
        Help: [['Ask Dottie for help', 'mac.help'], ['Get the real Dottie', 'mac.getDottie']]
      }, own.extra || {});
    }
    showMenu(name, anchor) {
      this.closeMenus();
      const box = anchor ? this.rectOf(anchor) : { x: 10, y: 4, h: 22 };
      let html = '';
      let wide = false;
      if (name === 'dottie') {
        html = this.menuItems([['About This Mac', 'mac.aboutMac'], '-', ['System Settings…', 'dock.open', 'settings'], ['Recent Items', 'mac.recent'], '-', ['Sleep', 'mac.sleep'], ['Restart…', 'mac.restart'], ['Lock Screen', 'mac.sleep', '', '⌃⌘Q']]);
      } else if (name === 'cc') {
        wide = true;
        html = this.controlCenter();
      } else if (name === 'wifi') {
        html = `<div class="dm-mi" style="justify-content:space-between"><b>Wi-Fi</b><button class="dm-switch${this.S.wifi ? ' on' : ''}" data-act="mac.toggle" data-arg="wifi" style="width:38px;padding:0"></button></div><hr>` +
          (this.S.wifi ? this.menuItems(['Home', 'Coffee Shop', 'Library Guest', 'Phone Hotspot'].map(network => [(network === this.S.wifiName ? '✓ ' : '\u2003') + network, 'mac.wifi', network])) : '<div class="dm-mi" style="opacity:.6">Wi-Fi is off</div>') +
          '<hr>' + this.menuItems([['Wi-Fi Settings…', 'dock.open', 'settings']]);
      } else if (name === 'battery') {
        html = '<div class="dm-mi"><b>Battery</b><span style="margin-left:auto;opacity:.6">78%</span></div><div class="dm-mi" style="opacity:.6">Power source: Battery</div><hr>' + this.menuItems([['Battery Settings…', 'dock.open', 'settings']]);
      } else if (name === 'clock') {
        const now = new Date();
        html = `<div class="dm-mi"><b>${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</b></div><hr>` + this.menuItems([['Open Calendar', 'dock.open', 'calendar'], ['Open Reminders', 'dock.open', 'reminders']]);
      } else {
        const menus = this.menusFor(this.frontApp());
        html = this.menuItems(menus[name] || []);
      }
      const menu = document.createElement('div');
      menu.className = 'dm-menu' + (wide ? ' dm-cc' : '');
      menu.innerHTML = html;
      this.screen.appendChild(menu);
      const left = DM.clamp(box.x, 6, 1440 - (wide ? 306 : 236));
      menu.style.left = left + 'px';
      menu.style.top = (box.y + box.h + 3) + 'px';
      if (left + menu.offsetWidth > 1434) menu.style.left = (1434 - menu.offsetWidth) + 'px';
      this.openMenu = { name, el: menu, anchor };
      if (anchor) anchor.classList.add('on');
    }
    menuItems(items) {
      return items.map(item => item === '-' ? '<hr>' : `<button data-act="${item[1]}"${item[2] != null && item[2] !== '' ? ` data-arg="${DM.esc(item[2])}"` : ''}${item[4] ? ' disabled' : ''}>${DM.esc(item[0])}${item[3] ? `<kbd>${item[3]}</kbd>` : ''}</button>`).join('');
    }
    controlCenter() {
      const S = this.S;
      const tile = (key, icon, label, small) => `<button class="dm-tile${S[key] ? ' on' : ''}" data-act="mac.toggle" data-arg="${key}"><span class="dm-dot">${icon}</span><span><b>${label}</b><small>${small}</small></span></button>`;
      const music = this.S.music || {};
      const track = music.tracks ? music.tracks[music.playing] : null;
      return tile('wifi', UI.wifi.replace('<svg', '<svg width="15"'), 'Wi-Fi', S.wifi ? S.wifiName : 'Off') +
        tile('bt', UI.bt.replace('<svg', '<svg width="15"'), 'Bluetooth', S.bt ? 'On' : 'Off') +
        tile('airdrop', UI.airdrop.replace('<svg', '<svg width="15"'), 'AirDrop', S.airdrop ? 'Everyone' : 'Contacts Only') +
        tile('dnd', UI.moon.replace('<svg', '<svg width="13"'), 'Focus', S.dnd ? 'Do Not Disturb' : 'Off') +
        `<div class="dm-tile dm-wide"><b style="font-size:12.5px">Display</b><div style="display:flex;align-items:center;gap:8px;margin-top:6px">${UI.sun.replace('<svg', '<svg width="15"')}<input type="range" min="20" max="100" value="${S.bright}" data-k="cc.bright"></div></div>` +
        `<div class="dm-tile dm-wide"><b style="font-size:12.5px">Sound</b><div style="display:flex;align-items:center;gap:8px;margin-top:6px">${UI.sound.replace('<svg', '<svg width="15"')}<input type="range" min="0" max="100" value="${S.volume}" data-k="cc.volume"></div></div>` +
        tile('dark', UI.half.replace('<svg', '<svg width="15"'), 'Dark Mode', S.dark ? 'On' : 'Off') +
        `<button class="dm-tile" data-act="music.toggle"><span class="dm-dot">${music.on ? UI.pause.replace('<svg', '<svg width="13"') : UI.play.replace('<svg', '<svg width="13"')}</span><span><b>${track ? DM.esc(track.title) : 'Music'}</b><small>${music.on ? 'Playing' : 'Not playing'}</small></span></button>`;
    }
    closeMenus() {
      if (this.openMenu) {
        this.openMenu.el.remove();
        if (this.openMenu.anchor) this.openMenu.anchor.classList.remove('on');
        this.openMenu = null;
      }
      const context = this.screen.querySelector('.dm-menu');
      if (context) context.remove();
    }
    contextMenu(items, x, y) {
      this.closeMenus();
      const menu = document.createElement('div');
      menu.className = 'dm-menu';
      menu.innerHTML = this.menuItems(items);
      this.screen.appendChild(menu);
      menu.style.left = DM.clamp(x, 4, 1440 - menu.offsetWidth - 4) + 'px';
      menu.style.top = DM.clamp(y, 30, 900 - menu.offsetHeight - 4) + 'px';
      this.openMenu = { name: 'context', el: menu };
    }

    /* ---------- spotlight ---------- */
    spotlight(show) {
      if (this.spot && show !== true) { this.spot.remove(); this.spot = null; return; }
      if (this.spot) return;
      this.closeMenus();
      const panel = document.createElement('div');
      panel.className = 'dm-spot';
      panel.innerHTML = '<input data-k="spot.q" placeholder="Spotlight Search" autocomplete="off" spellcheck="false"><div class="dm-res"></div>';
      this.screen.appendChild(panel);
      this.spot = panel;
      this.spotResults('');
      setTimeout(() => { const input = panel.querySelector('input'); if (input && this.isFocused) input.focus({ preventScroll: true }); }, 20);
    }
    spotResults(query) {
      if (!this.spot) return;
      const words = query.trim().toLowerCase();
      const results = [];
      this.dockApps().forEach(appId => { const app = DM.apps[appId]; if (app && (!words || app.name.toLowerCase().includes(words))) results.push({ icon: DM.icon(appId), label: app.name, kind: 'Application', act: 'dock.open', arg: appId }); });
      if (words) {
        Object.values(this.S.files).filter(file => file.parent !== 'trash' && file.parent && file.name.toLowerCase().includes(words)).slice(0, 8)
          .forEach(file => results.push({ icon: DM.fileIcon(file), label: file.name, kind: file.kind === 'folder' ? 'Folder' : 'Document', act: 'file.open', arg: file.id }));
        ((this.S.notes || {}).list || []).filter(note => (note.title + ' ' + note.body).toLowerCase().includes(words)).slice(0, 4)
          .forEach(note => results.push({ icon: DM.icon('notes'), label: note.title || 'New Note', kind: 'Note', act: 'notes.openNote', arg: note.id }));
      }
      this.spotList = results.slice(0, 12);
      this.spot.querySelector('.dm-res').innerHTML = this.spotList.length
        ? this.spotList.map((result, index) => `<button class="${index === 0 ? 'on' : ''}" data-act="${result.act}" data-arg="${DM.esc(result.arg)}"><span class="dm-ig">${result.icon}</span>${DM.esc(result.label)}<span style="margin-left:auto;opacity:.5;font-size:12px">${result.kind}</span></button>`).join('')
        : '<div style="padding:10px 14px;opacity:.6">No results</div>';
    }

    /* ---------- notifications, effects ---------- */
    notify(appId, title, text, onClickAct) {
      if (this.S.dnd) return;
      const note = document.createElement('div');
      note.className = 'dm-notif';
      note.dataset.act = onClickAct || 'dock.open';
      note.dataset.arg = appId;
      note.innerHTML = `<span class="dm-ig">${DM.icon(appId)}</span><div><b>${DM.esc(title)}</b>${DM.esc(text)}</div>`;
      this.notifs.prepend(note);
      while (this.notifs.children.length > 3) this.notifs.lastChild.remove();
      setTimeout(() => { note.style.transition = 'opacity .3s,transform .3s'; note.style.opacity = '0'; note.style.transform = 'translateX(40px)'; setTimeout(() => note.remove(), 320); }, 4800);
    }
    ring(x, y, color) {
      const ring = document.createElement('div');
      ring.className = 'dm-ring';
      ring.style.left = x + 'px'; ring.style.top = y + 'px';
      if (color) ring.style.borderColor = color;
      this.fxLayer.appendChild(ring);
      setTimeout(() => ring.remove(), 520);
    }
    flash() {
      const white = document.createElement('div');
      white.style.cssText = 'position:absolute;inset:0;background:#fff;z-index:395;opacity:.9;transition:opacity .45s;pointer-events:none';
      this.screen.appendChild(white);
      requestAnimationFrame(() => requestAnimationFrame(() => { white.style.opacity = '0'; }));
      setTimeout(() => white.remove(), 500);
    }
    sleep() {
      const black = document.createElement('div');
      black.className = 'dm-sleep';
      black.style.cssText = 'position:absolute;inset:0;background:#000;z-index:398;opacity:0;transition:opacity .6s;display:grid;place-items:center;color:#555;font-size:14px';
      black.innerHTML = '<span>Click to wake</span>';
      this.screen.appendChild(black);
      requestAnimationFrame(() => { black.style.opacity = '1'; });
      black.addEventListener('pointerdown', event => { event.stopPropagation(); black.style.opacity = '0'; setTimeout(() => black.remove(), 600); });
    }
    /* everything back to how it started (Restart…, and before each demo) */
    reset(quick) {
      this.closeMenus();
      if (this.spot) this.spotlight(false);
      this.wins.forEach(win => win.el.remove());
      this.wins = [];
      this.S = makeState();
      this.renderAll();
      this.notifs.innerHTML = '';
      this.emit('reset', {});
      if (!quick) {
        const boot = document.createElement('div');
        boot.style.cssText = 'position:absolute;inset:0;background:#000;z-index:399;display:grid;place-items:center;transition:opacity .5s';
        boot.innerHTML = `<div style="width:64px;height:64px">${DM.icon('dottie')}</div>`;
        this.screen.appendChild(boot);
        setTimeout(() => { boot.style.opacity = '0'; setTimeout(() => boot.remove(), 520); }, 1100);
      }
    }
    /* a full copy of where things are, so a recorded job can start from the same place */
    snapshot() {
      return { S: JSON.parse(JSON.stringify(this.S)), wins: this.wins.filter(win => !win.min).sort((a, b) => a.z - b.z).map(win => ({ app: win.app, x: win.x, y: win.y, w: win.w, h: win.h, view: win.view || null })) };
    }
    restore(snap) {
      this.closeMenus();
      if (this.spot) this.spotlight(false);
      this.wins.forEach(win => win.el.remove());
      this.wins = [];
      this.S = JSON.parse(JSON.stringify(snap.S));
      if (this.S.music) this.S.music.on = false;
      this.renderAll();
      snap.wins.forEach(saved => { const win = this.open(saved.app, saved); if (win && saved.view) { win.view = saved.view; this.render(saved.app); } });
      this.wins.forEach(win => win.el.classList.remove('opening'));
    }

    /* ---------- input ---------- */
    bind() {
      const screen = this.screen;
      if ('ResizeObserver' in window) new ResizeObserver(() => this.fit()).observe(this.viewport);
      window.addEventListener('resize', () => this.fit());

      screen.addEventListener('pointerdown', event => this.pointerDown(event));
      screen.addEventListener('click', event => this.clicked(event, 'act'));
      // A click re-draws what it selects, and the browser fires no dblclick when the first click's
      // element is gone, so a real double click is the second click (detail 2). Dottie's own
      // double clicks are dispatched as dblclick events.
      screen.addEventListener('click', event => { if (event.detail === 2) this.clicked(event, 'dact'); });
      screen.addEventListener('dblclick', event => { if (!event.isTrusted) this.clicked(event, 'dact'); });
      screen.addEventListener('contextmenu', event => { event.preventDefault(); this.clicked(event, 'ctx'); });
      screen.addEventListener('input', event => this.typed(event));
      screen.addEventListener('change', event => this.typed(event));
      screen.addEventListener('keydown', event => this.keyed(event));
      document.addEventListener('pointerdown', event => { this.isFocused = screen.contains(event.target); if (!this.isFocused) this.closeMenus(); }, true);
      document.addEventListener('keydown', event => {
        if (!this.isFocused || event.target.closest && event.target.closest('input,textarea,[contenteditable]')) return;
        if (event.key === 'Escape') { this.closeMenus(); if (this.spot) this.spotlight(false); }
        if ((event.key === 'Backspace' || event.key === 'Delete') && !event.ctrlKey && !event.altKey) {
          const selected = this.deskFiles().filter(file => file.sel);
          if (selected.length) { event.preventDefault(); selected.forEach(file => this.moveFile(file.id, 'trash')); this.emit('act', { act: 'mac.trashSelected', arg: '', scope: null, x: 700, y: 400 }); }
        }
        if (event.key === 'Enter') {
          const selected = this.deskFiles().find(file => file.sel);
          if (selected) { event.preventDefault(); this.startRename(selected.id); }
        }
      });
      this.dock.addEventListener('pointermove', event => this.magnify(event));
      this.dock.addEventListener('pointerleave', () => this.dock.querySelectorAll('.dm-dk').forEach(icon => { icon.style.width = icon.style.height = ''; }));
    }
    magnify(event) {
      const pointer = this.local(event.clientX, event.clientY);
      this.dock.querySelectorAll('.dm-dk').forEach(icon => {
        const box = this.rectOf(icon);
        const distance = Math.abs(pointer.x - box.cx);
        const size = 56 + 26 * Math.max(0, 1 - distance / 150);
        icon.style.width = icon.style.height = size + 'px';
      });
    }
    scopeOf(element) {
      const win = element.closest('.dm-win');
      return win ? win.dataset.win : null;
    }
    clicked(event, kind) {
      const attribute = 'data-' + kind;
      let target = event.target.closest(`[${attribute}]`);
      // a click re-draws what it selects, so by the second click of a double click the first one's
      // element is gone and the browser fires dblclick on their common parent: look again at the spot
      if (kind === 'dact' && (!target || !this.screen.contains(target))) {
        const under = document.elementFromPoint(event.clientX, event.clientY);
        if (under && this.screen.contains(under)) target = under.closest(`[${attribute}]`);
      }
      if (kind === 'act' && this.openMenu && !(event.target.closest('.dm-menu') && target) && !(target && target.dataset.act === 'mb.menu')) {
        if (!event.target.closest('.dm-menu')) this.closeMenus();
      }
      if (!target || !this.screen.contains(target)) {
        if (kind === 'act' && !event.target.closest('.dm-win,.dm-dock,.dm-menubar,.dm-menu,.dm-spot,.dm-card2,.dm-phrases')) {
          this.deskFiles().forEach(file => { if (file.sel) file.sel = false; });
          if (event.target.closest('.dm-desk') || event.target === this.wall) this.renderDesk();
          if (this.spot && !event.target.closest('.dm-spot')) this.spotlight(false);
        }
        if (kind === 'ctx' && event.target.closest('.dm-desk') && !event.target.closest('.dm-icon')) {
          const point = this.local(event.clientX, event.clientY);
          this.deskPoint = point;
          this.contextMenu([['New Folder', 'desk.newFolder'], '-', ['Get Info', 'mac.info'], ['Change Wallpaper…', 'desk.wallpaper'], '-', ['Clean Up', 'desk.cleanUp'], ['Sort By Kind', 'desk.sortKind'], ['Use Small Icons', 'desk.small']], point.x, point.y);
          if (event.isTrusted) this.emit('act', { act: 'desk.ctx', arg: '', scope: null, kind: 'ctx', x: point.x, y: point.y });
        }
        return;
      }
      if (target.disabled) return;
      const act = target.getAttribute(attribute);
      const arg = target.dataset.arg;
      const scope = this.scopeOf(target);
      if (event.isTrusted) {
        const point = this.local(event.clientX, event.clientY);
        const label = (target.getAttribute('title') || target.getAttribute('aria-label') || (target.dataset.dock ? (DM.apps[target.dataset.dock] || { name: 'Trash' }).name : '') || (target.innerText || '').trim().split('\n')[0]).slice(0, 40);
        this.emit('act', { act, arg, scope, kind, x: point.x, y: point.y, label });
      }
      if (kind === 'ctx') { const point = this.local(event.clientX, event.clientY); this.ctxPoint = point; }
      this.run(act, arg, target, event);
    }
    run(act, arg, element, event) {
      const dot = act.indexOf('.');
      const area = act.slice(0, dot), name = act.slice(dot + 1);
      if (element && element.closest('.dm-menu') && act !== 'mac.toggle') this.closeMenus();
      if (area === 'mac' || area === 'win' || area === 'desk' || area === 'dock' || area === 'mb' || area === 'file') return this.core(area, name, arg, element, event);
      const app = DM.apps[area];
      if (app && app.act && app.act[name]) {
        const win = this.win(area);
        if (win && !win.min && element && element.closest('.dm-win')) this.focus(win);
        return app.act[name](this, arg, element, event);
      }
    }
    core(area, name, arg, element, event) {
      const winElement = element && element.closest('.dm-win');
      const win = winElement ? this.wins.find(other => other.el === winElement) : null;
      const front = () => this.wins.filter(other => !other.min).sort((a, b) => b.z - a.z)[0];
      const S = this.S;
      const actions = {
        'mb.menu': () => { if (this.openMenu && this.openMenu.name === arg) this.closeMenus(); else this.showMenu(arg, element); },
        'dock.open': () => {
          const icon = this.dock.querySelector(`[data-dock="${arg}"]`);
          if (arg === 'trash') { this.open('finder', { arg: 'trash' }); return; }
          if (!this.win(arg) && icon && arg !== 'finder') { icon.classList.add('bounce'); setTimeout(() => icon.classList.remove('bounce'), 1100); }
          const existing = this.win(arg);
          if (existing && !existing.min && existing.z === this.z && element && element.closest('.dm-dock') && arg !== 'finder') { this.focus(existing); return; }
          this.open(arg);
        },
        'win.close': () => win && this.close(win),
        'win.min': () => win && this.minimize(win),
        'win.zoom': () => win && this.zoom(win),
        'mac.focus': () => { const target = this.win(arg); if (target) { if (target.min) this.unminimize(target); this.focus(target); } },
        'mac.closeFront': () => { const target = front(); if (target) this.close(target); },
        'mac.minFront': () => { const target = front(); if (target) this.minimize(target); },
        'mac.zoomFront': () => { const target = front(); if (target) this.zoom(target); },
        'mac.allFront': () => this.wins.forEach(other => { if (other.min) this.unminimize(other); }),
        'mac.hide': () => { const target = this.win(arg); if (target) this.minimize(target); },
        'mac.quit': () => { const target = this.win(arg); if (target) this.close(target); },
        'mac.about': () => this.notify(arg, `About ${DM.apps[arg] ? DM.apps[arg].name : 'Finder'}`, 'Version 1.0 · made for this pretend Mac by Dottie.'),
        'mac.aboutMac': () => this.open('dottie', { arg: 'about' }),
        'mac.recent': () => this.notify('finder', 'Recent Items', 'Q3 deck.key · Budget 2027.xlsx · Tokyo ideas.txt'),
        'mac.sleep': () => this.sleep(),
        'mac.restart': () => this.reset(),
        'mac.spot': () => this.spotlight(),
        'mac.help': () => this.dottieHelp && this.dottieHelp(),
        'mac.getDottie': () => { window.location.href = 'apply'; },
        'mac.undo': () => this.notify('finder', 'Nothing to undo', 'Even Dottie can’t undo what never happened.'),
        'mac.info': () => this.notify('finder', 'Macintosh HD', '512 GB · 301 GB available · a pretend disk'),
        'mac.edit': () => { try { document.execCommand(arg); } catch (error) { /* old browsers */ } },
        'mac.wifi': () => { S.wifiName = arg; this.notify('settings', 'Wi-Fi', `Connected to ${arg}`); this.renderMenubar(); },
        'mac.toggle': () => {
          S[arg] = !S[arg];
          if (arg === 'dark') this.wins.forEach(other => this.render(other.app));
          this.screen.classList.toggle('dm-darkmode', !!S.dark);
          this.renderMenubar();
          if (this.openMenu && (this.openMenu.name === 'cc' || this.openMenu.name === 'wifi')) {
            const menuName = this.openMenu.name;
            const anchor = this.menubar.querySelector(`[data-arg="${menuName}"]`);
            this.showMenu(menuName, anchor);
          }
          this.render('settings');
        },
        'desk.sel': () => {
          if (!(event && (event.shiftKey || event.metaKey))) this.deskFiles().forEach(file => { file.sel = false; });
          if (S.files[arg]) S.files[arg].sel = true;
          this.renderDesk();
        },
        'file.open': () => this.openFile(arg),
        'file.ctx': () => {
          const point = this.ctxPoint || { x: 700, y: 400 };
          const file = S.files[arg];
          if (!file) return;
          if (file.parent === 'desktop') { this.deskFiles().forEach(other => { other.sel = other.id === arg; }); this.renderDesk(); }
          const items = file.parent === 'trash' ? [['Put Back', 'file.putBack', arg], ['Delete Immediately…', 'file.delete', arg]]
            : [['Open', 'file.open', arg], '-', ['Rename', 'file.rename', arg], ['Duplicate', 'file.dup', arg], ['Move to Trash', 'file.trash', arg], '-', ['Ask Dottie about this', 'file.askDottie', arg]];
          this.contextMenu(items, point.x, point.y);
        },
        'file.rename': () => this.startRename(arg),
        'file.dup': () => this.duplicate(arg),
        'file.trash': () => this.moveFile(arg, 'trash'),
        'file.putBack': () => { const file = S.files[arg]; if (file) this.moveFile(arg, file.from || 'desktop'); },
        'file.delete': () => { delete S.files[arg]; this.afterFiles(); },
        'file.askDottie': () => { const file = S.files[arg]; if (file && this.dottieSays) this.dottieSays('file', file); },
        'desk.newFolder': () => { const point = this.deskPoint || this.freeDeskSpot(); const id = this.newFolder('desktop', null, { x: point.x - 40, y: point.y - 30 }); this.startRename(id); },
        'desk.wallpaper': () => { S.wall = DM.walls[(DM.walls.indexOf(S.wall) + 1) % DM.walls.length]; this.renderAll(); },
        'desk.cleanUp': () => { this.deskFiles().forEach((file, index) => { file.x = 1330 - Math.floor(index / 7) * 100; file.y = 50 + (index % 7) * 110; }); this.renderDesk(); },
        'desk.sortKind': () => { this.deskFiles().sort((a, b) => (a.kind + a.type).localeCompare(b.kind + b.type)).forEach((file, index) => { file.x = 1330 - Math.floor(index / 7) * 100; file.y = 50 + (index % 7) * 110; }); this.renderDesk(); },
        'desk.small': () => { S.smallIcons = !S.smallIcons; this.renderDesk(); }
      };
      const action = actions[area + '.' + name];
      if (action) return action();
    }
    startRename(fileId) {
      const file = this.S.files[fileId];
      if (!file) return;
      Object.values(this.S.files).forEach(other => { other.renaming = false; });
      file.renaming = true;
      this.renameId = fileId;
      if (file.parent === 'desktop') this.renderDesk(); else this.render('finder');
      const input = this.screen.querySelector('[data-k="rename"]');
      if (input) {
        input.focus({ preventScroll: true });
        const dot = file.kind === 'file' ? file.name.lastIndexOf('.') : -1;
        input.setSelectionRange(0, dot > 0 ? dot : file.name.length);
        input.addEventListener('blur', () => this.finishRename(input.value), { once: true });
      }
    }
    finishRename(value) {
      const file = this.S.files[this.renameId];
      this.renameId = null;
      if (!file || !file.renaming) return;
      file.renaming = false;
      if (value && value.trim()) file.name = value.trim();
      this.afterFiles();
    }
    typed(event) {
      const element = event.target;
      const key = element.dataset && element.dataset.k;
      if (!key) return;
      const value = element.isContentEditable ? element.innerText : element.value;
      if (event.isTrusted && event.type === 'input') this.emit('type', { k: key, scope: this.scopeOf(element), v: value });
      if (event.type === 'change' && element.type !== 'range' && element.tagName !== 'SELECT') return;
      if (key === 'spot.q') return this.spotResults(value);
      if (key === 'cc.bright') { this.S.bright = +value; this.brightEl.style.opacity = String((100 - this.S.bright) / 100 * 0.85); this.render('settings'); return; }
      if (key === 'cc.volume') { this.S.volume = +value; this.render('settings'); return; }
      if (key === 'rename') return;
      const area = key.slice(0, key.indexOf('.'));
      const app = DM.apps[area];
      if (app && app.input) app.input(this, key, value, element, event);
    }
    keyed(event) {
      const element = event.target;
      const key = element.dataset && element.dataset.k;
      if (!key) return;
      if (event.key === 'Enter' && event.isTrusted) this.emit('key', { k: key, scope: this.scopeOf(element), key: 'Enter', v: element.isContentEditable ? element.innerText : element.value });
      if (key === 'rename') {
        if (event.key === 'Enter') { event.preventDefault(); this.finishRename(element.value); element.blur(); }
        if (event.key === 'Escape') { const file = this.S.files[this.renameId]; if (file) element.value = file.name; element.blur(); }
        return;
      }
      if (key === 'spot.q') {
        if (event.key === 'Enter' && this.spotList && this.spotList[0]) { const first = this.spotList[0]; this.spotlight(false); this.run(first.act, first.arg); }
        if (event.key === 'Escape') this.spotlight(false);
        return;
      }
      const area = key.slice(0, key.indexOf('.'));
      const app = DM.apps[area];
      if (app && app.key) app.key(this, key, event, element);
    }

    /* ---------- dragging: windows, resize, desktop icons, Finder items ---------- */
    pointerDown(event) {
      if (event.button !== 0) return;
      const dragElement = event.target.closest('[data-drag]');
      if (!dragElement || event.target.closest('button:not(.dm-file):not(.dm-icon),input,textarea,select,[contenteditable]') && dragElement.dataset.drag !== 'icon' && dragElement.dataset.drag !== 'file') {
        if (!dragElement && event.target.closest('.dm-desk') && !event.target.closest('.dm-icon')) this.rubberBand(event);
        const winElement = event.target.closest('.dm-win');
        if (winElement) { const win = this.wins.find(other => other.el === winElement); if (win && win.z !== this.z) this.focus(win); }
        return;
      }
      if (event.target.closest('input')) return;
      const kind = dragElement.dataset.drag;
      const start = this.local(event.clientX, event.clientY);
      const winElement = dragElement.closest('.dm-win');
      const win = winElement ? this.wins.find(other => other.el === winElement) : null;
      if (win && win.z !== this.z) this.focus(win);
      let moved = false;
      let ghost = null;
      const fileId = dragElement.dataset.file;
      const origin = win ? { x: win.x, y: win.y, w: win.w, h: win.h } : null;
      const file = fileId ? this.S.files[fileId] : null;
      const fileOrigin = file ? { x: file.x, y: file.y } : null;
      const move = moveEvent => {
        const point = this.local(moveEvent.clientX, moveEvent.clientY);
        const dx = point.x - start.x, dy = point.y - start.y;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        if (kind === 'win' && win) this.place(win, { x: origin.x + dx, y: DM.clamp(origin.y + dy, 28, 860) });
        else if (kind === 'resize' && win) this.place(win, { w: Math.max(360, origin.w + dx), h: Math.max(240, origin.h + dy) });
        else if (file) {
          if (!ghost) {
            ghost = dragElement.cloneNode(true);
            ghost.classList.add('sel');
            ghost.style.cssText += ';position:absolute;z-index:375;pointer-events:none;opacity:.85;margin:0';
            this.screen.appendChild(ghost);
            if (kind === 'icon') dragElement.style.opacity = '.35';
            this.ghostOffset = { x: start.x - this.rectOf(dragElement).x, y: start.y - this.rectOf(dragElement).y };
          }
          ghost.style.left = (point.x - this.ghostOffset.x) + 'px';
          ghost.style.top = (point.y - this.ghostOffset.y) + 'px';
          this.screen.querySelectorAll('.drop').forEach(element => element.classList.remove('drop'));
          const over = this.dropTargetAt(moveEvent.clientX, moveEvent.clientY, fileId);
          if (over && over.element && over.id !== 'desktop' && over.id !== file.parent) over.element.classList.add('drop');
        }
      };
      const up = upEvent => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        this.screen.querySelectorAll('.drop').forEach(element => element.classList.remove('drop'));
        if (!moved) return;
        this.suppressClick = true;
        setTimeout(() => { this.suppressClick = false; }, 0);
        if ((kind === 'win' || kind === 'resize') && win) { this.emit(kind === 'win' ? 'winmove' : 'winsize', { app: win.app, x: win.x, y: win.y, w: win.w, h: win.h }); if (kind === 'resize') this.render(win.app); return; }
        if (ghost) ghost.remove();
        dragElement.style.opacity = '';
        if (!file) return;
        const point = this.local(upEvent.clientX, upEvent.clientY);
        const over = this.dropTargetAt(upEvent.clientX, upEvent.clientY, fileId);
        if (!over) { this.afterFiles(); return; }
        const position = over.id === 'desktop' ? { x: point.x - this.ghostOffset.x, y: point.y - this.ghostOffset.y - 28 } : null;
        if (over.id === file.parent && over.id !== 'desktop') { this.afterFiles(); return; }
        this.moveFile(fileId, over.id, position);
        this.emit('drop', { file: fileId, to: over.id, x: position ? position.x : null, y: position ? position.y : null, from: fileOrigin });
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }
    dropTargetAt(clientX, clientY, draggedId) {
      const element = document.elementFromPoint(clientX, clientY);
      if (!element || !this.screen.contains(element)) return null;
      let target = element.closest('[data-drop]');
      while (target && target.dataset.drop === draggedId) target = target.parentElement && target.parentElement.closest('[data-drop]');
      if (!target) return null;
      return { id: target.dataset.drop, element: target };
    }
    rubberBand(event) {
      const start = this.local(event.clientX, event.clientY);
      const box = document.createElement('div');
      box.className = 'dm-selbox';
      let shown = false;
      const move = moveEvent => {
        const point = this.local(moveEvent.clientX, moveEvent.clientY);
        const left = Math.min(start.x, point.x), top = Math.min(start.y, point.y), width = Math.abs(point.x - start.x), height = Math.abs(point.y - start.y);
        if (!shown && width + height > 6) { this.screen.appendChild(box); shown = true; }
        Object.assign(box.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
        this.desk.querySelectorAll('.dm-icon').forEach(icon => {
          const iconBox = this.rectOf(icon);
          const inside = iconBox.x < left + width && iconBox.x + iconBox.w > left && iconBox.y < top + height && iconBox.y + iconBox.h > top;
          icon.classList.toggle('sel', inside);
          const file = this.S.files[icon.dataset.file];
          if (file) file.sel = inside;
        });
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); box.remove(); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }
  }
  DM.DottieMac = DottieMac;
  window.DottieMac = DottieMac;
})();
