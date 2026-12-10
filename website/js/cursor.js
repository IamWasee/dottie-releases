/* Dottie's cursor on every page: the gold-pink-purple pointer trails the visitor's own
   cursor across the whole site. Inside an interactive Mac (.dm-viewport) the Mac's own
   Dottie cursor takes over, so this one fades out there. Off on touch screens. */
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = '.dt-cur{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;width:30px;height:34px;opacity:0;will-change:transform;' +
    'filter:drop-shadow(0 0 10px rgba(234,127,166,.55)) drop-shadow(0 4px 6px rgba(0,0,0,.5));transition:opacity .25s}' +
    '.dt-cur.on{opacity:1}.dt-cur svg{width:100%;height:100%;display:block}' +
    '.dt-cur .lbl{position:absolute;left:26px;top:26px;white-space:nowrap;padding:4px 10px;border-radius:9px;' +
    'background:linear-gradient(135deg,#f6c768,#ea7fa6 55%,#7b4ee8);color:#1a1020;font:600 12.5px/1.2 system-ui,-apple-system,sans-serif;' +
    'opacity:0;transform:scale(.8);transform-origin:0 0;transition:opacity .2s,transform .2s}' +
    '.dt-cur.talk .lbl{opacity:1;transform:none}.dt-cur.left .lbl{left:auto;right:26px;transform-origin:100% 0}';
  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  var el = document.createElement('div');
  el.className = 'dt-cur'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = window.DOTTIE_POINTER_SVG('dtcg') + '<span class="lbl">Hi, I’m Dottie. I follow you around.</span>';
  document.body.appendChild(el);

  var pointerX = -100, pointerY = -100, cursorX = -100, cursorY = -100, seen = false, overMac = false, greeted = false;
  addEventListener('pointermove', function (event) {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    pointerX = event.clientX; pointerY = event.clientY;
    if (!seen) { seen = true; cursorX = pointerX + 20; cursorY = pointerY + 14; }
    var target = event.target;
    overMac = !!(target && target.closest && target.closest('.dm-viewport, .dm-pagepop'));
    el.classList.toggle('on', !overMac);
    if (!greeted && !overMac) {
      greeted = true;
      try { if (sessionStorage.getItem('dottie-greeted')) return; sessionStorage.setItem('dottie-greeted', '1'); } catch (e) {}
      el.classList.add('talk'); setTimeout(function () { el.classList.remove('talk'); }, 2800);
    }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { el.classList.remove('on'); });
  addEventListener('blur', function () { el.classList.remove('on'); });

  function frame() {
    if (seen) {
      var targetX = pointerX + 20, targetY = pointerY + 14, ease = reduceMotion ? 1 : 0.16;
      cursorX += (targetX - cursorX) * ease; cursorY += (targetY - cursorY) * ease;
      el.style.transform = 'translate(' + cursorX.toFixed(1) + 'px,' + cursorY.toFixed(1) + 'px)';
      el.classList.toggle('left', cursorX > innerWidth - 300);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
