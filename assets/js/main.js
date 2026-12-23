(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var L = window.LINKS || {};

  /* шапка при прокрутке */
  var header = $('#header');
  var onScroll = function () { header && header.classList.toggle('scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* мобильное меню */
  var burger = $('#burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open);
    });
    $$('#mobileMenu a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }); });
  }

  /* виджет ПроДокторов: показываем, только если он реально загрузил отзывы */
  var pdBox = $('#pdBox'), pdContent = $('#pd_widget_big_content');
  if (pdBox && pdContent && 'MutationObserver' in window) {
    new MutationObserver(function () { if (pdContent.children.length) pdBox.classList.add('pd-loaded'); })
      .observe(pdContent, { childList: true });
  }

  /* появление при прокрутке */
  if (/[?&]static/.test(location.search)) { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }
  else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); });
  } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

  /* модальное окно */
  var modal = $('#modal'), content = $('#modalContent'), lastFocus = null;
  function openModal(html, cls) {
    lastFocus = document.activeElement;
    content.innerHTML = html;
    modal.className = 'modal open' + (cls ? ' ' + cls : '');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var b = $('.modal-close', modal); b && b.focus();
  }
  function closeModal() {
    modal.className = 'modal';
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  if (modal) {
    $$('[data-close]', modal).forEach(function (el) { el.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  }

  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var list = function (arr) { return '<ul>' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };

  /* карточка врача */
  function doctorHtml(d) {
    var ph = d.photo ? '<img src="assets/img/' + d.photo + '.webp" alt="' + esc(d.last + ' ' + d.first) + '">' : '<div class="doc-initials">' + esc(d.init) + '</div>';
    var h = '<div class="md-doc"><div class="ph">' + ph + '</div><div class="md-body">';
    h += '<div class="md-tags">' + d.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '<span class="tag">Стаж ' + esc(d.exp) + '</span></div>';
    h += '<h3>' + esc(d.last) + '<br>' + esc(d.first) + '</h3><p class="muted">' + esc(d.role) + '</p>';
    if (d.about) h += '<p>' + esc(d.about) + '</p>';
    if (d.extra && d.extra.length) h += '<h4>Преподавание</h4>' + list(d.extra);
    if (d.spec && d.spec.length) h += '<h4>Специализация</h4>' + list(d.spec);
    if (d.edu && d.edu.length) h += '<h4>Образование</h4>' + list(d.edu);
    h += '<div class="md-actions"><a class="btn btn-primary" href="' + L.book + '" target="_blank" rel="noopener">Записаться на приём</a><a class="btn btn-light" href="' + L.phone + '">Позвонить</a></div>';
    return h + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-doc]');
    if (btn && window.DOCTORS) { openModal(doctorHtml(window.DOCTORS[btn.getAttribute('data-doc')])); return; }
    var t = e.target.closest('[data-test]');
    if (t && window.TESTS) {
      var x = window.TESTS[t.getAttribute('data-test')];
      var h = '<div class="md-test"><h3>' + esc(x.name) + '</h3><p class="lead">' + esc(x.lead || x.short) + '</p>';
      h += '<div class="cols">' + list(x.items) + '</div>';
      h += '<div class="price-row"><span class="price">' + x.price + ' ₽</span><span class="price-old">' + x.old + ' ₽</span></div>';
      h += '<p class="muted" style="margin-top:6px">Консультация генетика по отчёту входит в стоимость.</p>';
      h += '<div class="md-actions"><a class="btn btn-primary" href="' + L.wa + '" target="_blank" rel="noopener">Заказать тест ' + arrow + '</a><a class="btn btn-light" href="' + L.phone + '">Позвонить</a></div></div>';
      openModal(h); return;
    }
    var lb = e.target.closest('[data-lightbox]');
    if (lb) { openModal('<img src="' + esc(lb.getAttribute('data-lightbox')) + '" alt="Документ">', 'lightbox'); }
  });

  /* фильтр и поиск специалистов */
  var grid = $('#docGrid');
  if (grid) {
    var cards = $$('.doc', grid), chips = $$('#docFilters .chip'), input = $('#docSearch'), empty = $('#docEmpty'), count = $('#docCount');
    var current = 'all';
    var plural = function (n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'специалист' : (a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 'специалиста' : 'специалистов'); };
    var apply = function () {
      var q = (input.value || '').trim().toLowerCase(), n = 0;
      cards.forEach(function (c) {
        var ok = (current === 'all' || c.getAttribute('data-tags').split('|').indexOf(current) > -1) && (!q || c.getAttribute('data-search').indexOf(q) > -1);
        c.style.display = ok ? '' : 'none'; if (ok) { n++; c.classList.add('in'); }
      });
      empty.style.display = n ? 'none' : 'block';
      count.textContent = n + ' ' + plural(n);
    };
    var setFilter = function (f) {
      current = f;
      chips.forEach(function (ch) { ch.classList.toggle('active', ch.getAttribute('data-filter') === f); });
      apply();
    };
    chips.forEach(function (ch) { ch.addEventListener('click', function () { setFilter(ch.getAttribute('data-filter')); }); });
    input.addEventListener('input', apply);
    var hash = decodeURIComponent(location.hash.slice(1));
    var known = chips.some(function (c) { return c.getAttribute('data-filter') === hash; });
    setFilter(known ? hash : 'all');
  }
})();
