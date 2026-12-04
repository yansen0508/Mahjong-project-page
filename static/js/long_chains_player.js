(function () {
  'use strict';

  var CHAINS = window.LONG_CHAINS || [];
  var GROUPS = [['improvised', 'Improvised'], ['naturalistic', 'Naturalistic']];
  var video = document.getElementById('lc-video');
  var ytBox = document.getElementById('lc-youtube');
  var list = document.getElementById('lc-list');
  var caption = document.getElementById('lc-caption');
  var current = null;
  var mode = 'generated';
  var rows = [];
  var ytPlayer = null;
  var ytLoading = false;
  var ytReady = false;
  var ytPending = null;

  function clock(s) {
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function view() { return current ? current[mode] : null; }

  function ytShow(id, seek) {
    if (ytReady) {
      if (seek === null) { ytPlayer.cueVideoById(id); } else { ytPlayer.loadVideoById(id, seek); }
      return;
    }
    ytPending = {id: id, seek: seek};
    if (ytLoading) { return; }
    ytLoading = true;
    window.onYouTubeIframeAPIReady = function () {
      ytPlayer = new window.YT.Player('lc-youtube', {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: {rel: 0, playsinline: 1},
        events: {
          onReady: function () {
            ytReady = true;
            var p = ytPending; ytPending = null;
            if (p) { ytShow(p.id, p.seek); }
          }
        }
      });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }

  function ytFrame() { return document.querySelector('#lc-player iframe') || ytBox; }

  function show() {
    var v = view();
    var useYt = !!v.youtube_id;
    video.hidden = useYt;
    ytFrame().hidden = !useYt;
    if (useYt) {
      video.pause(); video.removeAttribute('src'); video.load();
      ytShow(v.youtube_id, null);
    } else {
      if (ytReady) { ytPlayer.stopVideo(); }
      video.src = v.file;
    }
  }

  function seek(t) {
    var v = view();
    if (!v) { return; }
    if (v.youtube_id) {
      if (ytReady) { ytPlayer.seekTo(t, true); ytPlayer.playVideo(); } else { ytPending = {id: v.youtube_id, seek: t}; }
    } else {
      video.currentTime = t;
      video.play();
    }
  }

  function now() {
    var v = view();
    if (!v) { return null; }
    if (v.youtube_id) { return ytReady && ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : null; }
    return video.currentTime;
  }

  function row(kind, label, start, text) {
    var li = el('li', kind === 'reference' ? 'is-reference' : 'is-segment');
    var b = el('button'); b.type = 'button';
    b.appendChild(el('span', 'lc-time', clock(start)));
    var body = el('span');
    body.appendChild(el('span', 'lc-kind', label));
    body.appendChild(document.createTextNode(text));
    b.appendChild(body);
    b.addEventListener('click', function () { seek(start); });
    li.appendChild(b);
    list.appendChild(li);
    rows.push({start: start, li: li});
  }

  function fillList() {
    var v = view();
    list.textContent = ''; rows = [];
    if (v.reference) { row('reference', 'Reference clip', v.reference.start, v.reference.text); }
    v.segs.forEach(function (s, i) {
      row('segment', 'Segment ' + (i + 1) + ' of ' + v.segs.length, s.start, s.text);
    });
    list.scrollTop = 0;
  }

  function mark() {
    var t = now();
    if (t === null) { return; }
    var hit = null;
    rows.forEach(function (r) { if (t >= r.start - 0.05) { hit = r; } });
    rows.forEach(function (r) {
      var on = r === hit;
      if (on && !r.li.classList.contains('is-current')) {
        var top = r.li.offsetTop - list.offsetTop;
        if (top < list.scrollTop || top + r.li.offsetHeight > list.scrollTop + list.clientHeight) { list.scrollTop = top; }
      }
      r.li.classList.toggle('is-current', on);
    });
  }

  function refresh() {
    var v = view();
    document.querySelectorAll('#lc-groups .button').forEach(function (b) {
      var on = b.dataset.chain === current.chain;
      b.classList.toggle('is-dark', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('#lc-mode .button').forEach(function (b) {
      var on = b.dataset.mode === mode;
      b.classList.toggle('is-dark', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    caption.textContent = current.label + ' · ' + (mode === 'generated' ? 'generated' : 'ground truth') + ' · ' + v.segs.length + ' segments · ' + clock(v.seconds) + ' · ';
    caption.appendChild(el('code', '', current.chain));
    fillList();
    show();
  }

  function select(chain) { current = chain; refresh(); }

  function build() {
    var box = document.getElementById('lc-groups');
    GROUPS.forEach(function (g) {
      var members = CHAINS.filter(function (c) { return c.part === g[0]; });
      if (!members.length) { return; }
      var line = el('div', 'lc-group');
      line.appendChild(el('span', 'lc-group-name', g[1] + ' (' + members.length + ')'));
      members.forEach(function (c) {
        var b = el('button', 'button is-small is-rounded', String(c.number));
        b.type = 'button'; b.dataset.chain = c.chain;
        b.title = c.label + ': ' + c.generated.segs.length + ' segments, ' + clock(c.generated.seconds);
        b.addEventListener('click', function () { select(c); });
        line.appendChild(b);
      });
      box.appendChild(line);
    });
    document.querySelectorAll('#lc-mode .button').forEach(function (b) {
      b.addEventListener('click', function () { if (mode !== b.dataset.mode) { mode = b.dataset.mode; refresh(); } });
    });
    var n = CHAINS.map(function (c) { return c.generated.segs.length; });
    document.getElementById('lc-count-chains').textContent = CHAINS.length;
    document.getElementById('lc-count-range').textContent = Math.min.apply(null, n) + ' to ' + Math.max.apply(null, n);
    document.getElementById('lc-count-segments').textContent = n.reduce(function (a, b) { return a + b; }, 0);
    video.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    setInterval(mark, 250);
    var first = CHAINS.filter(function (c) { return c.part === 'naturalistic' && c.number === 1; })[0] || CHAINS[0];
    if (first) { select(first); }
  }

  window.LongChains = {
    play: function (chainId, t) {
      var c = CHAINS.filter(function (x) { return x.chain === chainId; })[0];
      if (!c) { return false; }
      if (current !== c || mode !== 'generated') { mode = 'generated'; select(c); }
      seek(t);
      document.getElementById('lc-groups').scrollIntoView({behavior: 'smooth', block: 'start'});
      return true;
    }
  };

  build();
})();
