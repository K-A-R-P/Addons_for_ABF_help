(function () {
  'use strict';
  var root = document.documentElement, topics = [].slice.call(document.querySelectorAll('.topic')), nav = document.querySelector('.nav');
  var draft = (location.protocol === 'file:' || /[?&]draft/.test(location.search)) && !/[?&]clean/.test(location.search);
  root.classList.add('js');

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  /* ---------- відео й скріншоти з media.js ---------- */
  function youtube(url) { var m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m && m[1]; }
  function video(id, title) {
    var fig = el('figure'), box = el('div', 'video'), play = el('button'), cap = el('figcaption'), link = el('a', '', 'Відкрити на YouTube');
    play.type = 'button'; play.setAttribute('aria-label', 'Відео: ' + title);
    play.style.backgroundImage = 'url(https://i.ytimg.com/vi/' + id + '/hqdefault.jpg)';
    play.onclick = function () {
      var f = el('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      f.title = title; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      play.remove(); box.appendChild(f);
    };
    link.href = 'https://youtu.be/' + id; link.target = '_blank'; link.rel = 'noopener';
    box.appendChild(play); cap.appendChild(link); fig.appendChild(box); fig.appendChild(cap);
    return fig;
  }
  function shot(file, text) {
    var fig = el('figure'), b = el('button'), img = el('img');
    b.type = 'button'; b.setAttribute('aria-label', 'Збільшити зображення');
    img.src = 'img/shots/' + file; img.alt = text || ''; img.loading = 'lazy';
    img.onerror = function () { fig.remove(); };
    b.onclick = function () { zoomed.src = img.src; zoomed.alt = img.alt; zoom.showModal(); };
    b.appendChild(img); fig.appendChild(b);
    if (text) fig.appendChild(el('figcaption', '', text));
    return fig;
  }
  var zoom = el('dialog', 'zoom'), zoomed = el('img');
  zoom.appendChild(zoomed); zoom.onclick = function () { zoom.close(); }; document.body.appendChild(zoom);

  document.querySelectorAll('[data-media]').forEach(function (box) {
    var key = box.dataset.media, m = (window.MEDIA || {})[key], title = box.closest('.topic').querySelector('h1').textContent;
    if (!m) return;
    var ids = [].concat(m.video || []).map(youtube).filter(Boolean);
    ids.forEach(function (id) { box.appendChild(video(id, title)); });
    if (!ids.length && draft && m.film) {
      var t = el('div', 'todo');
      t.appendChild(el('b', '', 'Тут буде відео'));
      t.appendChild(document.createTextNode(m.film + ' Посилання вставте в '));
      t.appendChild(el('code', '', 'media.js → ' + key + ' → video'));
      t.appendChild(document.createTextNode('. Відвідувачі цієї рамки не бачать.'));
      box.appendChild(t);
    }
    (m.shots || []).forEach(function (s) { box.appendChild(shot(s[0], s[1])); });
  });

  /* ---------- розділи ---------- */
  var links = [].slice.call(nav.querySelectorAll('a'));
  topics.forEach(function (t, i) {
    var p = el('nav', 'pager'); p.setAttribute('aria-label', 'Сусідні розділи');
    [topics[i - 1], topics[i + 1]].forEach(function (n, k) {
      if (!n || (k === 0 && n.id === 'home')) return;
      var a = el('a', '', (k ? '' : '← ') + name(n) + (k ? ' →' : '')); a.href = '#' + n.id; p.appendChild(a);
    });
    t.appendChild(p);
  });
  function name(t) { var a = links.filter(function (l) { return l.hash === '#' + t.id; })[0]; return a ? a.textContent.trim() : t.querySelector('h1').textContent; }

  function open(first) {
    var id = decodeURIComponent(location.hash.slice(1)), at = id && document.getElementById(id);
    var topic = at ? at.closest('.topic') : topics[0];
    if (!topic) topic = topics[0];
    topics.forEach(function (t) { t.classList.toggle('show', t === topic); });
    links.forEach(function (a) {
      var on = a.hash === '#' + topic.id;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest' }); } else a.removeAttribute('aria-current');
    });
    root.classList.remove('menu');
    document.title = topic === topics[0] ? 'Addons for ABF — інструкція' : name(topic) + ' — Addons for ABF';
    document.querySelector('.top span').textContent = topic === topics[0] ? 'Addons for ABF' : name(topic);
    if (at && at !== topic) at.scrollIntoView(); else window.scrollTo({ top: 0, behavior: 'instant' });
    if (!first) topic.querySelector('h1').focus({ preventScroll: true });
  }
  topics.forEach(function (t) { t.querySelector('h1').tabIndex = -1; t.querySelector('h1').style.outline = 'none'; });
  window.addEventListener('hashchange', function () { open(); });

  /* ---------- пошук ---------- */
  var q = document.getElementById('q'), none = nav.querySelector('.none');
  var norm = function (s) { return s.toLowerCase().replace(/[’'ʼ`]/g, '').replace(/\s+/g, ' '); };
  var text = {}; topics.forEach(function (t) { text['#' + t.id] = norm(t.textContent); });
  q.oninput = function () {
    var words = norm(q.value).trim().split(' ').filter(Boolean), any = false;
    links.forEach(function (a) {
      var ok = words.every(function (w) { return (norm(a.textContent) + ' ' + text[a.hash]).indexOf(w) >= 0; });
      a.hidden = !ok; a.style.display = ok ? '' : 'none'; any = any || ok;
    });
    nav.querySelectorAll('h2').forEach(function (h) {
      var n = h.nextElementSibling, seen = false;
      while (n && n.tagName === 'A') { seen = seen || !n.hidden; n = n.nextElementSibling; }
      h.style.display = seen ? '' : 'none';
    });
    none.hidden = any;
  };
  q.onkeydown = function (e) {
    if (e.key === 'Escape') { q.value = ''; q.oninput(); }
    if (e.key !== 'Enter') return;
    var words = norm(q.value).trim(), list = links.filter(function (a) { return !a.hidden; });
    var best = list.filter(function (a) { return norm(a.textContent).indexOf(words) >= 0; })[0] || list[0];
    if (best) location.hash = best.hash;
  };

  /* ---------- меню на вузькому вікні ---------- */
  document.querySelector('.top button').onclick = function (e) { e.stopPropagation(); root.classList.toggle('menu'); };
  document.addEventListener('click', function (e) { if (root.classList.contains('menu') && !e.target.closest('.side')) root.classList.remove('menu'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') root.classList.remove('menu'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) root.classList.remove('menu'); });

  open(true);
})();
