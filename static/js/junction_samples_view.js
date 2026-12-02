(function () {
  'use strict';

  var DATA = window.JUNCTION_SAMPLES || {groups: [], classes: [], total: 0};
  var table = document.getElementById('jx-matrix');
  var cards = document.getElementById('jx-cards');
  var title = document.getElementById('jx-class-title');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function groupName(key) {
    return DATA.groups.filter(function (g) { return g.key === key; })[0].name;
  }

  function audio(label, src) {
    var box = el('div', 'jx-audio');
    box.appendChild(el('span', 'jx-audio-label', label));
    var a = el('audio'); a.controls = true; a.preload = 'none'; a.src = src;
    a.setAttribute('controlslist', 'nodownload noplaybackrate');
    box.appendChild(a);
    return box;
  }

  function card(s) {
    var card = el('article', 'jx-card');
    var img = el('img', 'jx-figure');
    img.src = s.figure; img.loading = 'lazy'; img.width = s.figure_width; img.height = s.figure_height;
    img.alt = 'Speech energy, spectrogram, words and phonemes around the boundary between "' + s.previous_tail + '" and "' + s.next_head + '".';
    card.appendChild(img);

    var c = el('div', 'jx-card-body');
    card.appendChild(c);
    var head = el('p', 'jx-card-title');
    head.appendChild(el('b', '', s.pick_label));
    head.appendChild(document.createTextNode(' · '));
    head.appendChild(el('span', 'jx-phonemes', s.last_phoneme + ' → ' + s.first_phoneme));
    c.appendChild(head);

    var text = el('p', 'jx-text');
    text.appendChild(el('span', 'jx-prev', '… ' + s.previous_tail));
    text.appendChild(el('span', 'jx-bar', ' | '));
    text.appendChild(el('span', 'jx-next', s.next_head + ' …'));
    c.appendChild(text);

    c.appendChild(audio('Boundary region (2.56 s)', s.window_wav));
    c.appendChild(audio('Six junction frames only (0.48 s)', s.inserted_wav));

    var foot = el('p', 'jx-source');
    foot.appendChild(document.createTextNode(s.source + ' · mean junction energy ' + s.inserted_mean_dbfs.toFixed(1) + ' dBFS '));
    if (s.video_time !== null) {
      var b = el('button', 'button is-small is-rounded', 'Show in the video');
      b.type = 'button';
      b.addEventListener('click', function () { if (window.LongChains) { window.LongChains.play(s.chain, s.video_time); } });
      foot.appendChild(b);
    }
    c.appendChild(foot);
    return card;
  }

  function show(cls) {
    table.querySelectorAll('button').forEach(function (b) {
      var on = b.dataset.cls === cls.key;
      b.classList.toggle('is-dark', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    title.textContent = groupName(cls.last) + ' → ' + groupName(cls.first) + ' (' + cls.count + (cls.count === 1 ? ' boundary)' : ' boundaries)');
    cards.textContent = '';
    if (!cls.samples.length) {
      var p = el('div', 'placeholder-box');
      p.appendChild(el('p', '', 'Placeholder: no boundary of this class occurs in the chains above; examples to be added.'));
      cards.appendChild(p);
      return;
    }
    cls.samples.forEach(function (s) { cards.appendChild(card(s)); });
  }

  function build() {
    if (!DATA.classes.length) { return; }
    var head = el('tr');
    var corner = el('th', 'jx-corner');
    corner.appendChild(el('span', 'jx-axis-row', 'Last phoneme of the preceding segment ↓'));
    corner.appendChild(el('span', 'jx-axis-col', 'First phoneme of the following segment →'));
    head.appendChild(corner);
    DATA.groups.forEach(function (g) { var th = el('th', '', g.name); th.scope = 'col'; head.appendChild(th); });
    table.appendChild(head);
    DATA.groups.forEach(function (row) {
      var tr = el('tr');
      var th = el('th', '', row.name); th.scope = 'row'; tr.appendChild(th);
      DATA.groups.forEach(function (col) {
        var cls = DATA.classes.filter(function (c) { return c.last === row.key && c.first === col.key; })[0];
        var td = el('td');
        var b = el('button', 'button is-rounded', String(cls.count));
        b.type = 'button'; b.dataset.cls = cls.key;
        b.title = row.name + ' → ' + col.name + ': ' + cls.count + ' boundaries';
        if (!cls.samples.length) { b.classList.add('jx-empty'); }
        b.addEventListener('click', function () { show(cls); });
        td.appendChild(b); tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    show(DATA.classes[0]);
  }

  build();
})();
