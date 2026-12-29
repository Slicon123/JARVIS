// Runs inside the tested page. PT.text() what is readable now, PT.audit() measured UI problems on this screen.
window.PT = (() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || e.closest('[aria-hidden=true],[inert],[hidden]')) return false; return e.checkVisibility ? e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) : true; };
  const WIDE = () => document.documentElement.clientWidth; // innerWidth grows when the page itself is too wide
  const inView = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < WIDE();
  const name = (e) => (e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.getAttribute('placeholder') || e.textContent || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
  const TAP = 'button,a[href],summary,select,input:not([type=hidden]),textarea,[role=button],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=link],[role=menuitem],[onclick]';
  // Only the layer on top counts: a sheet or dialog hides what is behind it from the finger.
  const top = () => [...document.querySelectorAll('[aria-modal=true],[role=dialog],dialog[open]')].filter(vis).at(-1) || document;
  const taps = () => [...top().querySelectorAll(TAP)].filter(vis);
  const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
  const texts = () => [...document.querySelectorAll('body *')].filter((e) => !/^(STYLE|SCRIPT|NOSCRIPT)$/.test(e.tagName) && own(e) && vis(e));
  const text = () => texts().filter((e) => inView(e.getBoundingClientRect())).map(own).join(' · ');
  const rgba = (s) => { const m = (s || '').match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]] : [0, 0, 0, 0]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  // The colour really behind an element. null = a picture or gradient, which cannot be judged from CSS.
  const behind = (e) => { const stack = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; } } let c = [255, 255, 255, 1]; for (const s of stack.reverse()) c = over(s, c); return c; };
  function audit() {
    const out = { contrast: [], small: [], close: [], unnamed: [], cut: [], off: [], sizes: {}, caps: [] };
    for (const e of texts()) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!inView(r)) continue;
      const t = own(e).slice(0, 40), px = parseFloat(s.fontSize), bold = +s.fontWeight >= 700;
      (out.sizes[px + '/' + s.fontWeight] ??= []).push(t);
      const bg = behind(e), need = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;
      if (bg && !e.closest('[aria-disabled=true],:disabled')) { const c = ratio(over(rgba(s.color), bg), bg); if (c < need) out.contrast.push(`${t} ${c.toFixed(2)} (needs ${need})`); }
      if ((s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none') && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.cut.push(t);
      if (r.right > WIDE() + 1 || r.left < -1) { let p = e.parentElement, sc = false; while (p) { const q = getComputedStyle(p); if (/auto|scroll/.test(q.overflowX) && p.scrollWidth > p.clientWidth + 1) { sc = true; break; } p = p.parentElement; } if (!sc) out.off.push(t); }
      if (/[A-Z]{3}/.test(t) && t === t.toUpperCase()) out.caps.push(t);
    }
    for (const e of document.querySelectorAll('input,textarea')) if (vis(e) && inView(e.getBoundingClientRect()) && e.scrollWidth > e.clientWidth + 1) out.cut.push('field ' + name(e) + '=' + e.value);
    const reach = (e) => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return h && (e === h || e.contains(h)); };
    const list = taps().filter((e) => inView(e.getBoundingClientRect()) && reach(e)).map((e) => ({ e, n: name(e), r: e.getBoundingClientRect() }));
    for (const { e, n, r } of list) { if (!n) out.unnamed.push(e.outerHTML.slice(0, 80)); if (r.width < 44 || r.height < 44) out.small.push(`${n.slice(0, 40)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if (a.e.contains(b.e) || b.e.contains(a.e) || a.e.parentElement === b.e.parentElement || a.e.parentElement.parentElement === b.e.parentElement.parentElement) return; const dx = Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right), dy = Math.max(a.r.top, b.r.top) - Math.min(a.r.bottom, b.r.bottom); if (Math.max(dx, dy) < 4 && Math.min(a.r.height, b.r.height, a.r.width, b.r.width) < 48) out.close.push(`${a.n.slice(0, 24)} | ${b.n.slice(0, 24)}`); }));
    for (const k in out.sizes) out.sizes[k] = [...new Set(out.sizes[k])].slice(0, 4).join(' | ');
    return out;
  }
  const find = (label, nth, list) => { const t = label.toLowerCase(), N = list.map((e) => [e, name(e).toLowerCase()]); for (const f of [(n) => n === t, (n) => n.startsWith(t), (n) => n.includes(t)]) { const m = N.filter(([, n]) => f(n)); if (m.length) return (m.at(nth) || m[0])[0]; } };
  async function aim(label, nth) {
    let e = find(label, nth, taps()); if (!e) return { missing: taps().map(name).filter(Boolean).map((x) => x.slice(0, 32)).join(' | ') };
    let r = e.getBoundingClientRect(), scrolled = false; if (r.top < 60 || r.bottom > innerHeight - 90 || r.left < 0 || r.right > WIDE()) { e.scrollIntoView({ block: 'center', inline: 'center' }); await wait(250); const q = e.getBoundingClientRect(); scrolled = Math.abs(q.top - r.top) + Math.abs(q.left - r.left) > 4; r = q; }
    // Middle first. A backdrop is covered there by its own sheet, so a person taps the free edge instead.
    let hit, on = null; const spots = [[.5, .5], [.5, .08], [.5, .92], [.08, .5], [.92, .5]].map(([a, b]) => [r.x + r.width * a, r.y + r.height * b]);
    for (const [x, y] of spots) { const h = document.elementFromPoint(x, y); hit ??= h; if (h && (h === e || e.contains(h))) { on = [x, y]; break; } }
    const [x, y] = on || spots[0];
    return { x, y, name: name(e).slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), scrolled, disabled: e.getAttribute('aria-disabled') === 'true' || !!e.disabled, covered: on ? '' : hit ? name(hit).slice(0, 40) || hit.tagName : 'nothing' };
  }
  async function fill(label, v, nth) {
    const e = find(label, nth, [...top().querySelectorAll('input,textarea,select')].filter(vis)); if (!e) throw new Error('no field "' + label + '"');
    e.scrollIntoView({ block: 'center' }); e.focus(); await wait(60);
    const P = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : e.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, v); for (const k of ['input', 'change']) e.dispatchEvent(new Event(k, { bubbles: true })); await wait(60); e.blur(); return e.value;
  }
  const scroll = (y) => { const l = [...top().querySelectorAll('*'), document.scrollingElement].filter((e) => e && e.scrollHeight > e.clientHeight + 20 && (e === document.scrollingElement || (/auto|scroll/.test(getComputedStyle(e).overflowY) && vis(e)))); l.forEach((e) => (e.scrollTop = y)); return l.length; };
  // Rough picture of a large system font. The real thing still needs a real phone.
  // Call it again after every screen change: the first size is remembered, so it never grows twice.
  const first = new WeakMap();
  const bigText = (k) => {
    const list = [...texts(), ...[...document.querySelectorAll('input,textarea')].filter(vis)];
    for (const e of list) if (!first.has(e) || (e.style.fontSize !== first.get(e).set && e.style.fontSize)) { const s = getComputedStyle(e); first.set(e, { f: parseFloat(s.fontSize), l: parseFloat(s.lineHeight) }); }
    for (const e of list) { const o = first.get(e), by = Math.min(k, o.f >= 30 ? 1.2 : o.f >= 20 ? 1.3 : k); e.style.fontSize = o.f * by + 'px'; if (o.l) e.style.lineHeight = o.l * by + 'px'; o.set = e.style.fontSize; }
    return list.length;
  };
  return { text, audit, aim, fill, scroll, bigText, taps, name, vis, buttons: () => taps().map(name).filter(Boolean) };
})();
