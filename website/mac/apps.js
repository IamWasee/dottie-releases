/* The apps on Dottie's website Mac. Each app keeps its data in mac.S (so a demo or a recorded job can reset it),
   draws itself from that data, and handles clicks through data-act="app.action" and typing through data-k. */
(function () {
  'use strict';
  const DM = window.DM;
  const esc = DM.esc;
  const icon = name => DM.ui[name] || '';
  const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const G = {
    back: svg('<path d="M15 5l-7 7 7 7"/>'), fwd: svg('<path d="M9 5l7 7-7 7"/>'),
    compose: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'),
    reply: svg('<path d="M10 8L4 13l6 5"/><path d="M4 13h10a6 6 0 0 1 6 6"/>'),
    trash: svg('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),
    flag: svg('<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>'),
    send: svg('<path d="M4 12l16-8-6 16-2-7z"/>'),
    clip: svg('<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'), folderPlus: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/>'),
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>', next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    sum: svg('<path d="M17 5H7l6 7-6 7h10"/>'), chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'), bold: svg('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>'),
    heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
    mic: svg('<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4"/>'), cam: svg('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3"/>'),
    phone: svg('<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    grid: svg('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'),
    list: svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'), check: svg('<path d="M5 12l5 5L20 7"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    share: svg('<path d="M12 3v12M8 7l4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'), archive: svg('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>')
  };
  DM.glyph = G;
  const tbtn = (act, glyph, label, arg, extra) => `<button class="dm-tbtn${extra || ''}" data-act="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''} title="${esc(label)}">${glyph}${extra && extra.includes('txt') ? esc(label) : ''}</button>`;
  const colors = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#0ea5e9', '#eab308', '#ec4899', '#14b8a6', '#6366f1'];
  const today = new Date();
  const dayIndexToday = (today.getDay() + 6) % 7; /* Monday is 0 */
  const shortDate = offsetDays => { const date = new Date(today); date.setDate(date.getDate() + offsetDays); return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

  /* ================= data every Mac starts with ================= */
  const vendors = ['Northwind Supply', 'Bluebird Print Co', 'Atlas Cloud', 'Juniper Legal', 'Harbor Freight Lines', 'Kestrel Design', 'Lumen Electric', 'Maple & Oak Catering', 'Orbit Telecom', 'Pioneer Office', 'Quartz Analytics', 'Redwood Rentals', 'Summit Cleaning', 'Tandem Couriers', 'Umbra Security', 'Vista Marketing', 'Willow Insurance', 'Xenon Labs', 'Yellowtail Travel', 'Zephyr Software', 'Copperline IT', 'Driftwood Media', 'Evergreen Plants', 'Foxglove Coffee', 'Granite Accounting'];
  /* 50 invoices with fixed amounts, so Dottie's spoken total is always right */
  const invoiceAmounts = [1240.00, 386.50, 2199.99, 4800.00, 912.40, 1675.00, 263.18, 1420.00, 789.00, 3350.75, 1185.20, 2400.00, 640.00, 455.35, 1999.00, 875.60, 1320.00, 98.40, 2760.00, 1105.25,
    530.00, 1449.99, 2210.00, 312.80, 3875.00, 702.15, 1260.00, 1890.40, 415.00, 965.30, 2300.00, 188.75, 1540.00, 627.45, 3120.00, 845.00, 1375.60, 260.00, 1710.00, 520.90,
    2645.00, 734.20, 1150.00, 389.99, 2080.00, 958.00, 1625.35, 475.50, 3010.00, 812.65];
  DM.invoiceTotal = Math.round(invoiceAmounts.reduce((sum, amount) => sum + amount, 0) * 100) / 100;
  function makeInvoices() {
    return invoiceAmounts.map((amount, index) => {
      const vendor = vendors[index % vendors.length];
      const number = 'INV-' + (4400 + index * 7);
      const due = shortDate(5 + (index * 3) % 40);
      return { id: 'inv' + index, box: 'invoices', from: vendor, email: 'billing@' + vendor.toLowerCase().replace(/[^a-z]/g, '') + '.com', subject: `Invoice ${number} from ${vendor}`,
        body: `Hi,\n\nPlease find invoice ${number} for this month's work attached. Payment is due ${due}.\n\nThank you for your business,\n${vendor} billing`, date: shortDate(-(index % 9)), unread: index > 6,
        color: colors[index % colors.length], inv: { vendor, no: number, amount, due } };
    });
  }
  DM.appStates.push(state => {
    state.mail = {
      box: 'inbox', sel: 'm_sam', q: '', compose: null, v2: false,
      msgs: [
        { id: 'm_sam', box: 'inbox', from: 'Sam Rivera', email: 'sam@rivera.studio', subject: 'Q3 deck for Friday?', body: 'Hey!\n\nCould you send me the Q3 deck before Friday? I want to go through the numbers with Leo.\n\nThanks!\nSam', date: 'Today', unread: true, color: '#f97316' },
        { id: 'm_priya', box: 'inbox', from: 'Priya Shah', email: 'priya@lumen.co', subject: 'Launch review moved', body: 'Quick heads up: the launch review might move to Thursday. I will confirm after the sync.\n\nPriya', date: 'Today', unread: true, color: '#8b5cf6' },
        { id: 'm_air', box: 'inbox', from: 'Skyline Air', email: 'trips@skyline.air', subject: 'Fares to Tokyo just dropped ✈️', body: 'Round trips to Tokyo Haneda from $684 for March travel. Book by Sunday.', date: 'Yesterday', unread: false, color: '#0ea5e9' },
        { id: 'm_mom', box: 'inbox', from: 'Mom', email: 'mom@family.net', subject: 'Sunday dinner', body: 'Are you coming on Sunday? I am making the lasagna you like. Bring a friend if you want!\n\nLove, Mom', date: 'Yesterday', unread: false, color: '#ec4899' },
        { id: 'm_news', box: 'inbox', from: 'The Weekly Byte', email: 'hello@weeklybyte.news', subject: 'This week: tiny AIs that run on your laptop', body: 'Small models are getting very good. Here are five that run without the internet...', date: 'Mon', unread: false, color: '#64748b' },
        { id: 'm_leo', box: 'inbox', from: 'Leo Park', email: 'leo@rivera.studio', subject: 'Re: numbers', body: 'Sounds good, send the deck to Sam and I will look at it with them.', date: 'Mon', unread: false, color: '#10b981' }
      ].concat(makeInvoices())
    };
    state.messages = {
      sel: 'sam',
      chats: [
        { id: 'sam', name: 'Sam Rivera', color: '#f97316', msgs: [{ text: 'are we still on for friday?' }, { me: true, text: 'yes! 3pm works' }, { text: 'perfect 🙌' }] },
        { id: 'tokyo', name: 'Tokyo crew 🗼', color: '#ef4444', group: true, msgs: [{ text: 'ok who is actually planning this trip', who: 'Priya' }, { text: 'not me 😅', who: 'Leo' }] },
        { id: 'team', name: 'Launch team', color: '#10b981', group: true, msgs: [{ text: 'sync at 2 today', who: 'Priya' }] },
        { id: 'mom', name: 'Mom', color: '#ec4899', msgs: [{ text: 'Did you eat today?' }] },
        { id: 'priya', name: 'Priya Shah', color: '#8b5cf6', msgs: [{ me: true, text: 'got your email, thanks' }, { text: 'np!' }] }
      ]
    };
    state.notes = {
      sel: 'n1', q: '',
      list: [
        { id: 'n1', body: 'Groceries\n- oat milk\n- eggs\n- basil\n- coffee beans', date: 'Today' },
        { id: 'n2', body: 'Gift ideas\nMom: cookbook\nSam: film camera\nLeo: plant', date: 'Yesterday' },
        { id: 'n3', body: 'Books to read\nThe Design of Everyday Things\nProject Hail Mary\nAtomic Habits', date: 'Mon' }
      ]
    };
    state.cal = {
      week: 0, pop: null,
      events: [
        { id: 'e1', day: 0, start: 9.5, end: 10.5, title: 'Standup', color: '#3b82f6' },
        { id: 'e2', day: 1, start: 13, end: 14, title: 'Lunch with Priya', color: '#10b981' },
        { id: 'e3', day: 2, start: 15, end: 16, title: 'Design review', color: '#8b5cf6' },
        { id: 'e4', day: dayIndexToday, start: 15, end: 16, title: 'Call with Sam', color: '#f97316' },
        { id: 'e5', day: 4, start: 11, end: 12, title: 'Gym', color: '#ef4444' },
        { id: 'e6', day: 3, start: 9, end: 10, title: 'Dentist', color: '#0ea5e9' }
      ]
    };
    state.rem = {
      sel: 'today',
      lists: {
        today: { name: 'Today', color: '#3b82f6', items: [{ id: 'r1', text: 'Pay the electric bill' }, { id: 'r2', text: 'Call the dentist back', done: true }, { id: 'r3', text: 'Pick up dry cleaning' }] },
        work: { name: 'Work', color: '#f59e0b', items: [{ id: 'r4', text: 'Finish the Q3 deck', done: true }, { id: 'r5', text: 'Review Priya’s doc' }] },
        home: { name: 'Home', color: '#10b981', items: [{ id: 'r6', text: 'Water the plants' }] }
      }
    };
    state.music = {
      playing: 0, on: false, t: 0, list: 'library',
      tracks: [
        ['Neon Rain', 'Kiri Vale', '3:41'], ['Paper Planes at Dawn', 'The Lanterns', '4:02'], ['Slow Tide', 'Mira Holt', '3:15'], ['Midnight Kombini', 'Tōru & Kei', '2:58'], ['Glass Garden', 'Aster', '3:33'],
        ['Long Way Home', 'Field Notes', '4:20'], ['Coffee in Shibuya', 'Lofi Ken', '2:47'], ['Lights Over Harbor', 'Juno Bay', '3:59'], ['Satellite Heart', 'Nova Park', '3:24'], ['Warm Static', 'Hollow Pines', '3:12'],
        ['Afterglow', 'Remy Sol', '3:48'], ['Bullet Train', 'Sato Collective', '3:05']
      ].map(([title, artist, time], index) => ({ id: 't' + index, title, artist, time, hue: (index * 41 + 300) % 360 })),
      playlists: { tokyo: { name: 'Tokyo nights', ids: [] } }
    };
    state.sheets = { sel: 'A1', cells: { A1: 'Item', B1: 'Cost', A2: 'Rent', B2: '1800', A3: 'Food', B3: '520', A4: 'Transport', B4: '140', A5: 'Fun', B5: '200', A6: 'Total', B6: '=SUM(B2:B5)' }, bold: { A1: 1, B1: 1, A6: 1, B6: 1 }, chart: false, name: 'Budget' };
    state.photos = { sel: null, big: null, filter: 'all',
      items: [210, 25, 340, 120, 280, 15, 190, 300, 60, 160, 240, 330, 90, 45, 200, 0].map((hue, index) => ({ id: 'p' + index, hue, hue2: (hue + 50) % 360, fav: index % 5 === 0, name: ['Beach', 'Sunset', 'Dog', 'Birthday', 'Hike', 'Coffee', 'City', 'Snow', 'Garden', 'Lake', 'Concert', 'Desert', 'Forest', 'Cat', 'Market', 'Bridge'][index] })) };
    state.settings = { pane: 'appearance' };
    state.meet = { muted: false, cam: true, ended: false, line: 0, title: 'Weekly sync' };
    state.finderView = 'grid';
  });

  /* ================= Finder ================= */
  const sidebarPlaces = [['desktop', 'Desktop'], ['documents', 'Documents'], ['downloads', 'Downloads'], ['pictures', 'Pictures'], ['trash', 'Trash']];
  DM.apps.finder = {
    name: 'Finder', w: 880, h: 520,
    init: (mac, win, folder) => { win.view = { folder: folder || 'desktop', history: [], future: [], q: '', sel: null }; },
    reopen: (mac, win, folder) => { if (folder && folder !== win.view.folder) { win.view.history.push(win.view.folder); win.view.folder = folder; win.view.future = []; } },
    title: (mac, win) => (mac.S.files[win.view.folder] || {}).name || 'Finder',
    tools: (mac, win) => tbtn('finder.back', G.back, 'Back') + tbtn('finder.fwd', G.fwd, 'Forward') + tbtn('finder.newFolder', G.folderPlus, 'New Folder') +
      tbtn('finder.view', mac.S.finderView === 'grid' ? G.list : G.grid, 'Change view') + (win.view.folder === 'trash' ? tbtn('finder.empty', G.trash, 'Empty', null, ' txt') : '') +
      `<input class="dm-search" placeholder="Search" data-k="finder.q" value="${esc(win.view.q)}">`,
    menus: mac => ({ File: [['New Finder Window', 'dock.open', 'finder'], ['New Folder', 'finder.newFolder', '', '⇧⌘N'], '-', ['Close Window', 'mac.closeFront']], View: [['as Icons', 'finder.setView', 'grid'], ['as List', 'finder.setView', 'list']], extra: { Go: [['Desktop', 'finder.go', 'desktop'], ['Documents', 'finder.go', 'documents'], ['Downloads', 'finder.go', 'downloads'], ['Pictures', 'finder.go', 'pictures']] } }),
    render(mac, win) {
      const view = win.view;
      const S = mac.S;
      let items = mac.children(view.folder);
      if (view.q) items = Object.values(S.files).filter(file => file.parent && file.parent !== 'trash' && file.name.toLowerCase().includes(view.q.toLowerCase()));
      const side = `<div class="dm-side"><h6>Favorites</h6>` + sidebarPlaces.map(([id, name]) =>
        `<button class="dm-row${view.folder === id ? ' on' : ''}" data-act="finder.go" data-arg="${id}" data-drop="${id}">${id === 'trash' ? '🗑' : '📁'} ${name}<span class="n">${mac.children(id).length}</span></button>`).join('') +
        `<h6>Tags</h6><div class="dm-row">🔴 Important</div><div class="dm-row">🟢 Done</div></div>`;
      const list = S.finderView === 'grid'
        ? `<div class="dm-fgrid" data-scroll="fgrid" data-drop="${view.folder}">` + items.map(file =>
          `<button class="dm-file${view.sel === file.id ? ' sel' : ''}" data-act="finder.sel" data-arg="${file.id}" data-dact="file.open" data-ctx="file.ctx" data-drag="file" data-file="${file.id}"${file.kind === 'folder' ? ` data-drop="${file.id}"` : ''}>` +
          `<span style="width:58px;height:58px;display:block;padding:0;background:none">${DM.fileIcon(file)}</span>${file.renaming ? `<input data-k="rename" value="${esc(file.name)}">` : `<span>${esc(file.name)}</span>`}</button>`).join('') + (items.length ? '' : `<div class="dm-empty" style="grid-column:1/-1;padding-top:120px">${view.q ? 'No matches' : 'This folder is empty'}</div>`) + '</div>'
        : `<div class="dm-fgrid" data-scroll="fgrid" data-drop="${view.folder}" style="display:block;padding:8px 14px">` + items.map(file =>
          `<button class="dm-file${view.sel === file.id ? ' sel' : ''}" style="flex-direction:row;width:100%;justify-content:flex-start;gap:10px;padding:3px 6px" data-act="finder.sel" data-arg="${file.id}" data-dact="file.open" data-ctx="file.ctx" data-drag="file" data-file="${file.id}"${file.kind === 'folder' ? ` data-drop="${file.id}"` : ''}>` +
          `<span style="width:20px;height:20px;padding:0;background:none">${DM.fileIcon(file)}</span><span style="flex:1;text-align:left">${esc(file.name)}</span><span style="color:#8e8a96;background:none">${file.kind === 'folder' ? '--' : esc(file.size || '12 KB')}</span></button>`).join('') + '</div>';
      const path = mac.pathOf(view.folder).map(file => esc(file.name)).join(' › ');
      return side + `<div style="flex:1;display:flex;flex-direction:column;min-width:0">${list}<div class="dm-path">${path} · ${items.length} items</div></div>`;
    },
    act: {
      go: (mac, folder) => { const win = mac.open('finder'); if (win.view.folder !== folder) { win.view.history.push(win.view.folder); win.view.future = []; win.view.folder = folder; } win.view.q = ''; win.view.sel = null; mac.render('finder'); },
      back: mac => { const win = mac.win('finder'); if (win.view.history.length) { win.view.future.push(win.view.folder); win.view.folder = win.view.history.pop(); mac.render('finder'); } },
      fwd: mac => { const win = mac.win('finder'); if (win.view.future.length) { win.view.history.push(win.view.folder); win.view.folder = win.view.future.pop(); mac.render('finder'); } },
      sel: (mac, fileId) => { const win = mac.win('finder'); win.view.sel = fileId; mac.render('finder'); },
      newFolder: mac => { const win = mac.open('finder'); const folder = win.view.folder === 'trash' ? 'desktop' : win.view.folder; const id = mac.newFolder(folder); win.view.sel = id; mac.startRename(id); },
      view: mac => { mac.S.finderView = mac.S.finderView === 'grid' ? 'list' : 'grid'; mac.render('finder'); },
      setView: (mac, value) => { mac.S.finderView = value; mac.render('finder'); },
      empty: mac => { mac.emptyTrash(); mac.notify('finder', 'Trash emptied', 'Everything in the Trash is gone.'); }
    },
    input: (mac, key, value) => { const win = mac.win('finder'); win.view.q = value; mac.render('finder'); }
  };

  /* ================= Preview (opens files) ================= */
  DM.apps.preview = {
    name: 'Preview', w: 640, h: 500,
    init: (mac, win, fileId) => { win.view = { file: fileId }; },
    reopen: (mac, win, fileId) => { win.view.file = fileId; },
    title: (mac, win) => (mac.S.files[win.view.file] || {}).name || 'Preview',
    tools: () => tbtn('preview.share', G.share, 'Share') ,
    render(mac, win) {
      const file = mac.S.files[win.view.file];
      if (!file) return '<div class="dm-empty">This file is gone.</div>';
      let page;
      if (file.type === 'img' || file.type === 'shot') {
        page = `<div style="width:100%;height:100%;border-radius:6px;background:linear-gradient(135deg,hsl(${file.hue || 200} 70% 62%),hsl(${((file.hue || 200) + 60) % 360} 70% 45%));display:grid;place-items:center;color:#fff;font-size:18px;text-shadow:0 1px 4px rgba(0,0,0,.4)">${file.shows ? esc(file.shows) : ''}</div>`;
      } else if (file.type === 'key') {
        page = `<div style="width:100%;aspect-ratio:16/10;background:linear-gradient(135deg,#1f1b2e,#3b2a63);border-radius:8px;color:#fff;padding:30px;display:flex;flex-direction:column;justify-content:space-between"><div><div style="font-size:12px;opacity:.6">Q3 2026</div><div style="font-size:30px;font-weight:700">Quarterly review</div></div><div style="display:flex;gap:10px;align-items:flex-end;height:110px">${[40, 62, 55, 88, 100].map(height => `<i style="flex:1;height:${height}%;background:linear-gradient(#f6c768,#ea7fa6);border-radius:4px 4px 0 0"></i>`).join('')}</div></div>`;
      } else if (file.type === 'txt') {
        page = `<div style="background:#fff;width:100%;height:100%;padding:24px;font:14px/1.7 ui-monospace,Menlo,monospace;white-space:pre-wrap">${esc(file.text || 'Just a text file.')}</div>`;
      } else {
        page = `<div style="background:#fff;width:86%;margin:0 auto;min-height:100%;padding:34px;box-shadow:0 2px 12px rgba(0,0,0,.12)"><div style="font-size:20px;font-weight:700;margin-bottom:14px">${esc(file.name.replace(/\.[a-z]+$/i, ''))}</div>${Array.from({ length: 12 }, (unused, index) => `<div style="height:8px;border-radius:4px;background:#ebe8ef;margin:10px 0;width:${70 + (index * 37) % 30}%"></div>`).join('')}</div>`;
      }
      return `<div class="dm-pane" style="background:#e8e6ec;padding:20px;display:flex">${page}</div>`;
    },
    act: { share: mac => mac.notify('preview', 'Shared', 'AirDrop is pretend on this Mac, but nice try.') }
  };

  /* ================= Mail ================= */
  const mailboxes = [['inbox', 'Inbox'], ['invoices', 'Invoices'], ['flagged', 'Flagged'], ['sent', 'Sent'], ['drafts', 'Drafts'], ['trash', 'Trash']];
  const mailIn = (S, box) => S.mail.msgs.filter(message => box === 'flagged' ? message.flag && message.box !== 'trash' : message.box === box);
  DM.apps.mail = {
    name: 'Mail', w: 1040, h: 620,
    title: mac => { const unread = mailIn(mac.S, 'inbox').filter(message => message.unread).length; return (mailboxes.find(entry => entry[0] === mac.S.mail.box) || ['', 'Mail'])[1] + (mac.S.mail.box === 'inbox' && unread ? ` · ${unread} unread` : ''); },
    tools: mac => mac.S.mail.v2
      ? `<input class="dm-search" placeholder="Find anything" data-k="mail.q" value="${esc(mac.S.mail.q)}">` + tbtn('mail.compose', G.compose, 'New') + tbtn('mail.reply', G.reply, 'Respond')
      : tbtn('mail.compose', G.compose, 'New Message') + tbtn('mail.reply', G.reply, 'Reply') + tbtn('mail.archive', G.archive, 'Archive') + tbtn('mail.del', G.trash, 'Delete') + tbtn('mail.flag', G.flag, 'Flag') +
        (mac.S.mail.compose ? tbtn('mail.send', G.send, 'Send', null, ' pri txt') : '') + `<input class="dm-search" placeholder="Search" data-k="mail.q" value="${esc(mac.S.mail.q)}">`,
    menus: () => ({ File: [['New Message', 'mail.compose', '', '⌘N'], '-', ['Close Window', 'mac.closeFront']], extra: { Message: [['Reply', 'mail.reply'], ['Flag', 'mail.flag'], ['Move to Trash', 'mail.del'], ['Mark All as Read', 'mail.readAll']] } }),
    after(mac, win) { win.el.classList.toggle('v2', !!mac.S.mail.v2); },
    render(mac) {
      const S = mac.S, mail = S.mail;
      let messages = mailIn(S, mail.box);
      if (mail.q) { const words = mail.q.toLowerCase(); messages = S.mail.msgs.filter(message => message.box !== 'trash' && (message.from + ' ' + message.subject + ' ' + message.body).toLowerCase().includes(words)); }
      const side = '<div class="dm-side">' + (mail.v2 ? '<h6>FOLDERS</h6>' : '<h6>Favorites</h6>') + mailboxes.map(([id, name]) => {
        const count = id === 'inbox' ? mailIn(S, id).filter(message => message.unread).length : id === 'invoices' ? mailIn(S, id).length : 0;
        return `<button class="dm-row${mail.box === id ? ' on' : ''}" data-act="mail.box" data-arg="${id}">${mail.v2 ? '▪' : ({ inbox: '📥', invoices: '🧾', flagged: '🚩', sent: '📤', drafts: '📝', trash: '🗑' })[id]} ${name}${count ? `<span class="n">${count}</span>` : ''}</button>`;
      }).join('') + '</div>';
      const list = `<div class="dm-list" data-scroll="maillist">` + (messages.length ? messages.map(message =>
        `<button class="dm-li${message.unread ? ' unread' : ''}${mail.sel === message.id && !mail.compose ? ' on' : ''}" data-act="mail.open" data-arg="${message.id}"><small>${esc(message.date)}</small><b>${message.flag ? '🚩 ' : ''}${esc(message.box === 'sent' ? 'To: ' + message.to : message.from)}</b><span class="dm-sub" style="color:inherit;font-weight:500">${esc(message.subject)}</span><span class="dm-sub">${esc(message.body.split('\n').filter(Boolean)[0] || '')}${message.inv ? ' · ' + DM.money(message.inv.amount) : ''}</span></button>`).join('')
        : '<div class="dm-empty" style="padding:60px 20px">No messages</div>') + '</div>';
      let pane;
      if (mail.compose) {
        const draft = mail.compose;
        const attachments = draft.attach.map(fileId => { const file = S.files[fileId]; return file ? `<span class="dm-attach"><span style="width:18px;height:18px;display:inline-block">${DM.fileIcon(file)}</span>${esc(file.name)}<button data-act="mail.unattach" data-arg="${fileId}" style="opacity:.5">✕</button></span>` : ''; }).join(' ');
        pane = `<div class="dm-pane" style="padding:0;display:flex;flex-direction:column;position:relative"><div class="dm-compose">` +
          `<div class="dm-field">To:<input data-k="mail.to" value="${esc(draft.to)}" placeholder=""></div><div class="dm-field">Subject:<input data-k="mail.subject" value="${esc(draft.subject)}"></div>` +
          `<textarea data-k="mail.body" placeholder="Write your message">${esc(draft.body)}</textarea><div style="padding:8px 0 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${attachments}` +
          `<button class="dm-tbtn" data-act="mail.attachMenu">${G.clip} Attach</button><button class="dm-tbtn" data-act="mail.discard">Discard</button>` +
          (mail.v2 ? '' : `<button class="dm-tbtn pri" data-act="mail.send" style="margin-left:auto">${G.send} Send</button>`) + `</div></div>` +
          (mail.v2 ? `<div class="dm-v2bar"><button class="dm-fab" data-act="mail.send" title="Dispatch">${G.send}</button></div>` : '') + '</div>';
      } else {
        const message = S.mail.msgs.find(entry => entry.id === mail.sel);
        pane = message ? `<div class="dm-pane" data-scroll="mailpane"><div class="dm-mailhead"><h2>${esc(message.subject)}</h2><div class="from"><span class="dm-av" style="background:${message.color || '#888'}">${esc((message.box === 'sent' ? 'Me' : message.from).slice(0, 1))}</span><div><b>${esc(message.box === 'sent' ? 'You' : message.from)}</b><br><span style="color:#8e8a96;font-size:12px">${esc(message.box === 'sent' ? 'To: ' + message.to : message.email)} · ${esc(message.date)}</span></div></div></div>` +
          `<div class="dm-mailbody">${esc(message.body)}</div>` +
          (message.inv ? `<div class="dm-inv"><b>Vendor</b><span>${esc(message.inv.vendor)}</span><b>Invoice</b><span>${esc(message.inv.no)}</span><b>Amount</b><span data-k="inv-amount">${DM.money(message.inv.amount)}</span><b>Due</b><span>${esc(message.inv.due)}</span></div><div class="dm-attach" style="margin-top:12px">📄 ${esc(message.inv.no)}.pdf</div>` : '') +
          (message.attach ? message.attach.map(fileId => S.files[fileId] ? `<div class="dm-attach" style="margin-top:12px">📎 ${esc(S.files[fileId].name)}</div>` : '').join('') : '') +
          `<div style="margin-top:24px;display:flex;gap:8px"><button class="dm-tbtn" style="background:#f3f1f6" data-act="mail.reply">${G.reply} Reply</button><button class="dm-tbtn" style="background:#f3f1f6" data-act="mail.forward">Forward</button></div></div>`
          : '<div class="dm-pane" style="display:flex"><div class="dm-empty">No message selected</div></div>';
      }
      return mail.v2 ? list + pane + side : side + list + pane;
    },
    act: {
      box: (mac, box) => { mac.S.mail.box = box; mac.S.mail.q = ''; mac.S.mail.compose = null; const first = mailIn(mac.S, box)[0]; mac.S.mail.sel = first ? first.id : null; mac.render('mail'); },
      open: (mac, id) => { const message = mac.S.mail.msgs.find(entry => entry.id === id); if (message) message.unread = false; mac.S.mail.sel = id; mac.S.mail.compose = null; mac.render('mail'); },
      compose: mac => { mac.open('mail'); mac.S.mail.compose = { to: '', subject: '', body: '', attach: [] }; mac.render('mail'); },
      reply: mac => {
        const message = mac.S.mail.msgs.find(entry => entry.id === mac.S.mail.sel);
        if (!message) return DM.apps.mail.act.compose(mac);
        mac.S.mail.compose = { to: message.box === 'sent' ? message.to : message.from, subject: 'Re: ' + message.subject.replace(/^Re: /, ''), body: '', attach: [], replyTo: message.id };
        mac.render('mail');
      },
      forward: mac => { const message = mac.S.mail.msgs.find(entry => entry.id === mac.S.mail.sel); mac.S.mail.compose = { to: '', subject: 'Fwd: ' + (message ? message.subject : ''), body: message ? '\n\n---\n' + message.body : '', attach: [] }; mac.render('mail'); },
      archive: mac => DM.apps.mail.act.del(mac, 'archive'),
      del: (mac, how) => {
        const mail = mac.S.mail;
        const list = mailIn(mac.S, mail.box);
        const index = list.findIndex(message => message.id === mail.sel);
        if (index < 0) return;
        list[index].box = how === 'archive' ? 'archive' : 'trash';
        const next = list[index + 1] || list[index - 1];
        mail.sel = next ? next.id : null;
        mac.render('mail');
      },
      flag: mac => { const message = mac.S.mail.msgs.find(entry => entry.id === mac.S.mail.sel); if (message) { message.flag = !message.flag; mac.render('mail'); } },
      readAll: mac => { mac.S.mail.msgs.forEach(message => { message.unread = false; }); mac.render('mail'); },
      discard: mac => { mac.S.mail.compose = null; mac.render('mail'); },
      attachMenu: (mac, arg, element) => {
        const files = Object.values(mac.S.files).filter(file => file.kind === 'file' && ['desktop', 'documents', 'downloads', 'f_projects'].includes(file.parent)).slice(0, 12);
        const box = mac.rectOf(element);
        mac.contextMenu(files.map(file => [file.name, 'mail.attach', file.id]), box.x, box.y - Math.min(files.length, 12) * 26 - 12);
      },
      attach: (mac, fileId) => { const draft = mac.S.mail.compose; if (draft && !draft.attach.includes(fileId)) { draft.attach.push(fileId); mac.render('mail'); } },
      unattach: (mac, fileId) => { const draft = mac.S.mail.compose; if (draft) { draft.attach = draft.attach.filter(id => id !== fileId); mac.render('mail'); } },
      send: mac => {
        const mail = mac.S.mail, draft = mail.compose;
        if (!draft) return;
        if (!draft.to.trim()) { mac.notify('mail', 'Who is it for?', 'Add someone in the To field first.'); return; }
        const sent = { id: DM.uid('m'), box: 'sent', from: 'You', to: draft.to, email: '', subject: draft.subject || '(no subject)', body: draft.body || ' ', date: 'Now', color: '#3b82f6', attach: draft.attach.slice() };
        mail.msgs.unshift(sent);
        mail.compose = null;
        mail.sel = sent.id;
        mac.render('mail');
        mac.notify('mail', 'Message sent', `To ${draft.to}: ${sent.subject}`);
        const person = draft.to.split(/[ @]/)[0];
        if (!/test|example/i.test(draft.to)) setTimeout(() => {
          if (!mac.S.mail || mac.S.mail !== mail) return;
          mail.msgs.unshift({ id: DM.uid('m'), box: 'inbox', from: draft.to, email: '', subject: 'Re: ' + sent.subject.replace(/^Re: /, ''), body: `Got it, thanks! 🙌\n\n${person}`, date: 'Now', unread: true, color: '#10b981' });
          mac.render('mail');
          mac.notify('mail', draft.to, 'Got it, thanks! 🙌');
        }, 5000);
      }
    },
    input: (mac, key, value) => {
      const mail = mac.S.mail;
      if (key === 'mail.q') { mail.q = value; mac.render('mail'); return; }
      if (!mail.compose) return;
      mail.compose[key.slice(5)] = value;
      if (key === 'mail.to') mac.render('mail');
    }
  };

  /* ================= Messages ================= */
  const replies = {
    sam: ['haha yes', 'sounds good!', 'ok see you then 👋', 'wait really?', 'love it'], mom: ['Ok sweetie ❤️', 'Call me later!', 'Did you eat though'], priya: ['👍', 'perfect, thanks!', 'on it'],
    tokyo: ['YESSS', 'ok I am in 🗼', 'who is booking the hotel'], team: ['noted', '👍', 'thanks!']
  };
  DM.apps.messages = {
    name: 'Messages', w: 820, h: 560,
    title: mac => { const chat = mac.S.messages.chats.find(entry => entry.id === mac.S.messages.sel); return chat ? chat.name : 'Messages'; },
    tools: () => tbtn('messages.newChat', G.compose, 'New Message') + tbtn('messages.call', G.phone, 'Call'),
    render(mac) {
      const messages = mac.S.messages;
      const chat = messages.chats.find(entry => entry.id === messages.sel) || messages.chats[0];
      const list = `<div class="dm-list" style="width:260px;background:#f8f7fa">` + messages.chats.map(entry => {
        const last = entry.msgs[entry.msgs.length - 1] || { text: '' };
        return `<button class="dm-li${entry.id === chat.id ? ' on' : ''}${entry.unread ? ' unread' : ''}" data-act="messages.sel" data-arg="${entry.id}" style="display:flex;gap:10px;align-items:center"><span class="dm-av" style="background:${entry.color}">${esc(entry.name.slice(0, 1))}</span><span style="min-width:0;flex:1"><b>${esc(entry.name)}</b><span class="dm-sub">${esc(last.file ? '📎 ' + last.file : last.text)}</span></span></button>`;
      }).join('') + '</div>';
      const bubbles = chat.msgs.map(message => `${message.who && !message.me ? `<span style="font-size:11px;color:#9a96a3;margin:2px 10px -2px">${esc(message.who)}</span>` : ''}<div class="dm-bub${message.me ? ' me' : ''}${message.file ? ' file' : ''}">${message.file ? '📎 ' + esc(message.file) : esc(message.text)}</div>`).join('') + (chat.typing ? '<div class="dm-typing"><i></i><i></i><i></i></div>' : '');
      return list + `<div class="dm-chat"><div class="dm-chathead"><span class="dm-av" style="background:${chat.color};width:26px;height:26px;font-size:11px">${esc(chat.name.slice(0, 1))}</span><b>${esc(chat.name)}</b></div><div class="dm-bubbles" data-scroll="bubbles">${bubbles}</div>` +
        `<div class="dm-composer"><input data-k="messages.input" placeholder="iMessage" value="${esc(chat.draft || '')}"><button class="dm-tbtn pri" data-act="messages.send">${G.send}</button></div></div>`;
    },
    after(mac, win) { const box = win.el.querySelector('.dm-bubbles'); if (box) box.scrollTop = box.scrollHeight; },
    act: {
      sel: (mac, id) => { mac.S.messages.sel = id; const chat = mac.S.messages.chats.find(entry => entry.id === id); if (chat) chat.unread = false; mac.render('messages'); },
      send: mac => DM.apps.messages.sendText(mac, mac.S.messages.sel, null),
      newChat: mac => { const id = DM.uid('c'); mac.S.messages.chats.unshift({ id, name: 'New friend', color: '#14b8a6', msgs: [{ text: 'hey! who is this? 😄' }] }); mac.S.messages.sel = id; mac.render('messages'); },
      call: mac => mac.notify('messages', 'Calling…', 'Pretend phones only ring on pretend Macs.')
    },
    sendText(mac, chatId, text) {
      const state = mac.S.messages;
      const chat = state.chats.find(entry => entry.id === chatId);
      if (!chat) return;
      const words = text != null ? text : (chat.draft || '').trim();
      if (!words) return;
      chat.msgs.push({ me: true, text: words });
      chat.draft = '';
      state.chats = [chat].concat(state.chats.filter(entry => entry !== chat));
      mac.render('messages');
      const answers = replies[chat.id] || ['😄', 'nice', 'ok!'];
      setTimeout(() => { if (mac.S.messages !== state) return; chat.typing = true; mac.render('messages'); }, 900);
      setTimeout(() => {
        if (mac.S.messages !== state) return;
        chat.typing = false;
        const answer = answers[(chat.msgs.length) % answers.length];
        chat.msgs.push({ text: answer, who: chat.group ? ['Priya', 'Leo', 'Sam'][chat.msgs.length % 3] : null });
        if (state.sel !== chat.id) chat.unread = true;
        mac.render('messages');
        if (!mac.win('messages') || mac.frontApp() !== 'messages') mac.notify('messages', chat.name, answer);
      }, 2600);
    },
    input: (mac, key, value) => { const chat = mac.S.messages.chats.find(entry => entry.id === mac.S.messages.sel); if (chat) chat.draft = value; },
    key: (mac, key, event) => { if (event.key === 'Enter') { event.preventDefault(); DM.apps.messages.sendText(mac, mac.S.messages.sel, null); } }
  };

  /* ================= Notes ================= */
  const noteTitle = note => (note.body.split('\n')[0] || '').trim() || 'New Note';
  DM.apps.notes = {
    name: 'Notes', w: 820, h: 540, cls: 'dm-notes',
    title: () => 'Notes',
    tools: mac => tbtn('notes.newNote', G.compose, 'New Note') + tbtn('notes.del', G.trash, 'Delete Note') + tbtn('notes.checklist', G.check, 'Checklist') + `<input class="dm-search" placeholder="Search" data-k="notes.q" value="${esc(mac.S.notes.q)}">`,
    menus: () => ({ File: [['New Note', 'notes.newNote', '', '⌘N'], ['Delete Note', 'notes.del'], '-', ['Close Window', 'mac.closeFront']] }),
    listHtml(mac) {
      const notes = mac.S.notes;
      const shown = notes.list.filter(note => !notes.q || note.body.toLowerCase().includes(notes.q.toLowerCase()));
      return shown.map(note => `<button class="dm-li${note.id === notes.sel ? ' on' : ''}" data-act="notes.sel" data-arg="${note.id}"><b>${esc(noteTitle(note))}</b><span class="dm-sub"><span style="color:inherit;opacity:.8">${esc(note.date)}</span>&nbsp; ${esc(note.body.split('\n').slice(1).join(' ').trim() || 'No additional text')}</span></button>`).join('') || '<div class="dm-empty" style="padding:40px 10px">No notes</div>';
    },
    render(mac) {
      const notes = mac.S.notes;
      const note = notes.list.find(entry => entry.id === notes.sel);
      return `<div class="dm-list" data-scroll="notelist">${this.listHtml(mac)}</div><div style="flex:1;display:flex;flex-direction:column;min-width:0"><div class="dm-notemeta">${note ? esc(note.date) + ' at ' + today.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''}</div>` +
        (note ? `<div class="dm-noteed" contenteditable="true" data-k="notes.body" spellcheck="false">${esc(note.body)}</div>` : '<div class="dm-empty" style="margin:auto">No note selected</div>') + '</div>';
    },
    act: {
      sel: (mac, id) => { mac.S.notes.sel = id; mac.render('notes'); },
      openNote: (mac, id) => { mac.open('notes'); mac.S.notes.sel = id; mac.render('notes'); },
      newNote: mac => { mac.open('notes'); const id = DM.uid('n'); mac.S.notes.list.unshift({ id, body: '', date: 'Today' }); mac.S.notes.sel = id; mac.S.notes.q = ''; mac.render('notes'); const editor = mac.win('notes').el.querySelector('.dm-noteed'); if (editor && mac.isFocused) editor.focus({ preventScroll: true }); },
      del: mac => { const notes = mac.S.notes; const index = notes.list.findIndex(note => note.id === notes.sel); if (index < 0) return; notes.list.splice(index, 1); notes.sel = (notes.list[index] || notes.list[index - 1] || {}).id; mac.render('notes'); },
      checklist: mac => { const note = mac.S.notes.list.find(entry => entry.id === mac.S.notes.sel); if (note) { note.body += (note.body.endsWith('\n') || !note.body ? '' : '\n') + '☐ '; mac.render('notes'); } }
    },
    input: (mac, key, value) => {
      const notes = mac.S.notes;
      if (key === 'notes.q') { notes.q = value; mac.patch('notes', '.dm-list', DM.apps.notes.listHtml(mac)); return; }
      const note = notes.list.find(entry => entry.id === notes.sel);
      if (!note) return;
      note.body = value;
      note.date = 'Today';
      mac.patch('notes', '.dm-list', DM.apps.notes.listHtml(mac));
    }
  };

  /* ================= Calendar ================= */
  const hourStart = 7, hourEnd = 21, rowHeight = 46;
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const timeLabel = hour => { const whole = Math.floor(hour), minutes = Math.round((hour - whole) * 60); const suffix = whole >= 12 ? 'PM' : 'AM'; return `${((whole + 11) % 12) + 1}${minutes ? ':' + String(minutes).padStart(2, '0') : ''} ${suffix}`; };
  DM.calTime = timeLabel;
  DM.apps.calendar = {
    name: 'Calendar', w: 1000, h: 640,
    title: mac => { const monday = new Date(today); monday.setDate(today.getDate() - dayIndexToday + mac.S.cal.week * 7); return monday.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); },
    tools: () => tbtn('calendar.week', G.back, 'Previous week', -1) + tbtn('calendar.today', '', 'Today', null, ' txt') + tbtn('calendar.week', G.fwd, 'Next week', 1) + tbtn('calendar.newEvent', G.plus, 'New Event'),
    menus: () => ({ File: [['New Event', 'calendar.newEvent', '', '⌘N'], '-', ['Close Window', 'mac.closeFront']], View: [['Today', 'calendar.today'], ['Next Week', 'calendar.week', 1], ['Previous Week', 'calendar.week', -1]] }),
    render(mac) {
      const cal = mac.S.cal;
      const monday = new Date(today); monday.setDate(today.getDate() - dayIndexToday + cal.week * 7);
      const head = '<div class="dm-calhead"><div></div>' + dayNames.map((name, index) => { const date = new Date(monday); date.setDate(monday.getDate() + index); return `<div class="${cal.week === 0 && index === dayIndexToday ? 'today' : ''}">${name}<b>${date.getDate()}</b></div>`; }).join('') + '</div>';
      let rows = '';
      for (let hour = hourStart; hour < hourEnd; hour++) {
        rows += `<div class="dm-hr">${hour === hourStart ? '' : timeLabel(hour)}</div>` + dayNames.map((unused, day) => `<div class="dm-slot" data-act="calendar.slot" data-arg="${day}:${hour}"></div>`).join('');
      }
      const events = cal.events.filter(event => (event.week || 0) === cal.week).map(event =>
        `<div class="dm-ev${event.fresh ? ' new' : ''}" data-act="calendar.event" data-arg="${event.id}" style="left:calc(56px + (100% - 56px) * ${event.day} / 7 + 2px);width:calc((100% - 56px) / 7 - 5px);top:${(event.start - hourStart) * rowHeight + 1}px;height:${Math.max(20, (event.end - event.start) * rowHeight - 3)}px;background:${event.color}22;border-color:${event.color}"><b>${esc(event.title)}</b>${timeLabel(event.start)}</div>`).join('');
      const nowLine = cal.week === 0 ? `<div style="position:absolute;left:calc(56px + (100% - 56px) * ${dayIndexToday} / 7);width:calc((100% - 56px) / 7);top:${(Math.min(Math.max(today.getHours() + today.getMinutes() / 60, hourStart), hourEnd) - hourStart) * rowHeight}px;height:2px;background:#ef4444;pointer-events:none"></div>` : '';
      let pop = '';
      if (cal.pop) {
        const popLeft = `calc(56px + (100% - 56px) * ${Math.min(cal.pop.day, 4)} / 7 + ${cal.pop.day > 4 ? -150 : 60}px)`;
        const popTop = Math.min((cal.pop.hour - hourStart) * rowHeight, (hourEnd - hourStart) * rowHeight - 200);
        pop = cal.pop.event
          ? `<div class="dm-pop" style="left:${popLeft};top:${popTop}px"><b style="font-size:15px">${esc(cal.pop.event.title)}</b><div style="color:#77727f;margin:6px 0 12px">${dayNames[cal.pop.event.day]} · ${timeLabel(cal.pop.event.start)} – ${timeLabel(cal.pop.event.end)}</div><div class="dm-row2"><button class="dm-tbtn" data-act="calendar.close">Close</button><button class="dm-tbtn" style="color:#ef4444" data-act="calendar.del" data-arg="${cal.pop.event.id}">Delete</button></div></div>`
          : `<div class="dm-pop" style="left:${popLeft};top:${popTop}px"><b>New Event</b><input data-k="calendar.title" placeholder="Title" value="${esc(cal.pop.title || '')}"><span style="font-size:12px;color:#77727f">${dayNames[cal.pop.day]} · ${timeLabel(cal.pop.hour)} – ${timeLabel(cal.pop.hour + 1)}</span><div class="dm-row2" style="margin-top:10px"><button class="dm-tbtn" data-act="calendar.close">Cancel</button><button class="dm-tbtn pri" data-act="calendar.add">Add</button></div></div>`;
      }
      return `<div class="dm-cal">${head}<div class="dm-calgrid" data-scroll="calgrid"><div class="dm-calrows">${rows}${events}${nowLine}${pop}</div></div></div>`;
    },
    after(mac, win) {
      const grid = win.el.querySelector('.dm-calgrid');
      if (grid && !win.scrolledOnce) { grid.scrollTop = 1.5 * rowHeight; win.scrolledOnce = true; }
      const title = win.el.querySelector('[data-k="calendar.title"]');
      if (title && mac.isFocused && document.activeElement !== title) title.focus({ preventScroll: true });
      mac.S.cal.events.forEach(event => { event.fresh = false; });
    },
    addEvent(mac, event) {
      const full = Object.assign({ id: DM.uid('e'), color: '#3b82f6', fresh: true, week: 0 }, event);
      mac.S.cal.events.push(full);
      mac.render('calendar');
      return full;
    },
    act: {
      slot: (mac, arg) => { const [day, hour] = arg.split(':').map(Number); mac.S.cal.pop = { day, hour, title: '' }; mac.render('calendar'); },
      event: (mac, id) => { const event = mac.S.cal.events.find(entry => entry.id === id); if (event) { mac.S.cal.pop = { day: event.day, hour: event.start, event }; mac.render('calendar'); } },
      close: mac => { mac.S.cal.pop = null; mac.render('calendar'); },
      add: mac => { const pop = mac.S.cal.pop; if (!pop) return; mac.S.cal.pop = null; DM.apps.calendar.addEvent(mac, { day: pop.day, start: pop.hour, end: pop.hour + 1, title: (pop.title || '').trim() || 'New Event', color: colors[mac.S.cal.events.length % colors.length], week: mac.S.cal.week }); },
      del: (mac, id) => { mac.S.cal.events = mac.S.cal.events.filter(event => event.id !== id); mac.S.cal.pop = null; mac.render('calendar'); },
      week: (mac, step) => { mac.S.cal.week += Number(step); mac.S.cal.pop = null; mac.render('calendar'); },
      today: mac => { mac.S.cal.week = 0; mac.render('calendar'); },
      newEvent: mac => { mac.open('calendar'); mac.S.cal.pop = { day: mac.S.cal.week === 0 ? dayIndexToday : 0, hour: 16, title: '' }; mac.render('calendar'); }
    },
    input: (mac, key, value) => { if (mac.S.cal.pop) mac.S.cal.pop.title = value; },
    key: (mac, key, event) => { if (event.key === 'Enter') { event.preventDefault(); DM.apps.calendar.act.add(mac); } if (event.key === 'Escape') DM.apps.calendar.act.close(mac); }
  };

  /* ================= Reminders ================= */
  DM.apps.reminders = {
    name: 'Reminders', w: 760, h: 520,
    title: () => 'Reminders',
    tools: () => tbtn('reminders.focusNew', G.plus, 'New Reminder') + tbtn('reminders.clear', G.check, 'Clear Completed'),
    render(mac) {
      const rem = mac.S.rem;
      const list = rem.lists[rem.sel];
      const side = '<div class="dm-side" style="width:220px"><h6>My Lists</h6>' + Object.entries(rem.lists).map(([id, entry]) =>
        `<button class="dm-row${rem.sel === id ? ' on' : ''}" data-act="reminders.list" data-arg="${id}"><span style="width:20px;height:20px;border-radius:50%;background:${entry.color};display:inline-block"></span>${esc(entry.name)}<span class="n">${entry.items.filter(item => !item.done).length}</span></button>`).join('') +
        `<button class="dm-row" data-act="reminders.newList" style="color:#8e8a96">＋ Add List</button></div>`;
      const items = list.items.map(item => `<div class="dm-todo${item.done ? ' done' : ''}${item.fresh ? ' new' : ''}" style="color:${list.color}"><button class="dm-check" data-act="reminders.toggle" data-arg="${item.id}"></button><span style="color:#1d1d1f">${esc(item.text)}</span>${item.when ? `<small style="margin-left:auto;color:#ef4444">${esc(item.when)}</small>` : ''}</div>`).join('');
      return side + `<div class="dm-rem" data-scroll="rem"><h2 style="color:${list.color}">${esc(list.name)}</h2>${items}<div class="dm-todo" style="color:${list.color}"><span class="dm-check" style="border-style:dashed"></span><input data-k="reminders.new" placeholder="New Reminder"></div></div>`;
    },
    after(mac) { Object.values(mac.S.rem.lists).forEach(list => list.items.forEach(item => { item.fresh = false; })); },
    add(mac, listId, text, when) {
      const list = mac.S.rem.lists[listId];
      if (!list || !text.trim()) return;
      list.items.push({ id: DM.uid('r'), text: text.trim(), when, fresh: true });
      mac.render('reminders');
    },
    act: {
      list: (mac, id) => { mac.S.rem.sel = id; mac.render('reminders'); },
      toggle: (mac, id) => { Object.values(mac.S.rem.lists).forEach(list => list.items.forEach(item => { if (item.id === id) item.done = !item.done; })); mac.render('reminders'); },
      clear: mac => { const list = mac.S.rem.lists[mac.S.rem.sel]; list.items = list.items.filter(item => !item.done); mac.render('reminders'); },
      focusNew: mac => { mac.open('reminders'); const input = mac.win('reminders').el.querySelector('[data-k="reminders.new"]'); if (input) input.focus({ preventScroll: true }); },
      newList: mac => { const id = DM.uid('l'); mac.S.rem.lists[id] = { name: 'New List', color: colors[Object.keys(mac.S.rem.lists).length % colors.length], items: [] }; mac.S.rem.sel = id; mac.render('reminders'); }
    },
    key: (mac, key, event, element) => { if (event.key === 'Enter') { event.preventDefault(); DM.apps.reminders.add(mac, mac.S.rem.sel, element.value); const input = mac.win('reminders').el.querySelector('[data-k="reminders.new"]'); if (input) input.focus({ preventScroll: true }); } }
  };

  /* ================= Music ================= */
  DM.apps.music = {
    name: 'Music', w: 900, h: 560,
    title: mac => mac.S.music.list === 'library' ? 'Library' : mac.S.music.playlists[mac.S.music.list].name,
    tools: () => `<input class="dm-search" placeholder="Search" data-k="music.q">`,
    menus: () => ({ extra: { Controls: [['Play / Pause', 'music.toggle', '', 'Space'], ['Next', 'music.next', '', '⌘→'], ['Previous', 'music.prev', '', '⌘←']] } }),
    render(mac) {
      const music = mac.S.music;
      const current = music.tracks[music.playing];
      const shownIds = music.list === 'library' ? music.tracks.map(track => track.id) : music.playlists[music.list].ids;
      const query = (music.q || '').toLowerCase();
      const shown = shownIds.map(id => music.tracks.find(track => track.id === id)).filter(track => track && (!query || (track.title + track.artist).toLowerCase().includes(query)));
      const side = `<div class="dm-side"><h6>Library</h6><button class="dm-row${music.list === 'library' ? ' on' : ''}" data-act="music.list" data-arg="library">🎵 Songs<span class="n">${music.tracks.length}</span></button><h6>Playlists</h6>` +
        Object.entries(music.playlists).map(([id, playlist]) => `<button class="dm-row${music.list === id ? ' on' : ''}" data-act="music.list" data-arg="${id}">≡ ${esc(playlist.name)}<span class="n">${playlist.ids.length}</span></button>`).join('') + '</div>';
      const rows = shown.map((track, index) => `<button class="dm-track${track === current ? ' on' : ''}${track.fresh ? ' new' : ''}" data-act="music.play" data-arg="${track.id}"><span>${track === current && music.on ? '<span class="dm-eq"><i></i><i></i><i></i></span>' : index + 1}</span><span>${esc(track.title)}</span><span style="color:#8e8a96">${esc(track.artist)}</span><span style="color:#8e8a96;text-align:right">${track.time}</span></button>`).join('') || '<div class="dm-empty" style="padding:60px">No songs here yet</div>';
      return side + `<div class="dm-music"><div class="dm-tracks" data-scroll="tracks">${rows}</div><div class="dm-player"><span class="dm-art" style="background:linear-gradient(135deg,hsl(${current.hue} 70% 60%),hsl(${(current.hue + 70) % 360} 70% 45%))"></span><div style="min-width:150px"><b style="display:block">${esc(current.title)}</b><span style="color:#8e8a96;font-size:12px">${esc(current.artist)}</span></div>` +
        tbtn('music.prev', G.prev, 'Previous') + `<button class="dm-tbtn" data-act="music.toggle" title="Play">${music.on ? icon('pause') : icon('play')}</button>` + tbtn('music.next', G.next, 'Next') +
        `<div class="dm-prog"><i style="width:${music.t}%"></i></div><input type="range" min="0" max="100" value="${mac.S.volume}" data-k="cc.volume" style="width:90px;accent-color:#fa2d55"></div></div>`;
    },
    tick(mac) {
      const music = mac.S.music;
      clearInterval(mac.musicTimer);
      if (!music.on) return;
      mac.musicTimer = setInterval(() => {
        if (mac.S.music !== music || !music.on) { clearInterval(mac.musicTimer); return; }
        music.t += 1.2;
        if (music.t >= 100) { music.t = 0; music.playing = (music.playing + 1) % music.tracks.length; mac.render('music'); return; }
        const bar = mac.win('music') && mac.win('music').el.querySelector('.dm-prog i');
        if (bar) bar.style.width = music.t + '%';
      }, 1000);
    },
    act: {
      toggle: mac => { const music = mac.S.music; music.on = !music.on; DM.apps.music.tick(mac); mac.render('music'); if (music.on && !mac.win('music')) mac.notify('music', music.tracks[music.playing].title, music.tracks[music.playing].artist); },
      play: (mac, id) => { const music = mac.S.music; music.playing = music.tracks.findIndex(track => track.id === id); music.t = 0; music.on = true; DM.apps.music.tick(mac); mac.render('music'); },
      next: mac => { const music = mac.S.music; music.playing = (music.playing + 1) % music.tracks.length; music.t = 0; mac.render('music'); },
      prev: mac => { const music = mac.S.music; music.playing = (music.playing + music.tracks.length - 1) % music.tracks.length; music.t = 0; mac.render('music'); },
      list: (mac, id) => { mac.S.music.list = id; mac.render('music'); }
    },
    input: (mac, key, value) => { mac.S.music.q = value; mac.render('music'); },
    closing: mac => { clearInterval(mac.musicTimer); mac.S.music.on = false; }
  };

  /* ================= Sheets (a small spreadsheet that really adds up) ================= */
  const sheetColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const sheetRows = 60;
  function cellValue(cells, ref, depth) {
    const raw = cells[ref];
    if (raw == null || raw === '') return '';
    if (String(raw)[0] !== '=') return raw;
    if ((depth || 0) > 20) return '#LOOP';
    try {
      const numberOf = cell => { const value = parseFloat(cellValue(cells, cell, (depth || 0) + 1)); return isNaN(value) ? 0 : value; };
      const range = (from, to) => {
        const fromColumn = sheetColumns.indexOf(from[0]), toColumn = sheetColumns.indexOf(to[0]);
        const fromRow = +from.slice(1), toRow = +to.slice(1);
        const values = [];
        for (let column = Math.min(fromColumn, toColumn); column <= Math.max(fromColumn, toColumn); column++)
          for (let row = Math.min(fromRow, toRow); row <= Math.max(fromRow, toRow); row++) {
            const value = cellValue(cells, sheetColumns[column] + row, (depth || 0) + 1);
            if (value !== '' && !isNaN(parseFloat(value))) values.push(parseFloat(value));
          }
        return values;
      };
      let formula = String(raw).slice(1).toUpperCase();
      formula = formula.replace(/(SUM|AVERAGE|MIN|MAX|COUNT)\(([A-G]\d+):([A-G]\d+)\)/g, (unused, name, from, to) => {
        const values = range(from, to);
        if (name === 'SUM') return values.reduce((sum, value) => sum + value, 0);
        if (name === 'AVERAGE') return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
        if (name === 'MIN') return values.length ? Math.min(...values) : 0;
        if (name === 'MAX') return values.length ? Math.max(...values) : 0;
        return values.length;
      });
      formula = formula.replace(/[A-G]\d+/g, cell => numberOf(cell));
      if (!/^[\d+\-*/(). ]+$/.test(formula)) return '#ERROR';
      const result = Function('"use strict";return (' + formula + ')')();
      return isFinite(result) ? Math.round(result * 100) / 100 : '#DIV/0';
    } catch (error) { return '#ERROR'; }
  }
  DM.cellValue = cellValue;
  const showCell = value => typeof value === 'number' || (value !== '' && !isNaN(value) && /^-?\d+(\.\d+)?$/.test(String(value))) ? Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 }) : value;
  DM.apps.sheets = {
    name: 'Sheets', w: 960, h: 600,
    title: mac => mac.S.sheets.name + '.xlsx',
    tools: () => tbtn('sheets.bold', G.bold, 'Bold') + tbtn('sheets.autosum', G.sum, 'AutoSum') + tbtn('sheets.chart', G.chart, 'Chart') + tbtn('sheets.clear', G.trash, 'Clear cell'),
    menus: () => ({ extra: { Insert: [['AutoSum', 'sheets.autosum'], ['Chart', 'sheets.chart'], ['Clear Cell', 'sheets.clear']] } }),
    gridHtml(mac) {
      const sheet = mac.S.sheets;
      let html = '<table class="dm-grid"><tr><th class="rh"></th>' + sheetColumns.map(column => `<th style="width:${column === 'A' ? 190 : 130}px">${column}</th>`).join('') + '</tr>';
      for (let row = 1; row <= sheetRows; row++) {
        html += `<tr><td class="rh">${row}</td>` + sheetColumns.map(column => {
          const ref = column + row;
          const value = cellValue(sheet.cells, ref);
          const numeric = value !== '' && !isNaN(parseFloat(value)) && isFinite(value);
          return `<td class="${sheet.sel === ref ? 'sel ' : ''}${numeric ? 'num ' : ''}${sheet.bold[ref] ? 'head ' : ''}${sheet.flash && sheet.flash[ref] ? 'flash' : ''}" data-act="sheets.sel" data-arg="${ref}" data-dact="sheets.edit">${esc(numeric ? (sheet.money && sheet.money[column] ? DM.money(Number(value)) : showCell(value)) : value)}</td>`;
        }).join('') + '</tr>';
      }
      return html + '</table>';
    },
    chartHtml(mac) {
      const sheet = mac.S.sheets;
      if (!sheet.chart) return '';
      const column = sheet.chartColumn || 'B';
      const values = [];
      for (let row = 2; row <= sheetRows; row++) { const value = parseFloat(cellValue(sheet.cells, column + row)); const label = cellValue(sheet.cells, 'A' + row); if (!isNaN(value) && !/total/i.test(label)) values.push(value); }
      const biggest = Math.max(1, ...values);
      return `<div class="dm-chart"><h4>${esc(sheet.chartTitle || 'Chart')}</h4><div class="dm-bars">${values.map(value => `<i style="height:${(value / biggest * 100).toFixed(1)}%"></i>`).join('')}</div></div>`;
    },
    render(mac) {
      const sheet = mac.S.sheets;
      const raw = sheet.cells[sheet.sel] || '';
      return `<div class="dm-sheet"><div class="dm-fx"><b>${sheet.sel}</b><span style="color:#aaa;font-style:italic">fx</span><input data-k="sheets.fx" value="${esc(raw)}" placeholder="Type a value or a formula like =SUM(B2:B5)"></div><div class="dm-gridwrap" data-scroll="grid">${this.gridHtml(mac)}${this.chartHtml(mac)}</div></div>`;
    },
    after(mac) { mac.S.sheets.flash = null; },
    set(mac, ref, value, options) {
      const sheet = mac.S.sheets;
      sheet.cells[ref] = value;
      if (options && options.flash) { sheet.flash = sheet.flash || {}; sheet.flash[ref] = 1; }
      if (options && options.bold) sheet.bold[ref] = 1;
    },
    act: {
      sel: (mac, ref) => { mac.S.sheets.sel = ref; mac.render('sheets'); const input = mac.win('sheets').el.querySelector('[data-k="sheets.fx"]'); if (input && mac.isFocused) input.focus({ preventScroll: true }); },
      edit: (mac, ref) => DM.apps.sheets.act.sel(mac, ref),
      bold: mac => { const sheet = mac.S.sheets; sheet.bold[sheet.sel] = sheet.bold[sheet.sel] ? 0 : 1; mac.render('sheets'); },
      clear: mac => { delete mac.S.sheets.cells[mac.S.sheets.sel]; mac.render('sheets'); },
      autosum: mac => {
        const sheet = mac.S.sheets;
        const column = sheet.sel[0], row = +sheet.sel.slice(1);
        let top = row - 1;
        while (top > 1 && sheet.cells[column + (top - 1)] !== undefined && !isNaN(parseFloat(cellValue(sheet.cells, column + (top - 1))))) top--;
        if (top >= row) return;
        sheet.cells[sheet.sel] = `=SUM(${column}${top}:${column}${row - 1})`;
        mac.render('sheets');
      },
      chart: mac => { const sheet = mac.S.sheets; sheet.chart = !sheet.chart; sheet.chartColumn = sheet.chartColumn || (sheet.sel[0] === 'A' ? 'B' : sheet.sel[0]); mac.render('sheets'); }
    },
    input: (mac, key, value) => { const sheet = mac.S.sheets; sheet.cells[sheet.sel] = value; mac.patch('sheets', '.dm-gridwrap', DM.apps.sheets.gridHtml(mac) + DM.apps.sheets.chartHtml(mac)); },
    key: (mac, key, event) => {
      if (event.key !== 'Enter' && event.key !== 'Tab') return;
      event.preventDefault();
      const sheet = mac.S.sheets;
      const column = sheet.sel[0], row = +sheet.sel.slice(1);
      sheet.sel = event.key === 'Tab' ? sheetColumns[Math.min(sheetColumns.indexOf(column) + 1, sheetColumns.length - 1)] + row : column + Math.min(row + 1, sheetRows);
      mac.render('sheets');
      const input = mac.win('sheets').el.querySelector('[data-k="sheets.fx"]');
      if (input) input.focus({ preventScroll: true });
    }
  };

  /* ================= Photos ================= */
  DM.apps.photos = {
    name: 'Photos', w: 900, h: 580,
    title: mac => ({ all: 'Library', fav: 'Favorites', shots: 'Screenshots' })[mac.S.photos.filter],
    tools: () => tbtn('photos.fav', G.heart, 'Favorite') + tbtn('photos.del', G.trash, 'Delete') + tbtn('photos.shot', G.plus, 'Take a screenshot'),
    render(mac) {
      const photos = mac.S.photos;
      const shown = photos.items.filter(item => photos.filter === 'all' || (photos.filter === 'fav' ? item.fav : item.shot));
      const side = `<div class="dm-side"><h6>Photos</h6>` + [['all', '🖼 Library'], ['fav', '♡ Favorites'], ['shots', '📸 Screenshots']].map(([id, name]) => `<button class="dm-row${photos.filter === id ? ' on' : ''}" data-act="photos.filter" data-arg="${id}">${name}</button>`).join('') + '</div>';
      const grid = `<div class="dm-photos" data-scroll="photos">${shown.map(item => `<button class="dm-ph${photos.sel === item.id ? ' sel' : ''}" data-act="photos.sel" data-arg="${item.id}" data-dact="photos.big" style="background:linear-gradient(135deg,hsl(${item.hue} 65% 62%),hsl(${item.hue2} 65% 42%))">${item.shot ? '<span style="position:absolute;left:8px;top:8px;right:8px;height:6px;border-radius:3px;background:rgba(255,255,255,.7)"></span>' : ''}${item.fav ? '<span class="heart">♥</span>' : ''}</button>`).join('') || '<div class="dm-empty" style="grid-column:1/-1;padding:80px">Nothing here yet</div>'}</div>`;
      const big = photos.big ? (() => { const item = photos.items.find(entry => entry.id === photos.big); return item ? `<div class="dm-phbig"><div style="background:linear-gradient(135deg,hsl(${item.hue} 65% 62%),hsl(${item.hue2} 65% 42%));display:grid;place-items:center;color:#fff;font-size:22px">${esc(item.name)}</div><button class="dm-tbtn" style="position:absolute;left:14px;top:14px;color:#fff" data-act="photos.closeBig">${G.x}</button><button class="dm-tbtn" style="position:absolute;left:14px;top:50%;color:#fff" data-act="photos.step" data-arg="-1">${G.back}</button><button class="dm-tbtn" style="position:absolute;right:14px;top:50%;color:#fff" data-act="photos.step" data-arg="1">${G.fwd}</button><button class="dm-tbtn" style="position:absolute;right:14px;top:14px;color:#fff" data-act="photos.fav">${item.fav ? '♥' : '♡'}</button></div>` : ''; })() : '';
      return side + `<div style="flex:1;position:relative;display:flex;min-width:0">${grid}${big}</div>`;
    },
    act: {
      filter: (mac, id) => { mac.S.photos.filter = id; mac.render('photos'); },
      sel: (mac, id) => { mac.S.photos.sel = id; mac.render('photos'); },
      big: (mac, id) => { mac.S.photos.big = id; mac.render('photos'); },
      closeBig: mac => { mac.S.photos.big = null; mac.render('photos'); },
      step: (mac, step) => { const photos = mac.S.photos; const index = photos.items.findIndex(item => item.id === photos.big); const next = photos.items[(index + Number(step) + photos.items.length) % photos.items.length]; photos.big = next.id; photos.sel = next.id; mac.render('photos'); },
      fav: mac => { const photos = mac.S.photos; const item = photos.items.find(entry => entry.id === (photos.big || photos.sel)); if (item) { item.fav = !item.fav; mac.render('photos'); } },
      del: mac => { const photos = mac.S.photos; photos.items = photos.items.filter(item => item.id !== photos.sel); photos.sel = null; photos.big = null; mac.render('photos'); },
      shot: mac => { mac.flash(); const hue = Math.floor(Math.random() * 360); mac.S.photos.items.unshift({ id: DM.uid('p'), hue, hue2: (hue + 40) % 360, shot: true, name: 'Screenshot' }); mac.render('photos'); mac.notify('photos', 'Screenshot saved', 'It’s in Photos → Screenshots.'); }
    }
  };

  /* ================= System Settings ================= */
  const settingsPanes = [['wifi', '📶', 'Wi-Fi'], ['bluetooth', '🔵', 'Bluetooth'], ['appearance', '🎨', 'Appearance'], ['wallpaper', '🖼', 'Wallpaper'], ['displays', '🖥', 'Displays'], ['sound', '🔊', 'Sound'], ['focus', '🌙', 'Focus'], ['dottie', '✦', 'Dottie']];
  DM.apps.settings = {
    name: 'System Settings', w: 820, h: 560,
    title: mac => (settingsPanes.find(pane => pane[0] === mac.S.settings.pane) || [, , 'Settings'])[2],
    render(mac) {
      const S = mac.S, pane = S.settings.pane;
      const row = (label, control) => `<div class="dm-srow"><span>${label}</span>${control}</div>`;
      const sw = key => `<button class="dm-switch${S[key] ? ' on' : ''}" data-act="mac.toggle" data-arg="${key}"></button>`;
      const side = '<div class="dm-side" style="width:220px"><div style="display:flex;gap:10px;align-items:center;padding:10px 8px 14px"><span class="dm-av" style="background:linear-gradient(135deg,#f6c768,#ea7fa6,#9a6bff)">Y</span><div><b>You</b><br><span style="font-size:11.5px;color:#8e8a96">Pretend Account</span></div></div>' +
        settingsPanes.map(([id, glyph, name]) => `<button class="dm-row${pane === id ? ' on' : ''}" data-act="settings.pane" data-arg="${id}"><span style="width:20px;text-align:center">${glyph}</span>${name}</button>`).join('') + '</div>';
      let body = '';
      if (pane === 'wifi') body = `<div class="dm-card">${row('Wi-Fi', sw('wifi'))}${S.wifi ? ['Home', 'Coffee Shop', 'Library Guest'].map(name => row((name === S.wifiName ? '✓ ' : '') + name, `<button class="dm-tbtn" style="margin-left:auto" data-act="mac.wifi" data-arg="${name}">${name === S.wifiName ? 'Connected' : 'Connect'}</button>`)).join('') : ''}</div>`;
      if (pane === 'bluetooth') body = `<div class="dm-card">${row('Bluetooth', sw('bt'))}${S.bt ? row('🎧 Earbuds', '<span style="margin-left:auto;color:#8e8a96">Connected</span>') + row('⌨️ Keyboard', '<span style="margin-left:auto;color:#8e8a96">Connected</span>') : ''}</div>`;
      if (pane === 'appearance') body = `<div class="dm-card">${row('Dark Mode', sw('dark'))}${row('AirDrop for everyone', sw('airdrop'))}</div><p style="color:#8e8a96;font-size:12.5px">Dark mode on this Mac darkens the windows. Dottie's notch stays black either way.</p>`;
      if (pane === 'wallpaper') body = `<div class="dm-card"><div class="dm-walls">${DM.walls.map(wall => `<button class="${S.wall === wall ? 'on' : ''}" data-act="settings.wall" data-arg="${wall}"><span class="dm-wall" data-w="${wall}" style="position:absolute;inset:0"></span></button>`).join('')}</div></div>`;
      if (pane === 'displays') body = `<div class="dm-card">${row('Brightness', `<input type="range" min="20" max="100" value="${S.bright}" data-k="cc.bright" style="margin-left:auto;width:220px">`)}${row('Night Shift', sw('nightShift'))}</div>`;
      if (pane === 'sound') body = `<div class="dm-card">${row('Output volume', `<input type="range" min="0" max="100" value="${S.volume}" data-k="cc.volume" style="margin-left:auto;width:220px">`)}${row('Play sound on startup', sw('startupSound'))}</div>`;
      if (pane === 'focus') body = `<div class="dm-card">${row('Do Not Disturb', sw('dnd'))}</div><p style="color:#8e8a96;font-size:12.5px">With Do Not Disturb on, notifications on this Mac stay quiet.</p>`;
      if (pane === 'dottie') body = `<div class="dm-card">${row('Talk shortcut', '<span style="margin-left:auto"><span class="dm-kbd">⌃</span> <span class="dm-kbd">⌥</span></span>')}${row('Voice', '<span style="margin-left:auto;color:#8e8a96">Bella</span>')}${row('Speak out loud', sw('dottieVoice'))}</div><p style="color:#8e8a96;font-size:12.5px">The real Dottie has a lot more in here: personalities, five voices, helpers, and your phone.</p>`;
      return side + `<div class="dm-set" data-scroll="set"><h2>${(settingsPanes.find(entry => entry[0] === pane) || [, , ''])[2]}</h2>${body}</div>`;
    },
    act: {
      pane: (mac, id) => { mac.S.settings.pane = id; mac.render('settings'); },
      wall: (mac, wall) => { mac.S.wall = wall; mac.renderAll(); }
    }
  };

  /* ================= Meet (a video call) ================= */
  DM.meetScript = [
    ['Priya', 'Okay, last thing: the launch review moves to Thursday at 2.'],
    ['Sam', 'Works for me. I will send the Q3 deck to Leo by Friday.'],
    ['Leo', 'And I will book the venue for the launch party.'],
    ['Priya', 'Can someone check the budget numbers before Thursday?'],
    ['You', 'I will do the budget.'],
    ['Priya', 'Great, thanks everyone. Talk soon!']
  ];
  const people = [['You', '#3b82f6'], ['Priya', '#8b5cf6'], ['Sam', '#f97316'], ['Leo', '#10b981']];
  DM.apps.meet = {
    name: 'Meet', w: 860, h: 560,
    title: mac => mac.S.meet.title,
    render(mac) {
      const meet = mac.S.meet;
      const line = DM.meetScript[meet.line % DM.meetScript.length];
      return `<div class="dm-meet"><div class="dm-tiles">${people.map(([name, color]) => `<div class="dm-tile2${!meet.ended && line[0] === name ? ' talk' : ''}"><span class="dm-av" style="background:${color}">${name[0]}</span><span>${name}${name === 'You' && meet.muted ? ' 🔇' : ''}</span>${name === 'You' && !meet.cam ? '<div style="position:absolute;inset:0;background:#1b1920;display:grid;place-items:center;color:#777">Camera off</div>' : ''}</div>`).join('')}</div>` +
        `<div class="dm-capt">${meet.ended ? '' : `<b>${esc(line[0])}:</b> ${esc(line[1])}`}</div><div class="dm-meetbar"><button data-act="meet.mute" style="${meet.muted ? 'background:#ef4444' : ''}">${G.mic}</button><button data-act="meet.cam" style="${meet.cam ? '' : 'background:#ef4444'}">${G.cam}</button><button class="end" data-act="meet.end">${G.phone}</button></div>` +
        (meet.ended ? `<div class="dm-ended"><div style="text-align:center">Call ended<br><button class="dm-tbtn pri" style="margin-top:12px" data-act="meet.rejoin">Rejoin</button></div></div>` : '') + '</div>';
    },
    init(mac, win) {
      if (mac.meetDriven) return;
      clearInterval(mac.meetTimer);
      mac.meetTimer = setInterval(() => { if (!mac.win('meet')) { clearInterval(mac.meetTimer); return; } if (mac.S.meet.ended || mac.meetDriven) return; mac.S.meet.line++; mac.render('meet'); }, 3200);
    },
    closing: mac => clearInterval(mac.meetTimer),
    act: {
      mute: mac => { mac.S.meet.muted = !mac.S.meet.muted; mac.render('meet'); },
      cam: mac => { mac.S.meet.cam = !mac.S.meet.cam; mac.render('meet'); },
      end: mac => { mac.S.meet.ended = true; mac.render('meet'); },
      rejoin: mac => { mac.S.meet.ended = false; mac.S.meet.line = 0; mac.render('meet'); }
    }
  };

  /* ================= Dottie (her own little app) ================= */
  DM.apps.dottie = {
    name: 'Dottie', w: 560, h: 470,
    init: (mac, win, view) => { win.view = { page: view || 'home' }; },
    reopen: (mac, win, view) => { win.view.page = view || 'home'; },
    title: (mac, win) => win.view.page === 'about' ? 'About This Mac' : 'Dottie',
    render(mac, win) {
      if (win.view.page === 'about') {
        return `<div class="dm-about"><div style="width:96px;height:96px">${DM.icon('dottie')}</div><h3>Dottie Mac</h3><div style="color:#77727f">A pretend Mac, built for a website</div>` +
          `<div style="display:grid;grid-template-columns:auto auto;gap:4px 14px;font-size:12.5px;margin-top:8px;text-align:left"><b>Chip</b><span>Your browser</span><b>Memory</b><span>Whatever your tab gets</span><b>Apps</b><span>${Object.keys(DM.apps).length - 1}, every button works</span><b>Helper</b><span>Dottie, in the notch</span></div>` +
          `<button class="dm-tbtn pri" style="margin-top:12px" data-act="mac.getDottie">Get Dottie for your real Mac</button></div>`;
      }
      return `<div class="dm-about"><div class="dm-notch" style="position:relative;left:auto;top:auto;transform:none;width:150px;height:44px;border-radius:22px"><i class="dm-eye"></i><i class="dm-eye"></i></div><h3>Hi, I'm Dottie</h3>` +
        `<div style="color:#5b5566;max-width:380px">I live in the notch. Hold <span class="dm-kbd">⌃</span> <span class="dm-kbd">⌥</span> and ask me for something, and I'll do it on this Mac.</div>` +
        `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px"><button class="dm-tbtn pri" data-act="dottie.phrases">What can I say?</button><button class="dm-tbtn" style="background:#ece8f3" data-act="dottie.teach">Teach me something</button><button class="dm-tbtn" style="background:#ece8f3" data-act="mac.getDottie">Get the real me</button></div></div>`;
    },
    act: {
      phrases: mac => mac.showPhrases && mac.showPhrases(true, true),
      teach: mac => { const learn = document.getElementById('learn'); if (learn) learn.scrollIntoView({ behavior: 'smooth' }); }
    }
  };
})();
