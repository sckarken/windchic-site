/* WINDCHIC v6 — progressive enhancement only: every page works without JS. */
(() => {
  'use strict';
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* Language preference: remember explicit choices; on a first visit to the
     English home page, send Chinese/French browsers to their version once. */
  const LANG_KEY = 'windchic-lang';
  const pageLang = document.documentElement.lang.startsWith('zh') ? 'zh' : document.documentElement.lang.slice(0, 2);
  $$('a[data-lang]').forEach(a => a.addEventListener('click', () => {
    try { localStorage.setItem(LANG_KEY, a.dataset.lang); } catch (_) {}
  }));
  if (pageLang === 'en') {
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (_) {}
    const nav = (navigator.language || '').toLowerCase();
    const want = saved || (nav.startsWith('zh') ? 'zh' : nav.startsWith('fr') ? 'fr' : null);
    let done = false; try { done = !!sessionStorage.getItem('windchic-redirected'); } catch (_) {}
    if (want && want !== 'en' && !done) {
      try { sessionStorage.setItem('windchic-redirected', '1'); } catch (_) {}
      const file = location.pathname.split('/').pop();
      location.replace(want + '/' + (file && file !== 'index.html' ? file : '') + location.hash);
      return;
    }
  }

  /* Header state */
  const header = $('[data-header]');
  const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  const btn = $('.menu-btn'), menu = $('#mobile-menu');
  const setMenu = open => {
    if (!btn || !menu) return;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? btn.dataset.closeLabel : btn.dataset.openLabel);
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    header && header.classList.toggle('is-scrolled', open || scrollY > 40);
    if (open) $('a', menu)?.focus();
  };
  btn?.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu || document.createElement('div')).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && btn?.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
  matchMedia('(min-width: 961px)').addEventListener('change', e => e.matches && setMenu(false));

  /* Reveal on scroll */
  const reveals = $$('.reveal, .img-reveal, .footer-word');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('is-visible'));

  /* Count-up numbers */
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduced) {
    const co = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, end = parseInt(el.dataset.count, 10) || 0, t0 = performance.now();
      const tick = now => {
        const k = Math.min(1, (now - t0) / 1400);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0'; requestAnimationFrame(tick); co.unobserve(el);
    }), { threshold: 0.6 });
    counters.forEach(el => co.observe(el));
  }

  /* Subtle parallax on page headers */
  const par = $('.subhero-img');
  if (par && !reduced) {
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(scrollY, innerHeight);
        par.style.transform = `translateY(${y * 0.25}px) scale(1.05)`;
        ticking = false;
      });
    }, { passive: true });
  }

  /* Clipboard helper */
  const i18nEl = $('#site-i18n');
  const L = i18nEl ? JSON.parse(i18nEl.textContent) : {};
  const msgs = { ok: L['form.copied'] || 'Copied.', fail: L['form.copyfail'] || 'Copy manually.' };
  const copy = async (text, statusEl) => {
    try { await navigator.clipboard.writeText(text); if (statusEl) statusEl.textContent = msgs.ok; }
    catch (_) { if (statusEl) statusEl.textContent = msgs.fail; }
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.copy, b.parentElement.querySelector('.status'))));

  /* WeChat dialog (QR code + copy ID) */
  const wx = $('#wx-dialog');
  if (wx && typeof wx.showModal === 'function') {
    $$('[data-wx-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); closeWidget(); wx.showModal(); }));
    $$('[data-wx-close]', wx).forEach(b => b.addEventListener('click', () => wx.close()));
    wx.addEventListener('click', e => { if (e.target === wx) wx.close(); });
  }

  /* Floating contact widget */
  const cw = $('[data-widget]'), cwBtn = cw && $('.cw-toggle', cw), cwPanel = cw && $('.cw-panel', cw);
  function closeWidget() { if (cwBtn) { cwBtn.setAttribute('aria-expanded', 'false'); cwPanel.hidden = true; } }
  cwBtn?.addEventListener('click', () => {
    const open = cwBtn.getAttribute('aria-expanded') !== 'true';
    cwBtn.setAttribute('aria-expanded', String(open)); cwPanel.hidden = !open;
  });
  document.addEventListener('click', e => { if (cw && !cw.contains(e.target)) closeWidget(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeWidget(); });

  /* Five-field request form */
  $$('[data-lead-form]').forEach(form => {
    const wrap = form.parentElement, res = $('.lf-result', wrap);
    form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      for (const el of $$('[required]', form)) {
        if (!el.value.trim()) {
          el.setAttribute('aria-invalid', 'true');
          el.setCustomValidity(L['form.required'] || ''); el.reportValidity(); el.setCustomValidity(''); el.focus();
          return;
        }
      }
      const f = new FormData(form), v = k => (f.get(k) || '').toString().trim();
      const text = ['WINDCHIC', '',
        `${L['lf.name']}: ${v('name')}`, `${L['lf.contact']}: ${v('contact')}`,
        `${L['lf.show']}: ${v('show') || '-'}`, `${L['lf.surface']}: ${v('surface') || '-'}`,
        `${L['lf.msg']}: ${v('message') || '-'}`].join('\n');
      $('[data-result-brief]', res).textContent = text;
      $('[data-result-mail]', res).href = 'mailto:info@windchic.com?subject=' + encodeURIComponent(L['form.subject'] || 'WINDCHIC') + '&body=' + encodeURIComponent(text);
      $('[data-result-copy]', res).onclick = () => copy(text, $('.status', res));
      form.hidden = true; res.hidden = false; res.focus();
      if (v('_honey')) return;
      const isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('contact'));
      const payload = { name: v('name'), contact: v('contact'), show: v('show'), surface_m2: v('surface'), message: v('message'),
        page: location.pathname, page_language: document.documentElement.lang,
        _subject: (L['form.subject'] || 'WINDCHIC') + ' · ' + v('name'), _template: 'table', _captcha: 'false' };
      if (isMail) payload._replyto = v('contact');
      const title = $('[data-result-title]', res), info = $('[data-result-text]', res);
      fetch('https://formsubmit.co/ajax/info@windchic.com', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
      }).then(r => r.json()).then(d => {
        if (String(d.success) !== 'true') throw new Error(d.message || 'failed');
        title.textContent = L['form.sent']; info.textContent = L['form.sent.d'];
        $('.form-nav', res).hidden = true; $('[data-result-brief]', res).hidden = true;
      }).catch(() => { title.textContent = L['form.ready']; info.textContent = L['form.failed']; });
    });
  });
})();
