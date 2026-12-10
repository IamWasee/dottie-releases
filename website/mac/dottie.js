/* Dottie on the website Mac: her cursor (it follows yours), her voice (pre-recorded with Kokoro, voice Bella),
   holding Control+Option to talk to her, the six demos, and "watch me", which records what you do and replays it.
   Hearing: the browser's own speech recognition turns your words into text, and an on-page matcher (route) picks what
   to do. The matcher is the one swappable piece: an on-device model build can replace route() without touching the rest. */
(function () {
  'use strict';
  const DM = window.DM;
  const LINES = window.DM_LINES || {};
  const STOP = { stopped: true };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const esc = DM.esc;
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem(key); return value == null ? fallback : JSON.parse(value); } catch (error) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (error) { return false; } }
  };
  const pointer = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', event => { pointer.x = event.clientX; pointer.y = event.clientY; }, { passive: true });
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- her voice ---------------- */
  let soundOn = storage.get('dottie-mac-sound', true);
  const lineText = id => { const value = LINES[id]; return Array.isArray(value) ? value[0] : (value || ''); };
  let currentAudio = null;
  function playLine(id) {
    const text = lineText(id);
    const estimate = Math.max(1400, text.length * 62);
    if (!soundOn || !LINES[id]) return sleep(estimate);
    return new Promise(resolve => {
      try {
        if (currentAudio) { currentAudio.pause(); currentAudio = null; }
        const audio = new Audio('mac/voice/' + id + '.mp3');
        currentAudio = audio;
        let finished = false;
        const done = () => { if (!finished) { finished = true; resolve(); } };
        audio.addEventListener('ended', done);
        audio.addEventListener('error', () => setTimeout(done, estimate));
        const playing = audio.play();
        if (playing && playing.catch) playing.catch(() => setTimeout(done, estimate));
        setTimeout(done, estimate + 4000);
      } catch (error) { setTimeout(resolve, estimate); }
    });
  }

  /* ---------------- her cursor ---------------- */
  let arrowCount = 0;
  const ARROW = () => window.DOTTIE_POINTER_SVG ? window.DOTTIE_POINTER_SVG('dmcg' + (arrowCount++)) : '';
  class Cursor {
    constructor(mac, options) {
      options = options || {};
      this.mac = mac;
      this.el = document.createElement('div');
      this.el.className = 'dm-cur' + (options.dot ? ' dot' : '');
      if (options.color) this.el.style.setProperty('--c', options.color);
      this.el.innerHTML = ARROW() + '<span class="lbl"></span>';
      this.labelEl = this.el.querySelector('.lbl');
      mac.screen.appendChild(this.el);
      this.x = options.x != null ? options.x : 720; this.y = options.y != null ? options.y : 450;
      this.follow = false;
      this.flying = false;
      this.set(this.x, this.y);
    }
    set(x, y) { this.x = x; this.y = y; this.el.style.transform = `translate(${x}px,${y}px)`; this.el.classList.toggle('left', x > 1180); }
    label(text) { if (text) { this.labelEl.textContent = text; this.el.classList.add('talk'); } else this.el.classList.remove('talk'); }
    fly(x, y, duration) {
      duration = reduceMotion ? 1 : (duration == null ? 420 : duration);
      const fromX = this.x, fromY = this.y;
      const distance = Math.hypot(x - fromX, y - fromY);
      const lift = Math.min(70, distance * 0.18);
      this.flying = true;
      return new Promise(resolve => {
        const start = performance.now();
        const step = now => {
          const progress = Math.min(1, (now - start) / Math.max(1, duration));
          const eased = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          this.set(fromX + (x - fromX) * eased, fromY + (y - fromY) * eased - Math.sin(progress * Math.PI) * lift);
          if (progress < 1) requestAnimationFrame(step); else { this.flying = false; resolve(); }
        };
        requestAnimationFrame(step);
      });
    }
    press() { this.el.classList.add('press'); setTimeout(() => this.el.classList.remove('press'), 140); }
    remove() { this.el.remove(); }
  }

  /* one animation loop for every Mac: the main cursor trails the visitor's own cursor */
  const controllers = [];
  function frame() {
    controllers.forEach(controller => {
      const cursor = controller.cursor;
      if (!cursor) return;
      if (cursor.flying || !cursor.follow) { cursor.el.style.opacity = ''; return; }
      const box = controller.mac.viewport.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const inside = pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom;
      // Outside the Mac the page-wide cursor (js/cursor.js) is Dottie, so this one steps aside
      // and comes back at the visitor's pointer when they move into the Mac again.
      if (!inside) { cursor.el.style.opacity = '0'; controller.wasOutside = true; return; }
      const spot = controller.mac.local(pointer.x, pointer.y);
      const targetX = DM.clamp(spot.x + 20, 0, 1420), targetY = DM.clamp(spot.y + 14, 0, 880);
      if (controller.wasOutside) { controller.wasOutside = false; cursor.set(targetX, targetY); cursor.el.style.opacity = ''; }
      else cursor.set(cursor.x + (targetX - cursor.x) * 0.16, cursor.y + (targetY - cursor.y) * 0.16);
      if (!controller.greeted) { controller.greeted = true; if (document.querySelector('.dt-cur')) return; cursor.label('Hi, I’m Dottie. I follow you around.'); setTimeout(() => { if (!controller.busy) cursor.label(''); }, 2600); }
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------------- what she understands ---------------- */
  const appWords = [
    ['finder', /\bfinder|files?\b|folders?/], ['mail', /\bmail|e-?mails?|inbox/], ['messages', /\bmessages?|texts?|imessage|chats?/], ['notes', /\bnotes?\b|notepad/],
    ['calendar', /\bcalendar|schedule|agenda/], ['reminders', /\breminders?|to-?dos?|to do list/], ['music', /\bmusic|songs?|spotify|playlist/], ['sheets', /\bsheets?|spreadsheets?|excel|numbers app/],
    ['photos', /\bphotos?|pictures?|gallery/], ['meet', /\bmeet\b|video call|zoom|facetime/], ['settings', /\bsettings|preferences|system/], ['dottie', /\bdottie app|your app|your home/]
  ];
  const appFrom = text => { const found = appWords.find(([, pattern]) => pattern.test(text)); return found ? found[0] : null; };
  const sections = [
    [/what (can )?you do|features|what she does|abilities|skills/, 'features', 'sec_features'], [/helpers?|dots\b/, 'helpers', 'sec_helpers'], [/privacy|private|trust|safe|secure/, 'privacy', 'sec_privacy'],
    [/plans?|pricing|price|cost/, '.plans', 'sec_plans'], [/questions|faq/, 'faq', 'sec_faq'], [/learn|teach/, 'learn', 'sec_learn'], [/(the )?mac\b|demo/, 'demo', 'sec_demo'], [/top|start|beginning|home page/, 'top', 'sec_top']
  ];
  function scrollToSection(target) {
    const element = target[0] === '.' ? document.querySelector(target) : document.getElementById(target);
    if (element) element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    else if (target === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const normalize = text => String(text || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

  /* returns { line, demos?: n, mac?: fn(controller), page?: fn() } or the fallback */
  function route(rawText, jobs) {
    const text = normalize(rawText);
    if (!text) return { line: 'nohear' };
    const has = pattern => pattern.test(text);
    if (has(/^(stop|cancel|never ?mind|wait stop|halt)\b/)) return { line: 'stop', mac: controller => controller.stop() };
    if (has(/\bwatch me\b|\blearn (this|from me)\b|\bteach you\b|\bi ll show you\b|\blet me show you\b/)) return { line: 'watch_start', learn: controller => controller.startWatch() };
    if (has(/^(done|im done|i am done|finished|thats it|stop watching|all done)\b/)) return { learn: controller => controller.stopWatch(true) };
    const jobMatch = (jobs || []).find(job => { const name = normalize(job.name); return name && (text === name || text.includes(name) || text.replace(/^(do|run|repeat|play|redo|again)( the| my)? /, '') === name); });
    if (jobMatch) return { line: 'job_run', learn: controller => controller.runJob(jobMatch) };
    if (has(/^(do|run|repeat|redo) (the |my )?(job|task)\b/)) return { line: 'job_none' };
    if (has(/invoice|bills? (in)?to|into a spreadsheet|spreadsheet/)) return { demos: 1 };
    if (has(/redesign|reply to sam|q3 deck|the deck/) && !has(/phone/)) return { demos: 2 };
    if (has(/tokyo|japan|trip|vacation|holiday|five dots|5 dots/)) return { demos: 3 };
    if (has(/phone|text you|from my phone|iphone/)) return { demos: 4 };
    if (has(/meeting|call (just )?ended|the call|minutes/)) return { demos: 5 };
    if (has(/desktop|clean ?up|tidy|messy|organi[sz]e|sort (my )?files/)) return { demos: 6 };
    if (has(/\b(show me|take me to|go to|scroll to|where (is|are))\b/)) {
      const section = sections.find(([pattern]) => pattern.test(text));
      if (section) return { line: section[2], page: () => scrollToSection(section[1]) };
    }
    if (has(/download|get you|install|sign ?up|waitlist|wait list|beta|join|buy/)) return { line: 'get', page: () => scrollToSection('.final') };
    if (has(/how much|price|pricing|cost|free\b/)) return { line: 'price', page: () => scrollToSection('.plans') };
    if (has(/privacy|private|spy|watching my screen|my data/)) return { line: 'privacy', page: () => scrollToSection('privacy') };
    if (has(/close (everything|all)|close all (the )?windows|clean (the )?screen/)) return { line: 'closeall', mac: controller => controller.mac.wins.slice().forEach(win => controller.mac.close(win)) };
    const app = appFrom(text);
    if (app && has(/^(close|quit|exit|kill)\b/)) return { line: 'close', mac: controller => controller.mac.close(app) };
    if (app && has(/\b(open|launch|start|show|bring up|pull up|go to|switch to)\b/)) return { line: 'open_' + app, mac: controller => controller.botOpen(app) };
    if (has(/wallpaper|background/)) return { line: 'wallpaper', mac: controller => controller.mac.run('desk.wallpaper', '') };
    if (has(/dark mode|dark theme|night mode/)) return { line: 'dark', mac: controller => { if (!controller.mac.S.dark) controller.mac.run('mac.toggle', 'dark'); } };
    if (has(/light mode|light theme/)) return { line: 'light', mac: controller => { if (controller.mac.S.dark) controller.mac.run('mac.toggle', 'dark'); } };
    if (has(/brighter|brightness up|more bright/)) return { line: 'brighter', mac: controller => controller.setLevel('bright', 25) };
    if (has(/dimmer|darker|brightness down|less bright/)) return { line: 'dimmer', mac: controller => controller.setLevel('bright', -25) };
    if (has(/louder|volume up|turn it up/)) return { line: 'louder', mac: controller => controller.setLevel('volume', 20) };
    if (has(/quieter|volume down|turn it down|mute/)) return { line: 'quieter', mac: controller => controller.setLevel('volume', -20) };
    if (has(/next (song|track)|skip/)) return { line: 'music_next', mac: controller => { controller.mac.open('music'); controller.mac.run('music.next', ''); } };
    if (has(/pause|stop (the )?music/)) return { line: 'music_off', mac: controller => { if (controller.mac.S.music.on) controller.mac.run('music.toggle', ''); } };
    if (has(/play|music|song/)) return { line: 'music_on', mac: controller => controller.playMusic() };
    if (has(/new note|take a note|write (a |this )?note|make a note/)) return { line: 'note', mac: controller => controller.botAct('[data-dock="notes"]', () => controller.mac.run('notes.newNote', '')) };
    if (has(/screenshot|screen shot/)) return { line: 'screenshot', mac: controller => { controller.mac.open('photos'); controller.mac.run('photos.shot', ''); } };
    if (has(/spotlight|search/)) return { line: 'spotlight', mac: controller => controller.mac.spotlight(true) };
    if (has(/restart|reboot|reset/)) return { line: 'restart', mac: controller => controller.mac.reset() };
    if (has(/empty (the )?trash/)) return { line: 'trash', mac: controller => controller.mac.emptyTrash() };
    if (has(/sleep|lock (the )?screen/)) return { line: 'sleep', mac: controller => controller.mac.sleep() };
    if (app) return { line: 'open_' + app, mac: controller => controller.botOpen(app) };
    if (has(/^(hi|hello|hey|yo|sup|hiya|howdy|good (morning|afternoon|evening))\b/)) return { line: 'greet' };
    if (has(/how are you|how s it going|how are things|whats up|what s up/)) return { line: 'howareyou' };
    if (has(/what can you do|what do you do|help me|what should i say|what can i say/)) return { line: 'whatcando', ui: controller => controller.showPhrases(true, true) };
    if (has(/who are you|what are you|introduce yourself/)) return { line: 'whoareyou' };
    if (has(/your name|whats your name|what s your name/)) return { line: 'name' };
    if (has(/thank|thanks|thx|cheers/)) return { line: 'thanks' };
    if (has(/joke|funny|make me laugh/)) return { line: 'joke' };
    if (has(/who (made|built|created) you|who is behind/)) return { line: 'maker' };
    if (has(/are you (an? )?(ai|robot|bot|real|human)/)) return { line: has(/real/) ? 'real' : 'areyouai' };
    if (has(/love you|like you|youre (cute|cool|great|amazing)|you are (cute|cool|great|amazing)/)) return { line: 'love' };
    if (has(/^(wow|whoa|cool|nice|awesome|amazing|insane|crazy|sick|holy|damn|no way|wtf)\b/)) return { line: 'wow' };
    if (has(/^(bye|goodbye|see you|later|good night)\b/)) return { line: 'bye' };
    if (has(/can you hear me|are you (there|listening)|testing/)) return { line: 'hear' };
    if (has(/what time|the time|what day/)) return { line: 'time' };
    if (has(/\bhelp\b|how does this work|how do i/)) return { line: 'help' };
    return { line: 'fallback' };
  }
  DM.route = route;

  const phraseGroups = [
    ['Try a job', ['Turn the invoices into a spreadsheet', 'Reply to Sam with the Q3 deck', 'Plan a trip to Tokyo', 'Show me the phone', 'The meeting just ended', 'Clean up my desktop']],
    ['On this Mac', ['Open Notes', 'Play some music', 'Change the wallpaper', 'Turn on dark mode', 'Take a screenshot', 'New note', 'Open Calendar', 'Close everything', 'Restart']],
    ['Teach me', ['Watch me', 'Done']],
    ['Around the page', ['Show me what you can do', 'Show me your helpers', 'Show me privacy', 'Show me the plans', 'How do I get you?']],
    ['Just talk', ['Hello', 'Who are you?', 'How are you?', 'Tell me a joke', 'What can you do?', 'Thank you']]
  ];
  const SpeechRecognizer = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* Ears: the mic is also recorded while the talk keys are held, so when the browser's own speech
     recognition hears nothing (Opera, Brave and Firefox have none that works; Chrome needs Google's
     servers) the clip is turned into words in the browser by Whisper tiny (transformers.js, loaded
     the first time it's needed, about 40 MB, cached by the browser after). */
  const WHISPER_LIBRARY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
  const WHISPER_MODEL = 'Xenova/whisper-tiny.en';
  const Ears = {
    stream: null, recorder: null, chunks: [], pending: false, closeTimer: 0, whisper: null, whisperReady: false,
    webSpeechBroken: !SpeechRecognizer,
    async open() {
      clearTimeout(this.closeTimer);
      if (this.stream && this.stream.active) return this.stream;
      this.pending = true;
      try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      finally { this.pending = false; }
      return this.stream;
    },
    // keep the mic open for a minute after the last hold so the next one starts instantly, then let it go
    closeSoon() { clearTimeout(this.closeTimer); this.closeTimer = setTimeout(() => { if (this.stream) this.stream.getTracks().forEach(track => track.stop()); this.stream = null; }, 60000); },
    async begin(session) {
      this.chunks = []; this.recorder = null;
      if (!navigator.mediaDevices || !window.MediaRecorder) return 'unsupported';
      let stream;
      try { stream = await this.open(); }
      catch (error) { return error && (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') ? 'no-mic' : 'blocked'; }
      if (!session.live) { this.closeSoon(); return 'late'; }
      try {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = event => { if (event.data && event.data.size) this.chunks.push(event.data); };
        recorder.start();
        this.recorder = recorder;
        return 'ok';
      } catch (error) { return 'unsupported'; }
    },
    finish() {
      const recorder = this.recorder;
      this.recorder = null;
      this.closeSoon();
      if (!recorder || recorder.state === 'inactive') return Promise.resolve(null);
      return new Promise(resolve => {
        recorder.onstop = () => resolve(this.chunks.length ? new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' }) : null);
        try { recorder.stop(); } catch (error) { resolve(null); }
      });
    },
    loadWhisper() {
      if (!this.whisper) {
        this.whisper = import(WHISPER_LIBRARY).then(library => {
          library.env.allowLocalModels = false;
          return library.pipeline('automatic-speech-recognition', WHISPER_MODEL, { device: 'wasm', dtype: 'q8' });
        }).then(pipe => { this.whisperReady = true; return pipe; });
        this.whisper.catch(() => { this.whisper = null; });
      }
      return this.whisper;
    },
    async toSamples(blob) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContextClass();
      let decoded;
      try { decoded = await context.decodeAudioData(await blob.arrayBuffer()); } finally { try { context.close(); } catch (error) {} }
      const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * 16000)), 16000);
      const source = offline.createBufferSource();
      source.buffer = decoded; source.connect(offline.destination); source.start();
      return (await offline.startRendering()).getChannelData(0);
    },
    async transcribe(blob) {
      const samples = await this.toSamples(blob);
      let energy = 0;
      for (let index = 0; index < samples.length; index++) energy += samples[index] * samples[index];
      if (samples.length < 16000 * 0.3 || Math.sqrt(energy / samples.length) < 0.004) return '';
      const pipe = await this.loadWhisper();
      const output = await pipe(samples);
      // Whisper writes [BLANK_AUDIO], (music) and the like for silence; those aren't words
      const text = String((output && output.text) || '').replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
      return /[a-z0-9]/i.test(text) ? text : '';
    }
  };

  /* ---------------- the screenshot Dottie texts to the phone ---------------- */
  function screenThumb(mac, width) {
    const wrap = document.createElement('div');
    const height = Math.round(width * 900 / 1440);
    wrap.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;border-radius:10px;margin-top:4px;box-shadow:0 0 0 1px rgba(0,0,0,.1)`;
    const copy = mac.screen.cloneNode(true);
    copy.querySelectorAll('.dm-cur,.dm-card2,.dm-phrases,.dm-ring,.dm-scan,.dm-timer').forEach(element => element.remove());
    copy.removeAttribute('tabindex');
    copy.style.transform = `scale(${width / 1440})`;
    copy.style.pointerEvents = 'none';
    wrap.appendChild(copy);
    return wrap;
  }

  /* ---------------- a run of moves: demos, replays and voice asks ---------------- */
  class Bot {
    constructor(controller, cursor, token) { this.d = controller; this.mac = controller.mac; this.cursor = cursor; this.token = token; }
    check() { if (this.token !== this.d.runId) throw STOP; }
    async wait(ms) { await sleep(ms); this.check(); }
    resolve(target) { return typeof target === 'string' ? this.mac.screen.querySelector(target) : target; }
    async find(target, tries) {
      for (let attempt = 0; attempt < (tries || 50); attempt++) {
        this.check();
        const element = this.resolve(target);
        if (element && element.isConnected && element.getClientRects().length) return element;
        await sleep(50);
      }
      throw new Error('Dottie could not find ' + target);
    }
    reveal(element) {
      const scale = this.mac.scale;
      for (let parent = element.parentElement; parent && parent !== this.mac.screen; parent = parent.parentElement) {
        if (parent.scrollHeight > parent.clientHeight + 2) {
          const style = getComputedStyle(parent);
          if (!/(auto|scroll)/.test(style.overflowY + style.overflow)) continue;
          const elementBox = element.getBoundingClientRect(), parentBox = parent.getBoundingClientRect();
          const stickyHead = parent.querySelector('th') ? 26 * scale : 0;
          if (elementBox.top < parentBox.top + stickyHead) parent.scrollTop -= (parentBox.top + stickyHead - elementBox.top) / scale + 12;
          else if (elementBox.bottom > parentBox.bottom) parent.scrollTop += (elementBox.bottom - parentBox.bottom) / scale + 12;
        }
      }
    }
    pointOf(element) { this.reveal(element); const box = this.mac.rectOf(element); return { x: box.cx, y: box.cy }; }
    client(point) { const box = this.mac.viewport.getBoundingClientRect(); return { clientX: box.left + point.x * this.mac.scale, clientY: box.top + point.y * this.mac.scale }; }
    fire(type, element, point, extra) {
      element.dispatchEvent(new MouseEvent(type, Object.assign({ bubbles: true, cancelable: true, view: window, button: type === 'contextmenu' ? 2 : 0 }, this.client(point), extra || {})));
    }
    async to(target, ms) {
      const point = target && target.x != null ? target : this.pointOf(await this.find(target));
      await this.cursor.fly(point.x, point.y, ms);
      this.check();
      return point;
    }
    async click(target, options) {
      options = options || {};
      const element = await this.find(target);
      const point = this.pointOf(element);
      await this.cursor.fly(point.x, point.y, options.ms == null ? 420 : options.ms);
      this.check();
      this.cursor.press();
      this.mac.ring(point.x, point.y, this.cursor.el.style.getPropertyValue('--c') || null);
      this.fire('click', element, point);
      await this.wait(options.after == null ? 160 : options.after);
      return element;
    }
    async dbl(target, options) {
      options = options || {};
      const element = await this.find(target);
      const point = this.pointOf(element);
      await this.cursor.fly(point.x, point.y, options.ms == null ? 420 : options.ms);
      this.check();
      this.cursor.press(); this.mac.ring(point.x, point.y);
      this.fire('dblclick', element, point); if (element.isConnected) this.fire('click', element, point);
      await this.wait(options.after == null ? 200 : options.after);
    }
    async ctxAt(target, point) {
      const element = target ? await this.find(target) : null;
      const spot = point || this.pointOf(element);
      await this.cursor.fly(spot.x, spot.y, 380);
      this.check();
      const under = element || this.elementAt(spot);
      this.mac.ring(spot.x, spot.y);
      if (under) this.fire('contextmenu', under, spot);
      await this.wait(220);
    }
    elementAt(point) { const client = this.client(point); const element = document.elementFromPoint(client.clientX, client.clientY); return element && this.mac.screen.contains(element) ? element : null; }
    valueOf(element) { return element.isContentEditable ? element.innerText.replace(/\n$/, '') : element.value; }
    setValue(element, value) {
      if (element.isContentEditable) element.innerText = value; else element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      if (element.type === 'range') element.dispatchEvent(new Event('change', { bubbles: true }));
    }
    /* type text into the box that matches selector; re-finds it after every letter, because apps redraw while you type */
    async type(selector, text, perLetter, finalValue) {
      let element = await this.find(selector);
      const point = this.pointOf(element);
      if (Math.hypot(point.x - this.cursor.x, point.y - this.cursor.y) > 30) { await this.cursor.fly(point.x, point.y, 380); this.check(); }
      let current = this.valueOf(element) || '';
      const target = finalValue != null ? finalValue : current + text;
      if (!target.startsWith(current)) { current = ''; this.setValue(element, ''); }
      const delay = perLetter == null ? 34 : perLetter;
      const chunk = delay < 8 ? 4 : 1;
      for (let index = current.length; index < target.length; index += chunk) {
        element = this.resolve(selector) || element;
        this.setValue(element, target.slice(0, Math.min(target.length, index + chunk)));
        if (delay) await this.wait(delay * chunk * (0.6 + Math.random() * 0.8)); else this.check();
      }
      if (element.isContentEditable) { /* keep the caret at the end */ }
      await this.wait(80);
    }
    async key(selector, key) {
      const element = await this.find(selector);
      element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await this.wait(160);
    }
    async scan(target, ms) {
      const element = await this.find(target);
      const box = this.mac.rectOf(element);
      const frame = document.createElement('div');
      frame.className = 'dm-scan';
      Object.assign(frame.style, { left: box.x - 4 + 'px', top: box.y - 4 + 'px', width: box.w + 8 + 'px', height: box.h + 8 + 'px' });
      this.mac.fxLayer.appendChild(frame);
      try { await this.wait(ms || 400); } finally { frame.remove(); }
    }
    /* drag a file (desktop icon or Finder item) onto a folder, the Trash or a spot on the desktop */
    async dragFile(fileId, to, point) {
      const mac = this.mac;
      const source = await this.find(`[data-file="${fileId}"]`);
      const from = this.pointOf(source);
      await this.cursor.fly(from.x, from.y, 380);
      this.check();
      const ghost = source.cloneNode(true);
      ghost.classList.add('sel');
      ghost.style.cssText += ';position:absolute;z-index:375;pointer-events:none;opacity:.85;margin:0;transition:none';
      const sourceBox = mac.rectOf(source);
      ghost.style.left = sourceBox.x + 'px'; ghost.style.top = sourceBox.y + 'px';
      mac.screen.appendChild(ghost);
      let end;
      if (to === 'desktop' && point) end = { x: point.x + 40, y: point.y + 28 + 30 };
      else { const dropTarget = mac.screen.querySelector(`[data-drop="${to}"]:not(.dm-desk):not(.dm-fgrid)`) || mac.screen.querySelector(`[data-drop="${to}"]`); end = dropTarget ? this.pointOf(dropTarget) : from; }
      const start = { x: this.cursor.x, y: this.cursor.y };
      const offset = { x: sourceBox.x - from.x, y: sourceBox.y - from.y };
      const steps = 22;
      for (let index = 1; index <= steps; index++) {
        const progress = index / steps;
        const x = start.x + (end.x - start.x) * progress, y = start.y + (end.y - start.y) * progress;
        this.cursor.set(x, y);
        ghost.style.left = x + offset.x + 'px'; ghost.style.top = y + offset.y + 'px';
        await this.wait(16);
      }
      ghost.remove();
      mac.moveFile(fileId, to, to === 'desktop' ? point : null);
      await this.wait(160);
    }
  }

  /* ---------------- Dottie for one Mac ---------------- */
  class Dottie {
    constructor(mac, kind) {
      this.mac = mac;
      this.kind = kind;
      this.runId = 0;
      this.busy = false;
      this.extra = [];
      this.cursor = new Cursor(mac, { x: 760, y: 420 });
      this.cursor.follow = true;
      this.jobs = storage.get('dottie-mac-jobs-v1', []);
      mac.dottie = this;
      mac.dottieSays = id => this.say(id);
      mac.dottieHelp = () => { this.say('help'); this.showPhrases(true, true); };
      mac.showPhrases = (on, sticky) => this.showPhrases(on, sticky);
      mac.screen.addEventListener('pointerdown', event => {
        if (event.isTrusted && this.busy && !event.target.closest('.dm-card2,.dm-phrases')) this.stop(true);
      }, true);
      mac.on('reset', () => { this.cursor.el.isConnected || mac.screen.appendChild(this.cursor.el); });
      this.buildPanel();
      if (kind === 'learn') this.bindRecorder();
      controllers.push(this);
    }

    /* ----- speaking: the notch card plus the recorded line ----- */
    async say(id, extraText) {
      const text = lineText(id) + (extraText ? ' ' + extraText : '');
      if (!text) return;
      const sayId = (this.sayId = (this.sayId || 0) + 1);
      this.card(`<small>DOTTIE</small>${esc(text)}`);
      const started = performance.now();
      await playLine(id);
      const shown = performance.now() - started;
      if (shown < 2000) await sleep(2000 - shown);
      if (this.sayId === sayId && !this.cardLocked) this.card(null);
    }
    card(html) {
      const card = this.mac.card;
      if (html == null) { card.classList.remove('on'); return; }
      card.innerHTML = html;
      card.classList.add('on');
    }

    /* ----- listening: hold Control+Option ----- */
    phrasesHtml(heard, note) {
      const jobs = this.jobs.map(job => 'Do ' + job.name);
      return `<div class="heard">${heard ? esc(heard) : 'Listening… say something, or tap a phrase'}</div>` +
        phraseGroups.map(([title, phrases]) => `<h6>${title}</h6><div class="chips">${(title === 'Teach me' ? phrases.concat(jobs) : phrases).map(phrase => `<button data-say="${esc(phrase)}">${esc(phrase)}</button>`).join('')}</div>`).join('') +
        `<div class="note">${note || 'Keep holding <b>⌃ ⌥</b> and talk. Let go when you’re done.'}</div>` +
        (this.sticky ? '<button data-close style="position:absolute;right:12px;top:10px;border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:50%;width:26px;height:26px;cursor:pointer">✕</button>' : '');
    }
    showPhrases(on, sticky) {
      const box = this.mac.phrases;
      if (!on) { box.classList.remove('on'); this.sticky = false; return; }
      this.sticky = !!sticky;
      box.innerHTML = this.phrasesHtml('', sticky ? 'Tap a phrase, or hold <b>⌃ ⌥</b> and say it.' : null);
      box.classList.add('on');
      this.bindPhraseClicks(box);
    }
    bindPhraseClicks(box) {
      box.onclick = event => {
        const chip = event.target.closest('[data-say]');
        if (chip) { this.showPhrases(false); Voice.handle(chip.dataset.say, this); }
        if (event.target.closest('[data-close]')) this.showPhrases(false);
      };
    }
    listenUI(on) {
      this.mac.notch.classList.toggle('listen', on);
      if (on) { this.sticky = false; this.mac.phrases.innerHTML = this.phrasesHtml(''); this.mac.phrases.classList.add('on'); this.bindPhraseClicks(this.mac.phrases); }
    }
    heard(text, note) {
      const line = this.mac.phrases.querySelector('.heard');
      if (line) line.textContent = text || 'Listening… say something, or tap a phrase';
      if (note) { const noteLine = this.mac.phrases.querySelector('.note'); if (noteLine) noteLine.innerHTML = note; }
    }

    /* ----- runs ----- */
    begin(label) {
      this.stop(false);
      this.busy = true;
      const token = this.runId;
      this.cursor.follow = false;
      this.cursor.label(label || '');
      this.updatePanel();
      return new Bot(this, this.cursor, token);
    }
    finish(bot) {
      if (bot && bot.token !== this.runId) return;
      this.busy = false;
      this.cursor.label('');
      this.cursor.follow = true;
      this.extra.forEach(cursor => cursor.remove());
      this.extra = [];
      this.timer(false);
      this.mac.recEl.classList.toggle('on', !!this.recording);
      this.mac.meetDriven = false;
      this.updatePanel();
    }
    stop(byVisitor) {
      const wasBusy = this.busy;
      this.runId++;
      this.busy = false;
      this.cursor.label('');
      this.cursor.follow = true;
      this.extra.forEach(cursor => cursor.remove());
      this.extra = [];
      this.timer(false);
      this.mac.fxLayer.querySelectorAll('.dm-scan').forEach(element => element.remove());
      this.mac.meetDriven = false;
      if (this.phone) this.phone.classList.remove('on');
      if (currentAudio && byVisitor) { currentAudio.pause(); }
      if (wasBusy && byVisitor) this.mac.notify('dottie', 'Stopped', 'Your Mac again. Pick another job any time.');
      this.updatePanel();
    }
    async perform(label, work) {
      const bot = this.begin(label);
      try { await work(bot); } catch (error) { if (error !== STOP) console.warn('[dottie mac]', error); }
      this.finish(bot);
    }
    timer(on) {
      clearInterval(this.timerInterval);
      const element = this.mac.timerEl;
      if (!on) { element.classList.remove('on'); return; }
      const start = performance.now();
      element.classList.add('on');
      this.timerInterval = setInterval(() => { element.textContent = '⏱ ' + ((performance.now() - start) / 1000).toFixed(1) + ' s'; }, 100);
      return () => { clearInterval(this.timerInterval); return (performance.now() - start) / 1000; };
    }
    spawnDot(color, label) {
      const cursor = new Cursor(this.mac, { dot: true, color, x: this.cursor.x, y: this.cursor.y });
      cursor.label(label);
      this.extra.push(cursor);
      return cursor;
    }

    /* ----- small asks by voice ----- */
    botOpen(appId) { return this.perform('', async bot => { await bot.click(`[data-dock="${appId}"]`, { after: 300 }); }); }
    botAct(target, after) { return this.perform('', async bot => { await bot.click(target, { after: 250 }); if (after) after(); }); }
    playMusic() { return this.perform('', async bot => { await bot.click('[data-dock="music"]', { after: 400 }); if (!this.mac.S.music.on) await bot.click('[data-act="music.toggle"]'); }); }
    setLevel(key, change) { this.mac.S[key] = DM.clamp(this.mac.S[key] + change, key === 'bright' ? 20 : 0, 100); this.mac.renderAll(); }

    /* ================= the six demos ================= */
    runDemo(number) {
      if (this.kind !== 'demos') return;
      const demos = { 1: ['Invoices → spreadsheet', 'demoInvoices'], 2: ['Replying to Sam', 'demoRedesign'], 3: ['Five Dots: Tokyo', 'demoTokyo'], 4: ['Your phone', 'demoPhone'], 5: ['After the meeting', 'demoMeeting'], 6: ['Cleaning the Desktop', 'demoDesktop'] };
      const [label, method] = demos[number];
      this.activeDemo = number;
      this.updatePanel();
      return this.perform(label, async bot => { this.mac.reset(true); await bot.wait(250); await this[method](bot); }).then(() => { this.activeDemo = null; this.updatePanel(); });
    }

    async demoInvoices(bot) {
      const mac = this.mac, S = mac.S;
      this.say('d1_start');
      await bot.click('[data-dock="mail"]', { after: 350 });
      await bot.click('[data-act="mail.box"][data-arg="invoices"]', { after: 200 });
      await mac.placeAnimated(mac.win('mail'), { x: 14, y: 40, w: 690, h: 768 });
      S.sheets = { sel: 'A1', cells: { A1: 'Vendor', B1: 'Invoice', C1: 'Amount', D1: 'Due' }, bold: { A1: 1, B1: 1, C1: 1, D1: 1 }, chart: false, name: 'Invoices', money: { C: 1 } };
      await bot.click('[data-dock="sheets"]', { after: 200 });
      await mac.placeAnimated(mac.win('sheets'), { x: 716, y: 40, w: 710, h: 768 });
      mac.render('sheets');
      const stopTimer = this.timer(true);
      const invoices = S.mail.msgs.filter(message => message.box === 'invoices');
      for (let index = 0; index < invoices.length; index++) {
        const invoice = invoices[index];
        const pace = index < 2 ? 1 : index < 6 ? 0.55 : 0.28;
        this.cursor.label(`Invoice ${index + 1} of ${invoices.length}`);
        await bot.click(`[data-act="mail.open"][data-arg="${invoice.id}"]`, { ms: 300 * pace, after: 0 });
        const amountBox = await bot.find('.dm-inv');
        await bot.to(amountBox, 160 * pace);
        await bot.scan(amountBox, 110 * pace);
        const row = index + 2;
        const sheets = DM.apps.sheets;
        sheets.set(mac, 'A' + row, invoice.inv.vendor, { flash: true });
        sheets.set(mac, 'B' + row, invoice.inv.no, { flash: true });
        sheets.set(mac, 'C' + row, String(invoice.inv.amount), { flash: true });
        sheets.set(mac, 'D' + row, invoice.inv.due, { flash: true });
        S.sheets.sel = 'C' + row;
        mac.render('sheets');
        const cell = await bot.find(`[data-arg="C${row}"]`);
        await bot.to(cell, 200 * pace);
        mac.ring(bot.cursor.x, bot.cursor.y);
      }
      this.cursor.label('Adding it up');
      DM.apps.sheets.set(mac, 'A52', 'Total', { bold: true, flash: true });
      await bot.click('[data-arg="C52"]', { ms: 300 });
      await bot.type('[data-k="sheets.fx"]', '=SUM(C2:C51)', 40);
      await bot.key('[data-k="sheets.fx"]', 'Enter');
      S.sheets.bold.C52 = 1;
      S.sheets.sel = 'C52';
      S.sheets.chart = true; S.sheets.chartColumn = 'C'; S.sheets.chartTitle = 'This month’s invoices';
      mac.render('sheets');
      const bars = [...mac.win('sheets').el.querySelectorAll('.dm-bars i')];
      const heights = bars.map(bar => bar.style.height);
      bars.forEach(bar => { bar.style.height = '0'; });
      requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach((bar, index) => setTimeout(() => { bar.style.height = heights[index]; }, index * 12))));
      const seconds = stopTimer();
      this.mac.timerEl.textContent = `✓ 50 invoices · ${seconds.toFixed(1)} s`;
      this.cursor.label(`Total ${DM.money(DM.invoiceTotal)}`);
      await bot.to('[data-arg="C52"]', 300);
      await this.say('d1_done');
      await bot.wait(600);
    }

    async demoRedesign(bot) {
      const mac = this.mac;
      this.say('d2_start');
      await bot.click('[data-dock="mail"]', { after: 300 });
      await mac.placeAnimated(mac.win('mail'), { x: 150, y: 50, w: 1140, h: 720 });
      await bot.click('[data-act="mail.open"][data-arg="m_sam"]', { after: 300 });
      await bot.click('.dm-tools [data-act="mail.reply"]', { after: 250 });
      await bot.type('[data-k="mail.body"]', 'Hi Sam,\n\nHere’s the Q3 deck for Friday. The numbers are on slides 4 to 7.\n\nTalk soon!', 22);
      await bot.click('[data-act="mail.attachMenu"]', { after: 250 });
      await bot.click('.dm-menu [data-arg="f_q3"]', { after: 300 });
      const sendButton = await bot.find('.dm-compose .dm-tbtn.pri');
      const sendPoint = bot.pointOf(sendButton);
      this.cursor.label('Clicking Send…');
      const flight = this.cursor.fly(sendPoint.x, sendPoint.y, 900);
      await bot.wait(380);
      const body = mac.win('mail').body;
      const update = document.createElement('div');
      update.className = 'dm-update';
      update.innerHTML = '<div><b>Mail is updating…</b><br>A brand new look is on its way.<i></i></div>';
      body.appendChild(update);
      await flight;
      await bot.wait(1100);
      mac.S.mail.v2 = true;
      mac.render('mail');
      mac.ring(sendPoint.x, sendPoint.y, '#ef4444');
      this.cursor.label('Wait… where did Send go?');
      this.say('d2_moved');
      await bot.wait(900);
      for (const selector of ['.dm-win[data-win="mail"] .dm-tb', '.dm-win[data-win="mail"] .dm-list', '.dm-win[data-win="mail"] .dm-side']) {
        await bot.to(selector, 380);
        await bot.scan(selector, 420);
      }
      this.cursor.label('Found it: the green button');
      await bot.scan('.dm-fab', 500);
      await bot.click('.dm-fab', { ms: 380, after: 400 });
      this.cursor.label('Sent ✓');
      await this.say('d2_done');
      await bot.wait(1800);
    }

    async demoTokyo(bot) {
      const mac = this.mac, S = mac.S;
      this.say('d3_start');
      await bot.to({ x: 720, y: 60 }, 500);
      this.cursor.label('Bringing my Dots');
      const plan = [['calendar', '#3b82f6', 'Calendar Dot'], ['notes', '#eab308', 'Notes Dot'], ['music', '#ec4899', 'Music Dot'], ['messages', '#10b981', 'Messages Dot'], ['sheets', '#8b5cf6', 'Budget Dot']];
      const dots = plan.map(([, color, label]) => this.spawnDot(color, label));
      S.sheets = { sel: 'A1', cells: { A1: 'Tokyo budget', B1: 'Cost' }, bold: { A1: 1, B1: 1 }, chart: false, name: 'Tokyo budget' };
      await mac.tile(plan.map(entry => entry[0]));
      this.cursor.label('');
      const bots = dots.map(cursor => new Bot(this, cursor, bot.token));
      const [calendarBot, notesBot, musicBot, messagesBot, sheetsBot] = bots;
      const calendarJob = async () => {
        await calendarBot.click('[data-act="calendar.week"][data-arg="1"]', { after: 200 });
        const trip = [[0, 8, 11, '✈️ Fly to Tokyo', '#0ea5e9'], [1, 10, 12, 'teamLab Planets', '#8b5cf6'], [2, 7, 9, 'Tsukiji breakfast', '#f97316'], [3, 9, 17, 'Hakone day trip', '#10b981'], [4, 13, 16, 'Ghibli Museum', '#ec4899'], [5, 18, 21, 'Shibuya at night', '#ef4444'], [6, 14, 17, '✈️ Fly home', '#0ea5e9']];
        for (const [day, start, end, title, color] of trip) {
          await calendarBot.to(`[data-act="calendar.slot"][data-arg="${day}:${start}"]`, 260);
          mac.ring(calendarBot.cursor.x, calendarBot.cursor.y, color);
          DM.apps.calendar.addEvent(mac, { day, start, end, title, color, week: 1 });
          await calendarBot.wait(220);
        }
      };
      const notesJob = async () => {
        await notesBot.click('.dm-win[data-win="notes"] [data-act="notes.newNote"]', { after: 200 });
        await notesBot.type('[data-k="notes.body"]', 'Tokyo trip 🗼\nMon: land at Haneda, check in to Shibuya\nTue: teamLab Planets, Odaiba\nWed: Tsukiji outer market, Asakusa\nThu: Hakone day trip, onsen\nFri: Ghibli Museum, Kichijoji\nSat: Shibuya crossing at night\nSun: fly home', 9);
      };
      const musicJob = async () => {
        await musicBot.click('[data-act="music.list"][data-arg="tokyo"]', { after: 200 });
        const music = S.music;
        for (const index of [3, 6, 11, 0, 7, 4]) {
          music.playlists.tokyo.ids.push(music.tracks[index].id);
          music.tracks[index].fresh = true;
          mac.render('music');
          music.tracks[index].fresh = false;
          const row = await musicBot.find(`[data-act="music.play"][data-arg="${music.tracks[index].id}"]`);
          await musicBot.to(row, 220);
          await musicBot.wait(260);
        }
        await musicBot.click(`[data-act="music.play"][data-arg="${music.tracks[3].id}"]`, { after: 100 });
      };
      const messagesJob = async () => {
        await messagesBot.click('[data-act="messages.sel"][data-arg="tokyo"]', { after: 200 });
        await messagesBot.type('[data-k="messages.input"]', 'Booked it! Tokyo, Monday to Sunday 🗼 Itinerary and playlist coming your way', 18);
        await messagesBot.key('[data-k="messages.input"]', 'Enter');
      };
      const sheetsJob = async () => {
        const rows = [['Flights (2 people)', '1368'], ['Hotel in Shibuya, 6 nights', '1140'], ['JR Pass', '340'], ['Food', '560'], ['teamLab + Ghibli', '64'], ['Hakone + onsen', '180']];
        for (let index = 0; index < rows.length; index++) {
          const row = index + 2;
          await sheetsBot.to(`[data-arg="A${row}"]`, 200);
          DM.apps.sheets.set(mac, 'A' + row, rows[index][0], { flash: true });
          DM.apps.sheets.set(mac, 'B' + row, rows[index][1], { flash: true });
          S.sheets.sel = 'B' + row;
          mac.render('sheets');
          await sheetsBot.wait(240);
        }
        DM.apps.sheets.set(mac, 'A8', 'Total', { bold: true });
        await sheetsBot.click('[data-arg="B8"]', { ms: 260 });
        await sheetsBot.type('[data-k="sheets.fx"]', '=SUM(B2:B7)', 45);
        await sheetsBot.key('[data-k="sheets.fx"]', 'Enter');
        S.sheets.bold.B8 = 1;
        S.sheets.sel = 'B8';
        mac.render('sheets');
      };
      await Promise.all([calendarJob(), notesJob(), musicJob(), messagesJob(), sheetsJob()]);
      await bot.wait(300);
      await Promise.all(dots.map(cursor => cursor.fly(this.cursor.x, this.cursor.y, 500)));
      dots.forEach(cursor => cursor.remove());
      this.extra = [];
      this.cursor.label('Trip planned ✓');
      await this.say('d3_done');
      await bot.wait(1200);
    }

    async demoPhone(bot) {
      const mac = this.mac;
      const phone = this.ensurePhone();
      const messages = phone.querySelector('.ph-msgs');
      const options = phone.querySelector('.ph-opts');
      messages.innerHTML = '<div class="dm-bub">I’m on your Mac at home 🏠 What do you need?</div>';
      const choices = [['deck', 'Send Sam the Q3 deck'], ['move', 'Move my 3pm to Friday'], ['todo', 'What’s left on my to-do list?']];
      const used = new Set();
      const drawOptions = () => {
        options.innerHTML = '<small>Tap a message to send it</small>' + choices.map(([id, text]) => `<button data-opt="${id}"${used.has(id) ? ' disabled' : ''}>${esc(text)}</button>`).join('');
      };
      drawOptions();
      phone.classList.add('on');
      this.say('d4_start');
      this.cursor.label('Waiting for your text…');
      const addBubble = (html, mine) => { const bubble = document.createElement('div'); bubble.className = 'dm-bub' + (mine ? ' me' : ''); bubble.innerHTML = html; messages.appendChild(bubble); messages.scrollTop = messages.scrollHeight; return bubble; };
      const pick = () => new Promise(resolve => { options.onclick = event => { const button = event.target.closest('[data-opt]'); if (button && !button.disabled) resolve(button.dataset.opt); }; });
      while (used.size < choices.length) {
        bot.check();
        const choice = await Promise.race([pick(), new Promise((resolve, reject) => { const watcher = setInterval(() => { if (bot.token !== this.runId) { clearInterval(watcher); reject(STOP); } }, 200); })]);
        used.add(choice);
        drawOptions();
        options.querySelectorAll('button').forEach(button => { button.disabled = true; });
        addBubble(esc(choices.find(entry => entry[0] === choice)[1]), true);
        const typing = addBubble('<span style="opacity:.6">Dottie is on it…</span>');
        if (choice === 'deck') {
          this.cursor.label('Sending the deck');
          await bot.click('[data-dock="mail"]', { after: 250 });
          await mac.placeAnimated(mac.win('mail'), { x: 60, y: 46, w: 1020, h: 700 });
          await bot.click('.dm-tools [data-act="mail.compose"]', { after: 200 });
          await bot.type('[data-k="mail.to"]', 'Sam Rivera', 30);
          await bot.type('[data-k="mail.subject"]', 'Q3 deck', 30);
          await bot.type('[data-k="mail.body"]', 'Hi Sam, here’s the Q3 deck. Sent from my phone, through Dottie 🙂', 14);
          await bot.click('[data-act="mail.attachMenu"]', { after: 250 });
          await bot.click('.dm-menu [data-arg="f_q3"]', { after: 250 });
          await bot.click('.dm-compose .dm-tbtn.pri', { after: 500 });
          typing.remove();
          const bubble = addBubble('Done ✓ Sent the Q3 deck to Sam.');
          bubble.appendChild(screenThumb(mac, 200));
          this.say('d4_deck');
        } else if (choice === 'move') {
          this.cursor.label('Moving your 3pm');
          await bot.click('[data-dock="calendar"]', { after: 250 });
          await mac.placeAnimated(mac.win('calendar'), { x: 60, y: 46, w: 1020, h: 720 });
          mac.render('calendar');
          const event = mac.S.cal.events.find(entry => entry.id === 'e4');
          if (event.day >= 4) event.day = 1;
          mac.render('calendar');
          const eventElement = await bot.find('[data-act="calendar.event"][data-arg="e4"]');
          const from = bot.pointOf(eventElement);
          await this.cursor.fly(from.x, from.y, 400);
          const friday = await bot.find('[data-act="calendar.slot"][data-arg="4:15"]');
          const to = bot.pointOf(friday);
          eventElement.style.transition = 'left .6s cubic-bezier(.2,.8,.2,1),box-shadow .2s';
          eventElement.style.boxShadow = '0 10px 24px rgba(0,0,0,.25)';
          eventElement.style.left = `calc(56px + (100% - 56px) * 4 / 7 + 2px)`;
          await this.cursor.fly(to.x, to.y, 600);
          event.day = 4;
          event.title = 'Call with Sam';
          event.fresh = true;
          mac.render('calendar');
          mac.ring(to.x, to.y);
          await bot.wait(400);
          typing.remove();
          const bubble = addBubble('Done ✓ “Call with Sam” is now Friday at 3 PM.');
          bubble.appendChild(screenThumb(mac, 200));
          this.say('d4_move');
        } else {
          this.cursor.label('Reading your list');
          await bot.click('[data-dock="reminders"]', { after: 250 });
          await mac.placeAnimated(mac.win('reminders'), { x: 60, y: 46, w: 980, h: 640 });
          const left = [];
          for (const listId of Object.keys(mac.S.rem.lists)) {
            await bot.click(`[data-act="reminders.list"][data-arg="${listId}"]`, { ms: 300, after: 150 });
            await bot.scan('.dm-rem', 380);
            mac.S.rem.lists[listId].items.filter(item => !item.done).forEach(item => left.push(item.text));
          }
          typing.remove();
          addBubble(`You have ${left.length} left:<br>${left.map(text => '• ' + esc(text)).join('<br>')}`);
          this.say('d4_todo');
        }
        this.cursor.label(used.size < choices.length ? 'Pick another one on the phone' : 'All done ✓');
        drawOptions();
      }
      await bot.wait(5000);
      phone.classList.remove('on');
    }
    ensurePhone() {
      if (this.phone) return this.phone;
      const phone = document.createElement('div');
      phone.className = 'dm-phone';
      phone.innerHTML = '<div class="scr"><div class="isl"></div><div class="ph-head"><b>Dottie</b>on your Mac at home</div><div class="ph-msgs"></div><div class="ph-opts"></div></div><button class="ph-x" aria-label="Put the phone away">✕</button>';
      phone.querySelector('.ph-x').addEventListener('click', () => { phone.classList.remove('on'); if (this.activeDemo === 4) this.stop(false); });
      this.mac.stage.appendChild(phone);
      this.phone = phone;
      return phone;
    }

    async demoMeeting(bot) {
      const mac = this.mac, S = mac.S;
      mac.meetDriven = true;
      await bot.click('[data-dock="meet"]', { after: 300 });
      await mac.placeAnimated(mac.win('meet'), { x: 150, y: 46, w: 1140, h: 730 });
      this.cursor.label('Listening to the call');
      mac.notch.classList.add('listen');
      for (let line = 0; line < DM.meetScript.length; line++) {
        S.meet.line = line;
        mac.render('meet');
        await bot.wait(1900);
      }
      mac.notch.classList.remove('listen');
      await bot.click('[data-act="meet.end"]', { after: 500 });
      this.say('d5_start');
      mac.close('meet');
      const plan = [['notes', null, 'Notes'], ['calendar', '#3b82f6', 'Calendar Dot'], ['reminders', '#f59e0b', 'Reminders Dot'], ['messages', '#10b981', 'Messages Dot']];
      await mac.tile(plan.map(entry => entry[0]));
      const helpers = plan.slice(1).map(([, color, label]) => new Bot(this, this.spawnDot(color, label), bot.token));
      this.cursor.label('Writing the notes');
      const [calendarBot, remindersBot, messagesBot] = helpers;
      const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      const notesJob = async () => {
        await bot.click('.dm-win[data-win="notes"] [data-act="notes.newNote"]', { after: 200 });
        await bot.type('[data-k="notes.body"]', `Weekly sync, ${today}\n\nDecided\n• Launch review moves to Thursday at 2 PM\n\nTo do\n• Sam: send the Q3 deck to Leo by Friday\n• Leo: book the launch party venue\n• You: check the budget before Thursday`, 10);
      };
      const calendarJob = async () => {
        await calendarBot.to('[data-act="calendar.slot"][data-arg="3:14"]', 500);
        mac.ring(calendarBot.cursor.x, calendarBot.cursor.y, '#3b82f6');
        DM.apps.calendar.addEvent(mac, { day: 3, start: 14, end: 15, title: 'Launch review', color: '#ef4444' });
        await calendarBot.wait(500);
        await calendarBot.to('[data-act="calendar.slot"][data-arg="2:11"]', 400);
        DM.apps.calendar.addEvent(mac, { day: 2, start: 11, end: 12, title: 'Budget check (you)', color: '#f59e0b' });
        await calendarBot.wait(300);
      };
      const remindersJob = async () => {
        await remindersBot.click('[data-act="reminders.list"][data-arg="work"]', { after: 200 });
        for (const [text, when] of [['Check the budget numbers', 'Wed'], ['Make sure Sam sent Leo the deck', 'Fri'], ['Ask Leo about the venue', 'Thu']]) {
          await remindersBot.type('[data-k="reminders.new"]', text, 16);
          const input = await remindersBot.find('[data-k="reminders.new"]');
          input.value = '';
          DM.apps.reminders.add(mac, 'work', text, when);
          await remindersBot.wait(200);
        }
      };
      const messagesJob = async () => {
        await messagesBot.click('[data-act="messages.sel"][data-arg="team"]', { after: 200 });
        await messagesBot.type('[data-k="messages.input"]', 'Recap: launch review is Thu 2 PM. Sam sends Leo the deck by Fri, Leo books the venue, I’ve got the budget. Notes are in Notes 🙂', 12);
        await messagesBot.key('[data-k="messages.input"]', 'Enter');
      };
      await Promise.all([notesJob(), calendarJob(), remindersJob(), messagesJob()]);
      helpers.forEach(helper => helper.cursor.fly(this.cursor.x, this.cursor.y, 500));
      await bot.wait(520);
      this.extra.forEach(cursor => cursor.remove());
      this.extra = [];
      this.cursor.label('Everything updated ✓');
      await this.say('d5_done');
      await bot.wait(1200);
    }

    async demoDesktop(bot) {
      const mac = this.mac, S = mac.S;
      const random = DM.seeded(42);
      const files = S.files;
      Object.values(files).filter(file => file.parent === 'desktop').forEach(file => { file.parent = 'documents'; });
      const shotTopics = ['Kaggle rank 312th', 'Flight to Tokyo confirmation', 'Wi-Fi password at the cafe', 'Xcode build error', 'Lasagna recipe', 'Sam’s new address', 'Figma onboarding flow', 'Bank transfer receipt', 'Whiteboard from Monday', 'Concert tickets row F', 'Map to the venue', 'Gym schedule', 'Funny tweet about cats', 'Invoice 4471 total', 'Train times to Hakone', 'Dentist appointment', 'Login screen bug', 'Pricing page draft', 'Chart Q3 revenue', 'Shopping list photo', 'Zoom link for Friday', 'Book quote', 'Weather in Tokyo', 'Discord server rules', 'Parking spot number', 'Color palette ideas', 'Error 404 on checkout', 'Apartment listing', 'Movie times tonight', 'Coffee order for the team', 'Tax form box 12', 'Mom’s birthday gift idea', 'Hotel booking Shibuya', 'Calendar for next week', 'App Store review', 'Slack message from Leo', 'Sneaker size chart', 'Plant care tips', 'Package tracking number', 'Keyboard shortcuts list', 'Final score last night'];
      const add = (name, extra) => { const id = DM.uid('m'); files[id] = Object.assign({ id, name, kind: 'file', parent: 'desktop', x: 16 + random() * 1360, y: 6 + random() * 740 }, extra); return id; };
      const groups = { shots: [], photos: [], invoices: [], docs: [], media: [], dups: [] };
      shotTopics.forEach((topic, index) => groups.shots.push(add(`Screenshot 2026-${String(10 + (index % 3)).padStart(2, '0')}-${String(1 + index % 28).padStart(2, '0')} at ${9 + index % 9}.${String(10 + index).padStart(2, '0')}.${String(index * 7 % 60).padStart(2, '0')}.png`, { type: 'shot', hue: (index * 37) % 360, newName: topic + '.png' })));
      for (let index = 0; index < 46; index++) groups.photos.push(add(`IMG_${2040 + index * 3}.jpg`, { type: 'img', hue: (index * 53) % 360 }));
      for (let index = 0; index < 36; index++) groups.invoices.push(add(`invoice-${4400 + index * 7}.pdf`, { type: 'pdf' }));
      const docNames = ['Resume final', 'Resume final FINAL', 'Cover letter', 'Notes from call', 'Lease agreement', 'Essay draft', 'Pitch outline', 'Wedding speech', 'Packing list', 'Meeting agenda', 'Project brief', 'Reading list', 'Recipe ideas', 'Contract signed'];
      for (let index = 0; index < 28; index++) groups.docs.push(add(`${docNames[index % docNames.length]}${index >= docNames.length ? ' v2' : ''}.docx`, { type: 'doc' }));
      for (let index = 0; index < 14; index++) groups.docs.push(add(`${['Budget', 'Expenses', 'Inventory', 'Timesheet', 'Sales', 'Grades', 'Habits'][index % 7]} ${2025 + Math.floor(index / 7)}.xlsx`, { type: 'sheet' }));
      for (let index = 0; index < 8; index++) groups.media.push(add(`Screen Recording ${index + 1}.mov`, { type: 'mov' }));
      ['Zoom.dmg', 'Figma.dmg', 'Slack.dmg', 'Archive.zip'].forEach(name => groups.media.push(add(name, { type: name.endsWith('zip') ? 'zip' : 'dmg' })));
      for (let index = 0; index < 23; index++) {
        const pool = [groups.photos, groups.invoices, groups.docs][index % 3];
        const original = files[pool[(index * 5) % pool.length]];
        const dot = original.name.lastIndexOf('.');
        groups.dups.push(add(original.name.slice(0, dot) + (index % 2 ? ' copy' : ' (1)') + original.name.slice(dot), { type: original.type, hue: original.hue }));
      }
      S.smallIcons = true;
      mac.renderDesk();
      this.say('d6_start');
      const total = Object.values(files).filter(file => file.parent === 'desktop').length;
      this.cursor.label(`${total} files. Looking at every one…`);
      const stopTimer = this.timer(true);
      await bot.to({ x: 60, y: 80 }, 500);
      const band = document.createElement('div');
      band.className = 'dm-selbox';
      mac.screen.appendChild(band);
      for (let step = 1; step <= 24; step++) {
        const x = 60 + 1300 * step / 24, y = 80 + 700 * step / 24;
        this.cursor.set(x, y);
        Object.assign(band.style, { left: '60px', top: '80px', width: x - 60 + 'px', height: y - 80 + 'px' });
        await bot.wait(22);
      }
      band.remove();
      /* folders down the right edge */
      const folderPlan = [['Screenshots', 'shots', '#64748b'], ['Photos', 'photos', '#8b5cf6'], ['Invoices', 'invoices', '#ef4444'], ['Documents', 'docs', '#3b82f6'], ['Videos & apps', 'media', '#0ea5e9'], ['Duplicates', 'dups', '#f59e0b']];
      const folderIds = {};
      for (let index = 0; index < folderPlan.length; index++) {
        const [name, group, tint] = folderPlan[index];
        const id = DM.uid('fold');
        files[id] = { id, name, kind: 'folder', parent: 'desktop', x: 1366, y: 8 + index * 96, tint };
        folderIds[group] = id;
      }
      mac.renderDesk();
      this.cursor.label('Making six folders');
      await bot.to({ x: 1395, y: 300 }, 450);
      await bot.wait(300);
      const flyInto = async (group, label) => {
        this.cursor.label(label);
        const folder = files[folderIds[group]];
        await bot.to({ x: folder.x + 28, y: folder.y + 28 + 28 }, 300);
        groups[group].forEach((fileId, index) => {
          const icon = mac.desk.querySelector(`[data-file="${fileId}"]`);
          if (!icon) return;
          setTimeout(() => { icon.classList.add('fly'); icon.style.left = folder.x + 'px'; icon.style.top = folder.y + 'px'; icon.style.opacity = '0'; icon.style.transform = 'scale(.4)'; }, index * 9);
        });
        await bot.wait(groups[group].length * 9 + 560);
        groups[group].forEach(fileId => { files[fileId].parent = folderIds[group]; });
        mac.renderDesk();
        mac.ring(folder.x + 28, folder.y + 28 + 28, folder.tint);
      };
      /* duplicates first: same name with "copy" or "(1)" */
      this.cursor.label('Found 23 duplicates');
      groups.dups.forEach(fileId => { const icon = mac.desk.querySelector(`[data-file="${fileId}"]`); if (icon) icon.style.outline = '2px solid #ef4444'; });
      await bot.wait(900);
      await flyInto('dups', 'Duplicates → Duplicates');
      /* screenshots get names from what's in them */
      this.cursor.label('Reading the screenshots');
      for (let index = 0; index < groups.shots.length; index++) {
        const file = files[groups.shots[index]];
        const icon = mac.desk.querySelector(`[data-file="${file.id}"]`);
        const slow = index < 4;
        if (icon) {
          if (slow) { await bot.to({ x: file.x + 29, y: file.y + 28 + 20 }, 300); await bot.scan(icon, 300); }
          const label = icon.querySelector('span');
          if (label) { label.textContent = file.newName; label.style.background = '#2f6fe0'; label.style.maxHeight = 'none'; }
          if (slow) await bot.wait(380); else await bot.wait(25);
        }
        file.name = file.newName;
      }
      this.cursor.label('41 screenshots renamed');
      await bot.wait(500);
      await flyInto('shots', 'Screenshots → Screenshots');
      await flyInto('photos', 'Photos → Photos');
      await flyInto('invoices', 'Invoices → Invoices');
      await flyInto('docs', 'Docs and sheets → Documents');
      await flyInto('media', 'Videos and installers → Videos & apps');
      const seconds = stopTimer();
      mac.timerEl.textContent = `✓ 200 files · ${seconds.toFixed(1)} s`;
      S.smallIcons = false;
      folderPlan.forEach((entry, index) => { const folder = files[folderIds[entry[1]]]; folder.x = 1330; folder.y = 40 + index * 112; });
      mac.renderDesk();
      await bot.wait(400);
      await bot.dbl(`[data-file="${folderIds.shots}"]`, { after: 300 });
      const finder = mac.win('finder');
      if (finder) await mac.placeAnimated(finder, { x: 120, y: 60, w: 1060, h: 640 });
      this.cursor.label('Screenshots, named by what’s in them');
      await this.say('d6_done');
      await bot.wait(1500);
    }

    /* ================= watch me: record, name, replay ================= */
    bindRecorder() {
      const mac = this.mac;
      const push = step => {
        if (!this.recording || this.busy) return;
        const now = performance.now();
        step.dt = Math.round(now - (this.lastStepAt || now));
        this.lastStepAt = now;
        const previous = this.steps[this.steps.length - 1];
        if (step.t === 'type' && previous && previous.t === 'type' && previous.k === step.k && previous.scope === step.scope) { previous.v = step.v; previous.dt += step.dt; }
        else this.steps.push(step);
        this.drawSteps();
      };
      mac.on('act', detail => { if (detail.act === 'mb.menu' && detail.arg === 'cc' && false) return; push(Object.assign({ t: 'click' }, detail)); });
      mac.on('type', detail => push({ t: 'type', k: detail.k, scope: detail.scope, v: detail.v }));
      mac.on('key', detail => push({ t: 'key', k: detail.k, scope: detail.scope, key: detail.key }));
      mac.on('drop', detail => push({ t: 'drop', file: detail.file, to: detail.to, x: detail.x, y: detail.y, label: (mac.S.files[detail.file] || {}).name, toName: (mac.S.files[detail.to] || { name: detail.to }).name }));
      mac.on('winmove', detail => push({ t: 'winmove', app: detail.app, x: detail.x, y: detail.y, w: detail.w, h: detail.h }));
      mac.on('winsize', detail => push({ t: 'winmove', app: detail.app, x: detail.x, y: detail.y, w: detail.w, h: detail.h }));
    }
    describe(step) {
      const appName = id => (DM.apps[id] || { name: id }).name;
      if (step.t === 'click') {
        const label = step.label || step.act;
        if (step.act === 'dock.open') return `Opened ${label} from the Dock`;
        if (step.kind === 'dact') return `Opened “${label}”`;
        if (step.kind === 'ctx') return `Right-clicked ${label ? '“' + label + '”' : 'the desktop'}`;
        if (step.act === 'win.close') return `Closed ${appName(step.scope)}`;
        return `Clicked “${label}”${step.scope ? ' in ' + appName(step.scope) : ''}`;
      }
      if (step.t === 'type') return `Typed “${String(step.v).slice(-46).replace(/\n/g, ' ')}”`;
      if (step.t === 'key') return 'Pressed Return';
      if (step.t === 'drop') return `Moved “${step.label}” to ${step.toName}`;
      if (step.t === 'winmove') return `Moved the ${appName(step.app)} window`;
      return step.t;
    }
    drawSteps() {
      if (!this.stepsEl) return;
      this.stepsEl.innerHTML = (this.steps || []).map(step => `<div>${esc(this.describe(step))}</div>`).join('');
      this.stepsEl.scrollTop = this.stepsEl.scrollHeight;
    }
    startWatch() {
      if (this.kind !== 'learn') return;
      this.stop(false);
      this.recording = true;
      this.pendingName = false;
      this.cardLocked = false;
      this.steps = [];
      this.lastStepAt = performance.now();
      this.startSnap = this.mac.snapshot();
      this.mac.recEl.classList.add('on');
      this.cursor.label('Watching you…');
      setTimeout(() => this.cursor.label(''), 2200);
      this.drawSteps();
      this.updatePanel();
    }
    stopWatch(byVoice) {
      if (this.kind !== 'learn') return;
      if (!this.recording) { this.say('watch_first'); return; }
      this.recording = false;
      this.mac.recEl.classList.remove('on');
      this.updatePanel();
      if (!this.steps.length) { this.say('watch_empty'); this.startWatch(); return; }
      this.askName();
    }
    askName() {
      this.pendingName = true;
      this.cardLocked = true;
      this.card(`<small>DOTTIE</small>${esc(lineText('watch_name'))}<input data-jobname placeholder="Type a name, or hold ⌃⌥ and say it" maxlength="40"><div class="dm-cbtns"><button class="pri" data-jobsave>Save</button><button data-jobdiscard>Discard</button></div>`);
      playLine('watch_name');
      const card = this.mac.card;
      const input = card.querySelector('[data-jobname]');
      input.focus({ preventScroll: true });
      input.addEventListener('keydown', event => { event.stopPropagation(); if (event.key === 'Enter') this.saveJob(input.value); });
      card.querySelector('[data-jobsave]').onclick = () => this.saveJob(input.value);
      card.querySelector('[data-jobdiscard]').onclick = () => { this.pendingName = false; this.cardLocked = false; this.card(null); this.steps = []; this.drawSteps(); this.updatePanel(); };
    }
    saveJob(name) {
      name = String(name || '').replace(/^(call it|name it|its called|it s called)\s+/i, '').trim();
      if (!name) { const input = this.mac.card.querySelector('[data-jobname]'); if (input) input.focus({ preventScroll: true }); return; }
      this.pendingName = false;
      this.cardLocked = false;
      this.jobs = this.jobs.filter(job => normalize(job.name) !== normalize(name));
      this.jobs.unshift({ name, steps: this.steps, snap: this.startSnap, at: Date.now() });
      this.jobs = this.jobs.slice(0, 12);
      if (!storage.set('dottie-mac-jobs-v1', this.jobs)) { this.jobs.forEach(job => { if (job !== this.jobs[0]) delete job.snap; }); storage.set('dottie-mac-jobs-v1', this.jobs); }
      this.card(null);
      this.say('watch_saved');
      this.updatePanel();
    }
    deleteJob(index) { this.jobs.splice(index, 1); storage.set('dottie-mac-jobs-v1', this.jobs); this.updatePanel(); }
    runJob(job) {
      if (this.kind !== 'learn') return;
      this.recording = false;
      this.mac.recEl.classList.remove('on');
      return this.perform(`Doing “${job.name}” your way`, async bot => {
        const mac = this.mac;
        if (job.snap) { mac.restore(job.snap); await bot.wait(500); }
        this.steps = job.steps.slice();
        this.drawSteps();
        const rows = this.stepsEl ? [...this.stepsEl.children] : [];
        for (let index = 0; index < job.steps.length; index++) {
          const step = job.steps[index];
          rows.forEach((row, rowIndex) => { row.style.color = rowIndex === index ? 'var(--fg)' : ''; });
          await bot.wait(DM.clamp(step.dt * 0.6, 180, 1100));
          await this.replayStep(bot, step);
        }
        this.cursor.label('Done, your way ✓');
        await bot.wait(1400);
      });
    }
    async replayStep(bot, step) {
      const mac = this.mac;
      const root = step.scope && mac.win(step.scope) ? `.dm-win[data-win="${step.scope}"] ` : '';
      const quote = value => String(value).replace(/["\\]/g, '\\$&');
      try {
        if (step.t === 'click') {
          if (step.act === 'desk.ctx') { await bot.ctxAt(null, { x: step.x, y: step.y }); return; }
          const attribute = { act: 'data-act', dact: 'data-dact', ctx: 'data-ctx' }[step.kind || 'act'];
          let selector = `${root}[${attribute}="${quote(step.act)}"]` + (step.arg != null ? `[data-arg="${quote(step.arg)}"]` : '');
          if (step.kind === 'dact' || step.kind === 'ctx') selector = `${root}[${attribute}="${quote(step.act)}"][data-arg="${quote(step.arg)}"], ${root}[data-file="${quote(step.arg)}"]`;
          let element = null;
          try { element = await bot.find(selector, 24); } catch (error) { element = null; }
          if (!element) { element = bot.elementAt({ x: step.x, y: step.y }); if (!element) return; }
          if (step.kind === 'dact') await bot.dbl(element);
          else if (step.kind === 'ctx') await bot.ctxAt(element);
          else await bot.click(element, { after: 120 });
        } else if (step.t === 'type') {
          if (step.k === 'jobname') return;
          await bot.type(`${root}[data-k="${quote(step.k)}"], [data-k="${quote(step.k)}"]`, '', 30, String(step.v));
        } else if (step.t === 'key') {
          await bot.key(`${root}[data-k="${quote(step.k)}"], [data-k="${quote(step.k)}"]`, step.key);
        } else if (step.t === 'drop') {
          await bot.dragFile(step.file, step.to, step.x != null ? { x: step.x, y: step.y } : null);
        } else if (step.t === 'winmove') {
          const win = mac.win(step.app);
          if (win) { await bot.to({ x: win.x + win.w / 2, y: win.y + 18 }, 300); await mac.placeAnimated(win, step); }
        }
      } catch (error) { if (error === STOP) throw error; console.warn('[dottie mac] step skipped', step, error); }
    }

    /* ================= the panel under each Mac ================= */
    buildPanel() {
      const panel = document.createElement('div');
      panel.className = 'dm-panel';
      // Wasee (10 Dec): no job panel under the demos Mac; visitors ask Dottie with ⌃⌥ instead.
      if (this.kind === 'demos') return;
      {
        panel.innerHTML = `<div class="hint">Press <b>Watch me</b> (or hold <span class="dm-kbd">⌃</span> <span class="dm-kbd">⌥</span> and say it), do anything on this Mac, then press <b>Done</b>. Your jobs stay in this browser only.</div>` +
          `<div class="dm-ctrls"><button class="dm-btn rec" data-watch>● Watch me</button><button class="dm-btn" data-stop>■ Stop</button><button class="dm-btn" data-sound></button><button class="dm-btn" data-reset>↺ Reset this Mac</button></div>` +
          `<div class="dm-jobs"></div>`;
      }
      this.mac.mount.appendChild(panel);
      this.panel = panel;
      this.stepsEl = panel.querySelector('.dm-steps');
      panel.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.demo) { this.mac.viewport.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); this.runDemo(+button.dataset.demo); }
        if (button.hasAttribute('data-stop')) { this.stop(true); if (this.recording) this.stopWatch(); }
        if (button.hasAttribute('data-talk')) this.showPhrases(true, true);
        if (button.hasAttribute('data-sound')) { soundOn = !soundOn; storage.set('dottie-mac-sound', soundOn); if (!soundOn && currentAudio) currentAudio.pause(); controllers.forEach(controller => controller.updatePanel()); }
        if (button.hasAttribute('data-reset')) { this.stop(false); this.mac.reset(); }
        if (button.hasAttribute('data-watch')) { if (this.recording) this.stopWatch(); else { this.startWatch(); playLine('watch_start'); this.card(`<small>DOTTIE</small>${esc(lineText('watch_start'))}`); setTimeout(() => { if (!this.cardLocked) this.card(null); }, 3200); } }
        if (button.dataset.run != null) { this.mac.viewport.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); this.say('job_run'); this.runJob(this.jobs[+button.dataset.run]); }
        if (button.dataset.del != null) this.deleteJob(+button.dataset.del);
      });
      this.updatePanel();
    }
    updatePanel() {
      if (!this.panel) return;
      const sound = this.panel.querySelector('[data-sound]');
      if (sound) sound.textContent = soundOn ? '🔊 Voice on' : '🔇 Voice off';
      const stop = this.panel.querySelector('[data-stop]');
      if (stop) stop.disabled = !this.busy && !this.recording;
      this.panel.querySelectorAll('[data-demo]').forEach(button => button.classList.toggle('on', +button.dataset.demo === this.activeDemo));
      const watch = this.panel.querySelector('[data-watch]');
      if (watch) { watch.textContent = this.recording ? '✓ Done' : '● Watch me'; watch.classList.toggle('main', !!this.recording); watch.classList.toggle('rec', !this.recording); }
      const jobs = this.panel.querySelector('.dm-jobs');
      if (jobs) jobs.innerHTML = this.jobs.length ? this.jobs.map((job, index) => `<span class="dm-job">${esc(job.name)} <span style="color:var(--faint-text);font-size:12px">${job.steps.length} steps</span><button class="run" data-run="${index}">▶ Do it</button><button class="del" data-del="${index}" aria-label="Forget ${esc(job.name)}">✕</button></span>`).join('') : '';
    }
  }

  /* ---------------- talking: one listener for the whole page ---------------- */
  const Voice = {
    holding: null,
    pick() {
      const ready = controllers.slice().sort((a, b) => b.mac.inView() - a.mac.inView());
      return ready[0] && ready[0].mac.inView() > 0.3 ? ready[0] : null;
    },
    controllerOf(kind) {
      let found = controllers.find(controller => controller.kind === kind);
      if (!found) { const mount = document.querySelector(`.dm-mount[data-mac="${kind}"]`); if (mount) found = DM.boot(mount); }
      return found;
    },
    surface: null,
    start() {
      const controller = this.pick();
      this.target = controller;
      this.transcript = '';
      this.finalText = '';
      this.problem = '';
      const session = this.session = { live: true };
      if (controller) controller.listenUI(true); else PagePop.show(true);
      if (Ears.webSpeechBroken) Ears.loadWhisper();
      this.earsReady = Ears.begin(session).then(state => {
        if (state === 'blocked') this.problem = 'The microphone is blocked for this page. Allow it from the icon in the address bar, or tap a phrase.';
        if (state === 'no-mic') this.problem = 'I can’t find a microphone. Check System Settings → Privacy → Microphone for your browser, or tap a phrase.';
        if (this.problem && session.live) this.heard('', this.problem);
        return state;
      });
      if (Ears.webSpeechBroken) return;
      try {
        const recognition = new SpeechRecognizer();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = true;
        recognition.onresult = event => {
          let finalText = '', interim = '';
          for (let index = 0; index < event.results.length; index++) {
            const result = event.results[index];
            if (result.isFinal) finalText += result[0].transcript; else interim += result[0].transcript;
          }
          this.finalText = finalText;
          this.transcript = (finalText + ' ' + interim).trim();
          this.heard('“' + this.transcript + '”');
        };
        recognition.onerror = event => {
          // network / service errors mean this browser's speech service doesn't work here (Opera, Brave,
          // offline Chrome): Whisper takes over for this hold and every hold after it
          if (event.error === 'network' || event.error === 'service-not-allowed' || event.error === 'language-not-supported') { Ears.webSpeechBroken = true; Ears.loadWhisper(); }
        };
        recognition.onend = () => { if (this.endWaiter) this.endWaiter(); };
        recognition.start();
        this.recognition = recognition;
      } catch (error) { this.recognition = null; Ears.webSpeechBroken = true; Ears.loadWhisper(); }
    },
    heard(text, note) { if (this.target) this.target.heard(text, note); else PagePop.heard(text, note); },
    async stop(heldMs) {
      const controller = this.target;
      const session = this.session;
      if (session) session.live = false;
      if (controller) controller.mac.notch.classList.remove('listen');
      const stopped = [];
      if (this.recognition) {
        const recognition = this.recognition;
        this.recognition = null;
        stopped.push(new Promise(resolve => { this.endWaiter = resolve; try { recognition.stop(); } catch (error) { resolve(); } setTimeout(resolve, 1200); }));
      }
      await (this.earsReady || Promise.resolve());
      const clip = Ears.finish();
      await Promise.all(stopped);
      this.endWaiter = null;
      let text = (this.transcript || '').trim();
      const showList = () => { if (controller) controller.showPhrases(true, true); else PagePop.show(true, true); };
      if (!text && heldMs >= 450) {
        const blob = await clip;
        if (blob && this.session === session) {
          this.heard('Thinking…', Ears.whisperReady ? '' : 'Getting my ears ready. The first time takes a few seconds.');
          try { text = await Ears.transcribe(blob); } catch (error) { text = ''; this.problem = this.problem || 'I couldn’t load my ears in this browser. Try Chrome or Safari, or tap a phrase.'; }
          if (this.session !== session) return; // a newer hold started meanwhile
        }
      }
      if (text) {
        if (controller) controller.showPhrases(false); else PagePop.show(false);
        this.handle(text, controller);
      } else if (heldMs < 450) {
        showList();
      } else if (this.problem) {
        showList(); this.heard('', this.problem);
      } else {
        if (controller) { controller.showPhrases(true, true); controller.say('nohear'); } else { PagePop.show(true, true); PagePop.say('nohear'); }
      }
    },
    handle(text, controller) {
      const learn = controllers.find(entry => entry.kind === 'learn');
      if (learn && learn.pendingName && (!controller || controller === learn)) { learn.saveJob(text); return; }
      const jobs = learn ? learn.jobs : storage.get('dottie-mac-jobs-v1', []);
      const answer = route(text, jobs);
      const heardHtml = `<small>YOU SAID</small><span class="heard">“${esc(text)}”</span>`;
      const speaker = controller || null;
      const showHeard = () => { if (speaker) { speaker.card(heardHtml); } };
      showHeard();
      setTimeout(() => {
        if (answer.demos) {
          const demos = this.controllerOf('demos');
          if (!demos) return;
          if (demos.mac.inView() < 0.6) demos.mac.viewport.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          demos.runDemo(answer.demos);
          return;
        }
        if (answer.learn) {
          const learnController = this.controllerOf('learn');
          if (!learnController) return;
          if (learnController.mac.inView() < 0.5) learnController.mac.viewport.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          if (answer.line) learnController.say(answer.line);
          answer.learn(learnController);
          return;
        }
        if (answer.page) answer.page();
        if (answer.mac) {
          const target = controller || this.controllerOf('demos');
          if (target && !controller) target.mac.viewport.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          if (target) answer.mac(target);
        }
        if (answer.ui && controller) answer.ui(controller);
        if (answer.line) { if (controller && !answer.page) controller.say(answer.line); else PagePop.say(answer.line, controller); }
      }, 650);
    }
  };

  /* when no Mac is on screen, talking shows up in a small bar at the top of the page */
  const PagePop = {
    ensure() {
      if (this.el) return;
      this.el = document.createElement('div');
      this.el.className = 'dm-phrases dm-pagepop';
      this.card = document.createElement('div');
      this.card.className = 'dm-card2 dm-pagecard';
      document.body.appendChild(this.el);
      document.body.appendChild(this.card);
      this.el.addEventListener('click', event => {
        const chip = event.target.closest('[data-say]');
        if (chip) { this.show(false); Voice.handle(chip.dataset.say, null); }
        if (event.target.closest('[data-close]')) this.show(false);
      });
    },
    show(on, sticky) {
      this.ensure();
      if (!on) { this.el.classList.remove('on'); return; }
      const fake = { jobs: storage.get('dottie-mac-jobs-v1', []), sticky: !!sticky };
      this.el.innerHTML = Dottie.prototype.phrasesHtml.call(fake, '', sticky ? 'Tap a phrase, or hold <b>⌃ ⌥</b> and say it.' : null);
      this.el.classList.add('on');
    },
    heard(text, note) {
      this.ensure();
      const line = this.el.querySelector('.heard');
      if (line) line.textContent = text || 'Listening…';
      if (note) { const noteLine = this.el.querySelector('.note'); if (noteLine) noteLine.innerHTML = note; }
    },
    async say(id, controller) {
      if (controller && controller.mac.inView() > 0.3) return controller.say(id);
      this.ensure();
      const sayId = (this.sayId = (this.sayId || 0) + 1);
      this.card.innerHTML = `<small>DOTTIE</small>${esc(lineText(id))}`;
      this.card.classList.add('on');
      await playLine(id);
      await sleep(1600);
      if (this.sayId === sayId) this.card.classList.remove('on');
    }
  };

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      controllers.forEach(controller => { if (controller.busy) controller.stop(true); controller.showPhrases(false); });
      if (PagePop.el) PagePop.show(false);
    }
    if (Voice.holding || !event.ctrlKey || !event.altKey || (event.key !== 'Control' && event.key !== 'Alt')) return;
    if (!document.querySelector('.dm-screen')) return;
    Voice.holding = { at: performance.now() };
    Voice.start();
  });
  const release = event => {
    if (!Voice.holding) return;
    if (event && event.type === 'keyup' && event.key !== 'Control' && event.key !== 'Alt') return;
    const heldMs = performance.now() - Voice.holding.at;
    Voice.holding = null;
    Voice.stop(heldMs);
  };
  document.addEventListener('keyup', release);
  // a key let go while the mic prompt had focus never reaches the page: the next event shows the keys are up
  ['pointermove', 'pointerdown'].forEach(type => document.addEventListener(type, event => { if (Voice.holding && !Ears.pending && !(event.ctrlKey && event.altKey)) release(null); }, { passive: true }));
  // the mic permission prompt takes focus away; that isn't the visitor letting go
  window.addEventListener('blur', () => { if (!Ears.pending) release(null); });

  /* ---------------- starting the Macs ---------------- */
  const isPhoneOrTablet = () => window.matchMedia('(max-width: 820px)').matches || (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches);
  DM.boot = mount => {
    if (mount.dataset.booted) return controllers.find(controller => controller.mac.mount === mount);
    mount.dataset.booted = '1';
    if (isPhoneOrTablet()) {
      mount.innerHTML = `<div class="dm-gate"><img src="img/mac-preview.jpg" alt="Dottie's interactive Mac" loading="lazy" width="1200" height="764"><b>Open this on a laptop</b><p>This part is a whole Mac you can touch, talk to and teach. It needs a real keyboard and mouse, so come back on a laptop or desktop.</p></div>`;
      return null;
    }
    const mac = new DM.DottieMac(mount, { kind: mount.dataset.mac });
    return new Dottie(mac, mount.dataset.mac);
  };
  function bootAll() {
    const mounts = document.querySelectorAll('.dm-mount[data-mac]');
    if (!('IntersectionObserver' in window)) { mounts.forEach(DM.boot); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { DM.boot(entry.target); observer.unobserve(entry.target); } }), { rootMargin: '900px 0px' });
    mounts.forEach(mount => observer.observe(mount));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll); else bootAll();
  DM.controllers = controllers;
})();
