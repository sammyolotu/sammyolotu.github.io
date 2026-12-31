// Opens every object and menu item in a panel over the room.
// Without JavaScript, each link simply goes to its own page.
(() => {
  const $ = s => document.querySelector(s);
  const view = $('.room'), pan = $('.pan'), cam = $('.cam'), stage = $('.stage'), dlg = $('dialog');
  if (!dlg?.showModal) return;
  const root = document.documentElement, sheet = $('.sheet'), full = $('.bar .full'), back = $('.bar .back'), W = 2736, H = 1462;
  const room = window.room || { target: { hover: [] }, wake() {} }, title = document.title;

  // key: [page, part of page, where the camera goes]
  const routes = {
    'eye-gaze': ['projects/eye-gaze-feedback.html', '', [380, 850]],
    'cbs-airstream': ['projects/cbs-airstream.html', '', [850, 860]],
    'basketball-court': ['projects/basketball-court.html', '', [1740, 930]],
    'networth': ['projects/networth.html', '', [2380, 1000]],
    'note-revolut': ['notes.html', 'note-revolut', [2318, 362]], 'note-swoop': ['notes.html', 'note-swoop', [2398, 352]],
    'note-trading212': ['notes.html', 'note-trading212', [2666, 318]], 'note-wheely': ['notes.html', 'note-wheely', [2400, 483]],
    'archive-dsfdf': ['archive.html', 'archive-dsfdf', [1980, 790]], 'archive-hubbub': ['archive.html', 'archive-hubbub', [1102, 600]],
    'archive-kairos': ['archive.html', 'archive-kairos', [162, 497]], 'archive-korbond': ['archive.html', 'archive-korbond', [68, 940]],
    'archive-eleat': ['archive.html', 'archive-eleat', [2395, 727]],
    'about': ['about.html', '', [1345, 640]], 'experience': ['experience.html', '', [1900, 1240]],
    'contact': ['contact.html', '', [1080, 705]], 'work': ['work.html', '', null], 'notes': ['notes.html', '', [2500, 430]], 'archive': ['archive.html', '', null]
  };
  const alias = { 'product-notes': 'notes' }, small = k => k === 'contact' || k.startsWith('archive-');
  const keyOf = href => {
    const u = new URL(href, location.href), part = u.hash.slice(1);
    if (u.origin !== location.origin) return;
    return Object.keys(routes).find(k => { const [p, id] = routes[k]; return u.pathname === new URL(p, base).pathname && (id ? id === part : !routes[part]); });
  };
  const base = new URL('.', location.href);

  // ---- room: looking around ----
  const hover = matchMedia('(hover:hover) and (pointer:fine)');
  let panTo = null, panning = 0;
  const spare = () => pan.scrollWidth - pan.clientWidth;
  const centre = () => { pan.scrollLeft = spare() / 2; };
  const glide = () => {
    const d = panTo - pan.scrollLeft; panning = 0;
    if (dlg.open || Math.abs(d) < 1) return;
    pan.scrollLeft += Math.abs(d) < 14 ? Math.sign(d) : d * .07; panning = requestAnimationFrame(glide);
  };
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || dlg.open) return;
    const x = e.clientX / innerWidth * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1;
    room.aim?.(-x, -y);
    if (hover.matches && spare() > 4) { panTo = (Math.max(-1, Math.min(1, x * 1.15)) + 1) / 2 * spare(); panning ||= requestAnimationFrame(glide); }
  });
  view.addEventListener('pointerleave', () => room.aim?.(0, 0));
  const fit = () => { root.classList.toggle('wide', spare() > 4); if (!hover.matches || spare() < 4) centre(); };
  centre(); fit(); addEventListener('resize', fit);
  stage.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible') || spare() < 4) return;
    const s = e.target.getBoundingClientRect(); pan.scrollLeft += s.left + s.width / 2 - innerWidth / 2;
  });

  const majors = ['eye-gaze', 'cbs-airstream', 'basketball-court', 'networth'];
  const glow = (el, on) => {
    const k = el.dataset.key, i = majors.indexOf(k), t = room.target;
    if (i >= 0) t.hover[i] = on ? 1 : 0;
    else { t.spot = on ? 1 : 0; if (on) [t.x, t.y] = routes[k][2]; }
    room.wake();
  };
  document.querySelectorAll('.spot').forEach(el => {
    el.addEventListener('pointerenter', () => glow(el, true)); el.addEventListener('pointerleave', () => glow(el, false));
    el.addEventListener('focus', () => glow(el, true)); el.addEventListener('blur', () => glow(el, false));
  });

  // ---- room: walking up to something ----
  const still = () => !room.moving;
  const travel = at => {
    if (!at || still()) { cam.style.transform = ''; return; }
    const sw = stage.offsetWidth, sh = stage.offsetHeight, top = stage.offsetTop, vw = pan.clientWidth, vh = pan.clientHeight, sx = pan.scrollLeft, z = 1.5;
    const px = at[0] / W * sw, py = at[1] / H * sh + top;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const tx = clamp(sx + vw / 2 - px * z, sx + vw - sw * z, sx), ty = clamp(vh / 2 - py * z, vh - (top + sh) * z, -top * z);
    cam.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
  };

  // ---- panels ----
  const cache = {};
  const load = async key => {
    const [file, part] = routes[key], url = new URL(file, base);
    cache[file] ||= fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { delete cache[file]; throw e; });
    const doc = new DOMParser().parseFromString(await cache[file], 'text/html');
    const node = document.importNode(doc.querySelector(part ? '#' + part : '.case'), true), next = doc.querySelector('.next a:last-child');
    if (part) node.classList.add('case');
    if (next && !part && file.startsWith('projects/')) { const p = document.createElement('p'); p.className = 'onward'; p.append(document.importNode(next, true)); node.append(p); }
    if (root.classList.contains('day')) node.querySelectorAll('img').forEach(el => { const m = /assets\/img\/((?:scene|object)-[\w-]+|at-the-desk)\.webp$/.exec(el.getAttribute('src')); if (m) el.setAttribute('src', new URL(`assets/img/day/${m[1]}.webp`, base)); });
    for (const a of ['src', 'href', 'poster']) node.querySelectorAll(`[${a}]`).forEach(el => el.setAttribute(a, new URL(el.getAttribute(a), url).href));
    node.querySelectorAll('[id]').forEach(el => el.removeAttribute('id')); node.removeAttribute('id');
    return node;
  };
  let current = '', timer = 0;
  const show = async key => {
    const first = !dlg.open; current = key;
    root.classList.add('seen', 'visited');
    if (first) travel(routes[key][2]);
    const wait = first && !still() && routes[key][2] ? new Promise(r => setTimeout(r, 520)) : 0;
    let node;
    try { [node] = await Promise.all([load(key), wait]); } catch { location.href = new URL(routes[key][0], base) + (routes[key][1] ? '#' + routes[key][1] : ''); return; }
    if (current !== key) return;
    full.href = routes[key][0] + (routes[key][1] ? '#' + routes[key][1] : '');
    back.hidden = !((history.state?.depth || 0) > 1);
    dlg.classList.toggle('small', small(key));
    stagecraft(node); sheet.replaceChildren(node);
    const h = node.querySelector('h1,h2,h3').textContent;
    dlg.setAttribute('aria-label', h); document.title = h + ' | Sammy Olotu';
    if (!dlg.open) dlg.showModal();
    sheet.scrollTop = 0; sheet.focus({ preventScroll: true });
    clearTimeout(timer); timer = setTimeout(() => { if (dlg.open) room.open = true; }, 600);
  };
  // charts and drawings arrive as they are reached; the scene moves slower than the text
  let seer;
  const stagecraft = node => {
    sheet.style.setProperty('--s', 0); dlg.style.setProperty('--p', 0); seer?.disconnect();
    if (still()) return;
    node.querySelectorAll('svg path[fill=none]').forEach(p => p.setAttribute('pathLength', 1));
    seer = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seer.unobserve(e.target); } }), { root: sheet, rootMargin: '0px 0px -8% 0px' });
    node.querySelectorAll('figure:not(.two figure),.two,.panel,.scroll,.flow,.grid-2,.grid-3,.works>li,.jobs>li').forEach(el => { if (!el.parentElement.closest('.rise')) { el.classList.add('rise'); seer.observe(el); } });
  };
  sheet.addEventListener('scroll', () => {
    const y = sheet.scrollTop, m = sheet.scrollHeight - sheet.clientHeight;
    if (!still()) sheet.style.setProperty('--s', Math.min(y, 500)); dlg.style.setProperty('--p', m > 40 ? y / m : 0);
  }, { passive: true });
  const hide = () => {
    current = ''; document.title = title; clearTimeout(timer); room.open = false; room.wake();
    if (dlg.open) dlg.close();
    travel(null);
  };
  const sync = () => {
    const h = location.hash.slice(1), key = alias[h] || h;
    if (routes[key]) { if (key !== current) show(key); } else if (current) hide();
  };
  const dismiss = () => {
    const d = history.state?.depth || 0;
    if (d) history.go(-d); else { history.replaceState(null, '', location.pathname + location.search); hide(); }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a === full || a.hasAttribute('download') || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    const key = keyOf(a.href); if (!key) return;
    e.preventDefault(); if (key === current) return;
    history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', '#' + key); show(key);
  });
  $('.bar .close').addEventListener('click', dismiss); back.addEventListener('click', () => history.back());
  dlg.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dismiss(); });
  dlg.addEventListener('close', () => sheet.replaceChildren());
  addEventListener('popstate', sync); addEventListener('hashchange', sync);

  // ---- stop button ----
  const motion = $('.motion');
  const label = () => { motion.textContent = room.moving ? 'Stop movement' : 'Start movement'; root.classList.toggle('paused', !room.moving); root.classList.toggle('moving', room.moving); };
  if ('moving' in room) {
    try { if (localStorage.motion) room.moving = localStorage.motion === 'on'; } catch {}
    motion.hidden = false; label();
    motion.addEventListener('click', () => { room.moving = !room.moving; try { localStorage.motion = room.moving ? 'on' : 'off'; } catch {} label(); room.wake(); });
  }

  // ---- day or dusk: follows the visitor's clock until they choose ----
  const light = $('.light'), still2 = $('.stage > img');
  const name = () => { light.textContent = root.classList.contains('day') ? 'Switch to dusk' : 'Switch to day'; };
  light.hidden = false; name();
  light.addEventListener('click', () => {
    const m = root.classList.toggle('day') ? 'day' : 'dusk'; try { localStorage.light = m; } catch {}
    root.classList.add('seen'); name(); still2.src = `./assets/room/${m}/room-still.webp`; room.light?.(m);
  });

  // ---- entrance, once per visit ----
  let been = false; try { been = !!sessionStorage.been; sessionStorage.been = 1; } catch {}
  room.intro = !been && !location.hash && !still();
  if (room.intro) { root.classList.add('arriving'); setTimeout(() => root.classList.add('seen'), 6600); addEventListener('pointerdown', () => root.classList.add('seen'), { once: true }); addEventListener('keydown', () => root.classList.add('seen'), { once: true }); }
  else root.classList.add('seen');
  sync();
})();
