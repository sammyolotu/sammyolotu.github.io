// Opens projects and notes in an overlay. Without JavaScript every link still works as a normal link.
(() => {
  const dlg = document.querySelector('dialog');
  if (!dlg || !dlg.showModal) return;
  const sheet = dlg.querySelector('.sheet'), full = dlg.querySelector('.bar a');
  const pages = {
    'basketball-court': './projects/basketball-court.html',
    'eye-gaze': './projects/eye-gaze-feedback.html',
    'cbs-airstream': './projects/cbs-airstream.html',
    'networth': './projects/networth.html'
  };
  const cache = {};
  let pushed = false, current = '';

  const load = async key => {
    if (cache[key]) return cache[key].cloneNode(true);
    const url = new URL(pages[key], location.href);
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const node = new DOMParser().parseFromString(await res.text(), 'text/html').querySelector('.case');
    for (const attr of ['src', 'href', 'poster'])
      node.querySelectorAll(`[${attr}]`).forEach(el => el.setAttribute(attr, new URL(el.getAttribute(attr), url).href));
    cache[key] = document.importNode(node, true);
    return cache[key].cloneNode(true);
  };

  const show = async key => {
    current = key;
    let node;
    if (pages[key]) {
      try { node = await load(key); }
      catch { location.href = pages[key]; return; }
      if (current !== key) return;
      full.href = pages[key];
    } else {
      node = document.getElementById(key).cloneNode(true);
      node.removeAttribute('id');
    }
    full.hidden = !pages[key];
    full.style.display = pages[key] ? '' : 'none';
    dlg.classList.toggle('small', !pages[key]);
    sheet.replaceChildren(node);
    dlg.setAttribute('aria-label', node.querySelector('h1,h3').textContent);
    if (!dlg.open) dlg.showModal();
    sheet.scrollTop = 0;
    sheet.focus();
  };

  const isKey = k => !!pages[k] || !!document.getElementById(k)?.classList.contains('entry');
  const sync = () => {
    const key = location.hash.slice(1);
    if (isKey(key)) { if (key !== current) show(key); }
    else { current = ''; pushed = false; if (dlg.open) dlg.close(); }
  };
  const dismiss = () => {
    if (pushed) { pushed = false; history.back(); }
    else { history.replaceState(null, '', location.pathname + location.search); sync(); }
  };

  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-open]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    history.pushState(null, '', '#' + a.dataset.open);
    pushed = true;
    show(a.dataset.open);
  });
  dlg.querySelector('button').addEventListener('click', dismiss);
  dlg.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dismiss(); });
  dlg.addEventListener('close', () => sheet.replaceChildren());
  addEventListener('popstate', sync);
  sync();
})();
