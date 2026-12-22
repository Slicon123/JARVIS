/* Dompet Bryan — motion layer. Pure presentation: it reads the DOM that app.js / sheets.js render and
   animates between states. It never changes data, so the app works the same with this file removed.

   - FLIP: keyed elements (wallet cards, bills, transaction rows, page blocks) glide from where they were
     to where the new render put them, on the measured spring. A block that grows is unclipped.
   - Rolling digits: money figures that change roll in, right to left.
   - Page change: the old page fades out as a ghost first, then the new one fades in (CSS #view.enter).
   - Sheet: drag the header down to dismiss; a fling closes it with the finger's speed.
   - Wallet stack: the front card tilts under the finger with a moving glare; pulling the stack down at
     the top of the page fans the cards apart and they spring back.
   - Wallet card: drag it sideways or slantwise, or hold and move any way, to turn it with the finger; it always lands upright.
   - Segmented controls: one thumb slides between options. */
(function () {
  'use strict';
  var D = window.DB, X = window.DBX;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  function ease(name) {
    var v = getComputedStyle(root).getPropertyValue('--' + name).trim();
    return v || 'cubic-bezier(.32, .72, 0, 1)';
  }
  var canAnimate = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  function anim(el, kf, o) { if (canAnimate && !RM) { try { return el.animate(kf, o); } catch (e) { /* old webview */ } } return null; }

  // ================= FLIP across renders =================
  var DEEP = '.wcard, .bill, .tx';
  var ROLL = '.w-bal, .w-val, .sum-big, .cell-v, .donut-mid b, .amt-big output';
  function deepKey(el) {
    if (el.classList.contains('wcard')) return 'w:' + (el.dataset.id || 'add');
    if (el.classList.contains('bill')) { var b = el.querySelector('[data-act="bill-open"]'); return b ? 'b:' + b.dataset.v : null; }
    if (el.classList.contains('tx')) return el.dataset.id ? 't:' + el.dataset.id : null;
    return null;
  }
  function measure(view) {
    var out = {}, n = 0, vh = window.innerHeight || 800;
    Array.prototype.forEach.call(view.querySelectorAll(DEEP), function (el) {
      var k = deepKey(el); if (!k || out[k]) return;
      var r = el.getBoundingClientRect();
      out[k] = { el: el, x: r.left, y: r.top, w: r.width, h: r.height, vis: r.bottom > -40 && r.top < vh + 40 }; n++;
    });
    // top-level blocks that hold no keyed element move as a whole
    Array.prototype.forEach.call(view.children, function (el, i) {
      if (el.querySelector(DEEP) || el.matches(DEEP)) return;
      var k = 'c:' + el.tagName + '.' + (el.className || '').split(' ')[0] + ':' + i;
      var r = el.getBoundingClientRect();
      out[k] = { el: el, x: r.left, y: r.top, w: r.width, h: r.height, vis: r.bottom > -40 && r.top < vh + 40, block: true }; n++;
    });
    out._n = n;
    return out;
  }
  function rolls(view) {
    var out = {}, seen = {};
    Array.prototype.forEach.call(view.querySelectorAll(ROLL), function (el) {
      var host = el.closest('.wcard'), k = (host ? 'w:' + host.dataset.id : 'v') + '|' + el.className + '|' + el.tagName;
      seen[k] = (seen[k] || 0) + 1;
      out[k + '#' + seen[k]] = { el: el, text: lastText(el) };
    });
    return out;
  }
  function lastText(el) {
    var t = null;
    (function walk(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3 && /\d/.test(c.nodeValue)) t = c; else if (c.nodeType === 1 && c.tagName !== 'SMALL') walk(c); } })(el);
    return t;
  }
  function rollIn(node, oldText) {
    var nu = node.nodeValue, old = oldText || '';
    if (nu === old) return;
    var frag = document.createDocumentFragment(), changed = 0;
    for (var i = 0; i < nu.length; i++) {
      var fromRight = nu.length - 1 - i, oc = old.charAt(old.length - 1 - fromRight), ch = nu.charAt(i);
      if (ch === oc || ch === ' ') { frag.appendChild(document.createTextNode(ch)); continue; }
      var s = document.createElement('span');
      s.className = 'rl'; s.textContent = ch;
      s.style.animationDelay = (fromRight * 22) + 'ms';
      frag.appendChild(s); changed++;
    }
    if (changed) node.parentNode.replaceChild(frag, node);
  }

  var Motion = {
    before: function (view, pageChange) {
      if (RM || !canAnimate) return null;
      var old = document.getElementById('ghost'); if (old) old.remove();
      if (pageChange) {
        // the old page leaves as a picture of itself
        if (view.firstElementChild) {
          // only what is on screen is copied: History can hold a hundred rows nobody sees leave
          var r = view.getBoundingClientRect(), g = view.cloneNode(false), vh = window.innerHeight || 800, top = null;
          Array.prototype.forEach.call(view.children, function (el) {
            var b = el.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) return;
            if (top === null) top = b.top;
            var c = el.cloneNode(true); if (top === b.top) c.style.marginTop = '0'; g.appendChild(c);
          });
          g.id = 'ghost'; g.removeAttribute('class');
          g.setAttribute('aria-hidden', 'true');
          var cs = getComputedStyle(view);
          g.style.cssText = 'box-sizing:border-box;top:' + (top === null ? 0 : top) + 'px;left:' + r.left + 'px;width:' + r.width + 'px;margin:0;padding:0 ' + cs.paddingRight + ' 0 ' + cs.paddingLeft;
          g.style.setProperty('--o', cs.opacity); // tapped again while the page was still fading in: leave from there, no flash
          document.body.appendChild(g);
          g.addEventListener('animationend', function () { g.remove(); });
          setTimeout(function () { g.remove(); }, 3000);
        }
        return null;
      }
      return { view: view, rects: measure(view), rolls: rolls(view) };
    },
    after: function (mo) {
      var view = mo.view, before = mo.rects, now = measure(view), sp = ease('spring');
      var added = 0;
      Object.keys(now).forEach(function (k) {
        if (k === '_n') return;
        var a = now[k], b = before[k], el = a.el;
        if (!b) {
          // something new appeared among things that were already there
          if (before._n > 0 && !a.block && a.vis) anim(el, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: ease('bounce'), delay: Math.min(added++, 6) * 40, fill: 'backwards' });
          return;
        }
        var dx = b.x - a.x, dy = b.y - a.y, dh = b.h - a.h;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(dh) < 1) return;
        if (!a.vis && !b.vis) return;
        var t0 = 'translate(' + dx + 'px,' + dy + 'px)';
        var kf;
        if (k.charAt(0) === 'w' && dy < -40 && el.getAttribute('aria-current') === 'true') {
          // a wallet card travelling to the front lifts a little on the way (follow-through)
          kf = [{ transform: t0 }, { transform: 'translate(' + dx * 0.35 + 'px,' + dy * 0.35 + 'px) scale(1.03)', offset: 0.45 }, { transform: 'none' }];
          anim(el, kf, { duration: 640, easing: 'cubic-bezier(.32, .72, 0, 1)' });
          return;
        }
        kf = [{ transform: t0 }, { transform: 'none' }];
        if (dh < -1) {
          // grew: reveal the new part instead of snapping open
          var rad = getComputedStyle(el).borderTopLeftRadius || '0px';
          kf[0].clipPath = 'inset(0 0 ' + (-dh) + 'px 0 round ' + rad + ')';
          kf[1].clipPath = 'inset(0 0 0 0 round ' + rad + ')';
        }
        anim(el, kf, { duration: 560, easing: sp });
      });
      var nr = rolls(view);
      Object.keys(nr).forEach(function (k) {
        var o = mo.rolls[k], n = nr[k];
        if (o && o.text && n.text && o.text.nodeValue !== n.text.nodeValue) rollIn(n.text, o.text.nodeValue);
      });
    }
  };
  // ================= Overview: picking a month on the bar chart =================
  // before(): where the amount label and the selected bar were; after(): the label glides to the new bar,
  // the new bar springs up, the old one dims, and the month's lists below rise in one after another.
  Motion.ovBefore = function () {
    var em = document.querySelector('.bars .b.cur em'), b = document.querySelector('.bars .b.cur');
    return { em: em ? em.getBoundingClientRect() : null, v: b ? b.dataset.v : '' };
  };
  Motion.ovAfter = function (o) {
    if (!o || RM || !canAnimate) return;
    var b = document.querySelector('.bars .b.cur'); if (!b || b.dataset.v === o.v) return;
    var em = b.querySelector('em'), bar = b.querySelector('i'), sp = ease('spring'), bo = ease('bounce');
    if (em && o.em) {
      var r = em.getBoundingClientRect(), dx = o.em.left + o.em.width / 2 - (r.left + r.width / 2), dy = o.em.bottom - r.bottom;
      anim(em, [{ transform: 'translate(calc(-50% + ' + dx + 'px),' + dy + 'px) scale(.9)', opacity: .6 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 520, easing: sp });
    }
    if (bar) anim(bar, [{ transform: 'scaleY(.82)', transformOrigin: 'bottom' }, { transform: 'scaleY(1)', transformOrigin: 'bottom' }], { duration: 560, easing: bo });
    var old = o.v && document.querySelector('.bars .b[data-v="' + o.v + '"] i');
    if (old) anim(old, [{ backgroundColor: getComputedStyle(bar).backgroundColor }, { backgroundColor: getComputedStyle(old).backgroundColor }], { duration: 420, easing: 'ease-out' });
    var rows = document.querySelectorAll('#view .rows > .li, #view .sec-h');
    Array.prototype.forEach.call(rows, function (el, i) {
      if (i > 14) return;
      anim(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: sp, delay: 60 + i * 35, fill: 'backwards' });
    });
  };
  window.Motion = Motion;
  Motion._placeThumb = function (seg) { placeThumb(seg, true); };

  // ================= sheet: drag to dismiss =================
  var sheet = document.getElementById('sheet'), scrim = document.getElementById('sheet-scrim'), drag = null, eatClick = false;
  function rubber(d) { return 24 * Math.log(1 + d / 24); }
  sheet.addEventListener('pointerdown', function (e) {
    if (RM || !sheet.classList.contains('on') || e.button > 0) return;
    if (!e.target.closest('.sh-top')) return;
    drag = { id: e.pointerId, y0: e.clientY, x0: e.clientX, on: false, h: sheet.offsetHeight, y: 0, raf: 0, pts: [[e.timeStamp, e.clientY]] };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dy = e.clientY - drag.y0, dx = e.clientX - drag.x0;
    if (!drag.on) {
      if (Math.abs(dy) < 6) return;
      if (Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
      drag.on = true; drag.back = flattenSelects(); sheet.style.transition = 'none'; scrim.style.transition = 'none';
    }
    drag.y = dy;
    if (!drag.raf) drag.raf = requestAnimationFrame(paintDrag);
    drag.pts.push([e.timeStamp, e.clientY]); if (drag.pts.length > 5) drag.pts.shift();
  });
  // Chrome paints the whole form again on every move while a <select> is in it, so a plain copy stands in during the drag
  function flattenSelects() {
    var l = Array.prototype.filter.call(sheet.querySelectorAll('select'), function (s) { return s.offsetHeight > 0; }).map(function (s) {
      var c = document.createElement('div'), o = s.options[s.selectedIndex];
      c.className = s.className; c.textContent = o ? o.text : ''; c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'height:' + s.offsetHeight + 'px;display:flex;align-items:center';
      return [s, c];
    });
    l.forEach(function (p) { p[0].parentNode.insertBefore(p[1], p[0]); p[0].style.display = 'none'; });
    return function () { l.forEach(function (p) { p[1].remove(); p[0].style.display = ''; }); };
  }
  // one move per frame, and nothing is measured on the way: the height was taken when the finger landed
  function paintDrag() {
    if (!drag) return;
    drag.raf = 0;
    sheet.style.transform = 'translateY(' + (drag.y > 0 ? drag.y : -rubber(-drag.y)) + 'px)';
    scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, drag.y) / Math.max(200, drag.h)));
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; if (d.raf) { cancelAnimationFrame(d.raf); paintDrag(); } drag = null; // let go from exactly where the finger is
    if (!d.on) return;
    d.back();
    eatClick = true; setTimeout(function () { eatClick = false; }, 0);
    var p = d.pts, v = 0;
    if (p.length > 1) v = (p[p.length - 1][1] - p[0][1]) / Math.max(1, p[p.length - 1][0] - p[0][0]); // px per ms
    var dy = e.clientY - d.y0, h = d.h;
    sheet.style.transition = ''; scrim.style.transition = ''; scrim.style.opacity = '';
    if (e.type !== 'pointercancel' && (dy > h * 0.28 || (v > 0.45 && dy > 16))) {
      // keep the finger's momentum: the faster the fling, the shorter the exit
      var dur = Math.round(Math.max(160, Math.min(380, (h - dy) / Math.max(v, 0.9))));
      sheet.style.transition = 'transform ' + dur + 'ms cubic-bezier(.2, .7, .3, 1), visibility 0s linear ' + dur + 'ms';
      sheet.style.transform = '';
      X.closeSheet();
      setTimeout(function () { sheet.style.transition = ''; }, dur + 40);
    } else {
      sheet.style.transform = ''; // settles back on the open spring
    }
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('click', function (e) { if (eatClick) { e.stopPropagation(); e.preventDefault(); eatClick = false; } }, true);

  // ================= wallet stack: tilt + glare, pull to fan =================
  var tilt = null;
  document.addEventListener('pointerdown', function (e) {
    if (RM) return;
    var c = e.target.closest && e.target.closest('.wcard[aria-current="true"]');
    if (!c) return;
    tilt = { el: c, id: e.pointerId };
    moveTilt(e);
  });
  function moveTilt(e) {
    if (!tilt || e.pointerId !== tilt.id) return;
    var r = tilt.el.getBoundingClientRect();
    var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    tilt.el.classList.add('tilt');
    tilt.el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    tilt.el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    tilt.el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * 9).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 11).toFixed(2) + 'deg) scale(.985)';
  }
  document.addEventListener('pointermove', moveTilt);
  function endTilt(e) {
    if (!tilt || (e && e.pointerId !== tilt.id)) return;
    var el = tilt.el; tilt = null;
    el.classList.remove('tilt'); el.style.transform = '';
  }
  document.addEventListener('pointerup', endTilt);
  document.addEventListener('pointercancel', endTilt);

  // ================= wallet card: pick it up and turn it =================
  // Drag the front card sideways or slantwise, or hold it and then move any way at all: it lifts and turns with the finger.
  // Let go and it falls upright on the nearer side; a flick is enough. One loop draws drag, spring and float, so nothing jumps.
  // The turn is a vector (ax, ay) in degrees from the side it started on: its direction is where the finger went, its length how
  // far the card has turned. Past 90 the other side is shown, turned back by 180 about the same line, so 180 is always upright,
  // whichever way it went, and there is one face at a time: no 3D layers are kept.
  var press = null, card = null, TX = 0.72, TY = 0.55; // half a turn, as a share of the card's width: sideways, up and down
  function frontCard(id) { return Array.prototype.filter.call(document.querySelectorAll('.wstack .wcard'), function (c) { return c.dataset.id === id; })[0]; }
  function side(c, back) {
    if (c.classList.contains('flip') === back) return;
    var l = c.getAttribute('aria-label'); c.setAttribute('aria-label', c.dataset.other || l); c.dataset.other = l;
    c.classList.toggle('flip', back);
  }
  function lift(id) { // the card starts to move; it may still be settling from the last time
    if (card && card.id === id) return card;
    if (card) drop();
    card = { id: id, el: null, base: D.S.flip === id, ax: 0, ay: 0, vx: 0, vy: 0, tx: 0, ty: 0, x: 0, y: 0, up: 0, held: false, gx: 0, gy: 0, t: 0 };
    if (!RM && canAnimate) requestAnimationFrame(frame);
    return card;
  }
  function wear(c) {
    c.el = frontCard(c.id); if (!c.el) return;
    if (c.el.getAnimations) c.el.getAnimations().forEach(function (x) { x.cancel(); });
    c.el.classList.add('held');
    c.shine = document.createElement('span'); c.shine.className = 'w-shine'; c.el.appendChild(c.shine);
  }
  function drop() {
    var c = card; card = null; if (!c || !c.el) return;
    c.el.style.transform = ''; c.el.classList.remove('held'); if (c.shine) c.shine.remove();
    side(c.el, D.S.flip === c.id);
  }
  function rebase(c) { // measure from the side it shows now, so a turn is never more than half way round
    var l = Math.hypot(c.ax, c.ay); if (l <= 90) return;
    c.ax -= c.ax / l * 180; c.ay -= c.ay / l * 180; c.base = !c.base;
  }
  function soft(v, max) { return max * (1 - Math.exp(-Math.abs(v) / max)) * (v < 0 ? -1 : 1); }
  function near(from, to, dt, tau) { return from + (to - from) * (1 - Math.exp(-dt / tau)); }
  function frame(t) {
    var c = card; if (!c) return;
    if (!c.el || !c.el.isConnected) wear(c); // a sync may have drawn the page again
    if (!c.el || D.S.wsel !== c.id || D.S.page !== 'wallet') { drop(); return; }
    var dt = c.t ? Math.min(0.034, Math.max(0.001, (t - c.t) / 1000)) : 0.016; c.t = t;
    if (c.held) {
      var nx = near(c.ax, c.tx, dt, 0.028), ny = near(c.ay, c.ty, dt, 0.028);
      c.vx = near(c.vx, (nx - c.ax) / dt, dt, 0.03); c.vy = near(c.vy, (ny - c.ay) / dt, dt, 0.03); c.ax = nx; c.ay = ny;
    } else for (var i = 0; i < 4; i++) {
      c.vx += (-150 * (c.ax - c.tx) - 18 * c.vx) * dt / 4; c.vy += (-150 * (c.ay - c.ty) - 18 * c.vy) * dt / 4;
      c.ax += c.vx * dt / 4; c.ay += c.vy * dt / 4;
    }
    c.up = near(c.up, c.held ? 1 : 0, dt, c.held ? 0.07 : 0.12);
    c.x = near(c.x, c.held ? soft(c.gx * 0.2, 34) : 0, dt, 0.06); c.y = near(c.y, c.held ? soft(c.gy * 0.24, 34) : 0, dt, 0.06);
    if (!c.held && Math.hypot(c.ax - c.tx, c.ay - c.ty) < 0.3 && Math.hypot(c.vx, c.vy) < 6 && c.up < 0.01) { drop(); return; }
    var l = Math.hypot(c.ax, c.ay), k = l > 90 ? 1 - 180 / l : 1, sx = c.ax * k, sy = c.ay * k, s = Math.hypot(sx, sy);
    side(c.el, l > 90 ? !c.base : c.base);
    c.el.style.transform = 'perspective(900px) translate3d(' + c.x.toFixed(1) + 'px,' + (c.y - 12 * c.up).toFixed(1) + 'px,0) rotate3d(' + (s ? (-sy / s).toFixed(4) + ',' + (sx / s).toFixed(4) : '0,1') + ',0,' + s.toFixed(2) + 'deg) scale(' + (1 + 0.04 * c.up).toFixed(4) + ')';
    c.shine.style.transform = 'translateX(' + ((sx + sy) * 0.95).toFixed(1) + '%)'; c.shine.style.opacity = Math.min(1, s / 28 + 0.25 * c.up).toFixed(2);
    requestAnimationFrame(frame);
  }
  function settle(c, x, y) { // (0, 0) falls back; any other direction carries on to the other side
    var l = Math.hypot(x, y);
    c.held = false; c.tx = l ? x / l * 180 : 0; c.ty = l ? y / l * 180 : 0;
    var back = l ? !c.base : c.base; D.S.flip = back ? c.id : '';
    if (RM || !canAnimate) { c.el = frontCard(c.id); if (c.el) side(c.el, back); card = null; }
  }
  Motion.flip = function (id) { // a tap, the menu key
    if (!frontCard(id)) return;
    var c = lift(id), want = D.S.flip !== id; if (c.held) return;
    rebase(c); if (want === c.base) settle(c, 0, 0); else if (Math.hypot(c.ax, c.ay) > 20) settle(c, c.ax, c.ay); else settle(c, want ? 1 : -1, 0);
  };
  function take() { // from here on the finger has the card
    var c = lift(press.card); press.on = true; endTilt();
    rebase(c); c.held = true; c.vx = c.vy = c.gx = c.gy = 0; // caught in mid-turn it stops right there
    c.tx = press.ax = c.ax; c.ty = press.ay = c.ay;
  }
  function letGo(e) {
    if (!press || (e && e.pointerId !== press.id)) return;
    var p = press; press = null; clearTimeout(p.t);
    if (!p.on || !card || card.id !== p.card) return;
    var c = card, x = c.tx, y = c.ty, q = p.pts, a = q[0], b = q[q.length - 1], go = Math.hypot(x, y) > 75;
    var dt = b[0] - a[0], vx = dt > 0 ? (b[1] - a[1]) / dt : 0, vy = dt > 0 ? (b[2] - a[2]) / dt : 0; // the finger's own speed, px per ms
    if (e && e.timeStamp - b[0] < 60 && Math.hypot(vx, vy) > 0.3 && Math.hypot(b[1] - p.x, b[2] - p.y) > 18) { // a flick: on to the other side, or back where it came from
      go = Math.hypot(x, y) < 20 || x * vx + y * vy > 0; if (go && Math.hypot(x, y) < 20) { x = vx; y = vy; }
      var f = Math.min(400, 900 / Math.hypot(vx, vy)); c.vx = vx * f; c.vy = vy * f;
    }
    if (go && !(e && e.type === 'pointercancel')) settle(c, x, y); else settle(c, 0, 0);
    if (p.moved || Date.now() - p.at > 450) { eatClick = true; setTimeout(function () { eatClick = false; }, 60); } // that was not a tap
  }
  document.addEventListener('pointerdown', function (e) {
    var c = e.target.closest && e.target.closest('.wstack .wcard[aria-current="true"]'); if (!c || e.button > 0 || press) return;
    var p = press = { id: e.pointerId, card: c.dataset.id, w: c.offsetWidth || 360, x: e.clientX, y: e.clientY, at: Date.now(), on: false, moved: false, pts: [[e.timeStamp, e.clientX, e.clientY]] };
    if (card && card.id === p.card && !card.held) { take(); p.moved = true; return; }
    p.t = setTimeout(function () { if (press === p && !p.on) take(); }, 240);
  });
  document.addEventListener('pointermove', function (e) {
    var p = press; if (!p || e.pointerId !== p.id) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.pts.push([e.timeStamp, e.clientX, e.clientY]); while (p.pts.length > 2 && e.timeStamp - p.pts[0][0] > 90) p.pts.shift();
    if (!p.on) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 0.7) { clearTimeout(p.t); press = null; return; } // scrolling the page, or fanning the cards
      p.x = e.clientX; p.y = e.clientY; dx = dy = 0; take(); p.moved = true;
    }
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) p.moved = true;
    var x = p.ax + dx / (p.w * TX) * 180, y = p.ay + dy / (p.w * TY) * 180, l = Math.hypot(x, y);
    if (l > 180) { var m = (180 + 30 * (1 - Math.exp((180 - l) / 60))) / l; x *= m; y *= m; } // past the other side it resists
    if (card) { card.tx = x; card.ty = y; card.gx = dx; card.gy = dy; }
  });
  document.addEventListener('pointerup', letGo);
  document.addEventListener('pointercancel', letGo);
  // the phone's own long-press menu stays away; a right click or the menu key turns the card
  document.addEventListener('contextmenu', function (e) {
    var c = e.target.closest && e.target.closest('.wstack .wcard'); if (!c) return; e.preventDefault(); if (press) return;
    if (D.S.wsel !== c.dataset.id) X.ACT.wsel(c); Motion.flip(c.dataset.id);
  });

  var fan = null;
  document.addEventListener('touchstart', function (e) {
    if (RM || e.touches.length !== 1) return;
    var st = e.target.closest && e.target.closest('.wstack');
    if (!st || (window.scrollY || 0) > 2) return;
    fan = { st: st, y0: e.touches[0].clientY, x0: e.touches[0].clientX, on: false, r: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (press && press.on) { fan = null; if (e.cancelable) e.preventDefault(); return; } // the card is in the hand: the page stays still
    if (!fan) return;
    var dy = e.touches[0].clientY - fan.y0, dx = e.touches[0].clientX - fan.x0;
    if (!fan.on) {
      if (Math.abs(dy) < 8) return;
      if (dy < 0 || Math.abs(dx) > Math.abs(dy)) { fan = null; return; }
      fan.on = true; endTilt();
      fan.cards = Array.prototype.slice.call(fan.st.querySelectorAll('.wcard'));
      fan.after = []; for (var s = fan.st.nextElementSibling; s; s = s.nextElementSibling) fan.after.push(s);
      fan.cards.concat(fan.after).forEach(function (el) { el.style.transition = 'none'; el.style.willChange = 'transform'; }); // own layers: moved, not painted again
    }
    e.preventDefault();
    var r = 160 * (1 - Math.exp(-dy / 260)); // resists more the further it goes
    fan.r = r;
    var n = Math.max(1, fan.cards.length - 1);
    fan.cards.forEach(function (el, i) { el.style.transform = 'translateY(' + (r * i / n).toFixed(1) + 'px)'; });
    fan.after.forEach(function (el) { el.style.transform = 'translateY(' + r.toFixed(1) + 'px)'; });
  }, { passive: false });
  function endFan() {
    if (!fan) return;
    var f = fan; fan = null;
    if (!f.on) return;
    var b = ease('bounce');
    f.cards.concat(f.after).forEach(function (el) {
      var from = el.style.transform;
      el.style.transition = ''; el.style.transform = '';
      anim(el, [{ transform: from }, { transform: 'none' }], { duration: 700, easing: b });
    });
    setTimeout(function () { if (!fan || !fan.on) f.cards.concat(f.after).forEach(function (el) { el.style.willChange = ''; }); }, 750);
    // a pull from the cards also swallows the tap that would select one
    eatClick = true; setTimeout(function () { eatClick = false; }, 60);
  }
  document.addEventListener('touchend', endFan);
  document.addEventListener('touchcancel', endFan);

  // ================= segmented controls: sliding thumb =================
  function placeThumb(seg, instant) {
    var on = seg.querySelector('input:checked'); if (!on) return;
    var span = on.nextElementSibling; if (!span || !span.offsetWidth) return;
    if (instant) seg.classList.add('no-tr');
    seg.style.setProperty('--sx', (span.parentNode.offsetLeft) + 'px');
    seg.style.setProperty('--sw', span.offsetWidth + 'px');
    seg.classList.add('thumb');
    if (instant) requestAnimationFrame(function () { requestAnimationFrame(function () { seg.classList.remove('no-tr'); }); });
  }
  function initSegs(scope) { Array.prototype.forEach.call((scope || document).querySelectorAll('.seg:not(.thumb)'), function (s) { placeThumb(s, true); }); }
  document.addEventListener('change', function (e) { var seg = e.target.closest && e.target.closest('.seg'); if (seg) placeThumb(seg, false); });
  if (typeof MutationObserver !== 'undefined') {
    // measure right away (the observer runs before paint), so the thumb never shows on the wrong option
    var mo = new MutationObserver(function () { initSegs(sheet); initSegs(document.getElementById('view')); });
    mo.observe(sheet, { childList: true });
    mo.observe(document.getElementById('view'), { childList: true });
  }
  window.addEventListener('resize', function () { Array.prototype.forEach.call(document.querySelectorAll('.seg.thumb'), function (s) { placeThumb(s, true); }); });

  // ================= keypad: the amount answers each press =================
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('.key');
    if (!k) return;
    var out = document.getElementById('t-amt'); if (!out) return;
    var back = k.dataset.v === '⌫';
    anim(out, [{ transform: back ? 'scale(.95)' : 'scale(1.06)' }, { transform: 'none' }], { duration: 420, easing: ease('bounce') });
  });

})();
