/* PeakName 介紹網頁的程式：換語言、可以拖曳的山脈 */
(function () {
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); }, all = function (q, f) { Array.prototype.forEach.call(document.querySelectorAll(q), f); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)'), T = TEXT.en;

  /* ───────── 語言 ───────── */
  var LINKS = { 'Mapterhorn': 'https://mapterhorn.com/', 'OpenStreetMap contributors': 'https://www.openstreetmap.org/copyright', 'Geoapify': 'https://www.geoapify.com/', 'OpenMapTiles': 'https://openmaptiles.org/', 'Natural Earth': 'https://www.naturalearthdata.com/' };
  function fill(box, text) {   // 資料來源的名稱加上連結
    box.textContent = '';
    text.split(/(Mapterhorn|OpenStreetMap contributors|Geoapify|OpenMapTiles|Natural Earth)/).forEach(function (s) {
      if (!LINKS[s]) return box.appendChild(document.createTextNode(s));
      var a = document.createElement('a'); a.href = LINKS[s]; a.textContent = s; box.appendChild(a);
    });
  }
  function add(box, tag, text) { var e = document.createElement(tag); e.textContent = text; box.appendChild(e); return e; }
  // AR 圖的說明：示意畫面 + 照片的作者 (settings.js 的 AR_PHOTO)
  function credit() {
    var box = $('credit'); box.textContent = ''; box.hidden = !AR_PHOTO; if (!AR_PHOTO) return;
    add(box, 'span', T.note); var s = add(box, 'span', 'Photo: '), a = add(s, 'a', AR_PHOTO.name); s.lang = 'en'; a.href = AR_PHOTO.page;
    s.appendChild(document.createTextNode(' by ' + AR_PHOTO.author + ', ')); a = add(s, 'a', AR_PHOTO.license); a.href = AR_PHOTO.licensePage;
    s.appendChild(document.createTextNode(', modified'));
  }
  function show(code) {
    root.lang = code; T = TEXT[code];
    document.title = 'PeakName - ' + T.tag;
    document.querySelector('meta[name="description"]').content = T.lead.split('\n')[0];
    all('[data-t]', function (e) { e.textContent = T[e.getAttribute('data-t')]; });
    all('[data-p]', function (e) { e.textContent = ''; T[e.getAttribute('data-p')].split('\n').forEach(function (s) { add(e, 'p', s); }); });
    all('[data-s]', function (e) { var s = T[e.getAttribute('data-s')].split('\n'); e.textContent = ''; add(e, 'strong', s[0]); e.appendChild(document.createTextNode(s[1])); });
    all('[data-l]', function (e) { var k = e.getAttribute('data-l'); e.textContent = ''; T[k].forEach(function (s) { var li = add(e, 'li', ''); if (k === 'srcL') fill(li, s); else li.textContent = s; }); });
    all('[data-img]', function (e) {   // 這個語言沒有自己的圖，就用 default 的 (settings.js)
      var k = e.getAttribute('data-img'), src = (IMAGES[code] || {})[k] || IMAGES['default'][k];
      if (e.getAttribute('src') !== src) e.setAttribute('src', src);
      e.alt = 'PeakName - ' + T[k + 'T'];
    });
    credit();
    all('.store', function (e) {
      e.textContent = '';
      [['android', 'Google Play'], ['ios', 'App Store']].forEach(function (s) { if (STORE[s[0]]) add(e, 'a', s[1]).href = STORE[s[0]]; });
      if (!e.firstChild) add(e, 'p', T.soon);
    });
    $('lang').value = code; $('lang').setAttribute('aria-label', T.lang);
    $('priv').href = 'privacy/?lang=' + code;
    $('left').setAttribute('aria-label', T.left); $('right').setAttribute('aria-label', T.right);
    all('#places button', function (b) { b.textContent = T[b.value] || b.value; });
    if (place) { $('pano').setAttribute('aria-label', T.look + ' ' + T[place.id]); build(); draw(); reveal(); }   // 方位和數字也換成這個語言
  }
  $('lang').addEventListener('change', function () {
    show(this.value);   // 只換文字，山脈不跟著換
    if (history.replaceState) history.replaceState(null, '', location.pathname + '?lang=' + this.value);
  });

  /* ───────── 全景 ───────── */
  var STEP = .2, SKIN = [];
  // 近的是深紅，往遠處變成橙色、最後融進天空：App 裡 3D 地形的顏色
  (function (stops, n) {
    for (var i = 0; i < n; i++) { var t = i / (n - 1) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)), f = t - k; SKIN.push('rgb(' + stops[k].map(function (v, c) { return Math.round(v + (stops[k + 1][c] - v) * f); }).join() + ')'); }
  })([[74, 9, 6], [104, 14, 7], [148, 24, 9], [186, 40, 11], [214, 68, 18], [234, 104, 36], [243, 144, 68], [244, 184, 120], [226, 212, 178]], 22);
  var PLACES = window.PLACES = {}, pano = $('pano'), view = $('view'), ctx = view.getContext('2d'), place = null, picked = null, az = 0, ppd = 20, want = 0, W = 0, H = 0, base = 0, spin = 0, built = 0, feet = false;
  function turn(a) { return ((a + 180) % 360 + 360) % 360 - 180; }   // 轉成 -180 ~ 180
  function prepare(id) {
    var d = PLACES[id];
    if (!d.lines) {
      var chars = ''; for (var c = 35; c < 127; c++) if (c !== 38 && c !== 39 && c !== 60 && c !== 62 && c !== 92 && c !== 96) chars += String.fromCharCode(c);
      d.lines = d.r.map(function (s) { var v = s[0], out = []; for (var i = 0; i < s[1].length; i++) { v += (chars.indexOf(s[1][i]) - 43) * .04; out.push(v); } return out; });
      // 標籤的高度：附近的稜線往上一點，慢慢變化，相鄰的標籤才不會疊在一起
      var n = d.lines[0].length, top = [], wide = [], k, m, sum, w;
      for (var i = 0; i < n; i++) { m = -9; for (k = 0; k < d.lines.length; k++) m = Math.max(m, d.lines[k][i]); top.push(m); }
      for (i = 0; i < n; i++) { m = -9; for (k = -40; k <= 40; k++) m = Math.max(m, top[(i + k + n) % n]); wide.push(m); }
      d.row = wide.map(function (_, i) { sum = 0; w = 0; for (k = -60; k <= 60; k += 4) { var g = Math.exp(-k * k / 1200); sum += g * wide[(i + k + n) % n]; w += g; } return sum / w; });
    }
    d.id = id; return d;
  }
  function units() {   // 美國的使用者看英尺、英里，和 App 一樣
    feet = root.lang === 'en' && /-US/i.test(navigator.language || '');
    if (place && place.marks) place.marks.forEach(function (m) { m.small.textContent = height(m.d[4]); });
  }
  function number(v, digits) { return v.toLocaleString(root.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
  function height(m) { return feet ? number(Math.round(m * 3.28084), 0) + ' ft' : number(m, 0) + ' m'; }
  function far(km) { return feet ? number(km * .621371, 1) + ' mi' : number(km, 1) + ' km'; }
  function tell() {
    var box = $('now'), d = picked.d; box.textContent = '';
    add(box, 'strong', d[0]); [height(d[4]), far(d[3]), T.dirs[Math.round(d[1] / 45) % 8]].forEach(function (s) { add(box, 'span', s); box.appendChild(document.createTextNode(' ')); });
  }
  function choose(m) { if (picked) picked.e.setAttribute('aria-pressed', 'false'); picked = m; m.e.setAttribute('aria-pressed', 'true'); tell(); }
  // 決定要放哪些山名：重要的山先放，太擠的不放。strict：上緣放不下、點會落在下方方位列上的也不放
  function pick(lens, strict) {
    var out = [];
    place.p.forEach(function (d, i) {
      var y = base - d[2] * ppd, m = { d: d, y: y, len: lens[i], row: Math.min(y - 18, base - place.row[Math.round(d[1] / STEP) % place.row.length] * ppd - 22) };
      m.row = Math.min(y - 12, Math.max(m.row, m.len + 30)); m.over = m.len + 24 - y;   // over：標籤比上緣高出多少
      if (strict && (m.over > 1 || y > H - 44) || out.some(function (o) { return clash(o, m); })) return;
      out.push(m);
    });
    return out;
  }
  // 長的山名會超出上緣時，山景先往下移，還不夠再縮小 (最小 LEAST 倍)
  var LEAST = .7;
  function fit(lens) {
    ppd = want; base = H - (W < 700 ? 92 : 104);
    for (var i = 0; i < 8; i++) {
      var high = pick(lens).filter(function (m) { return m.over > 1; }), room = H - 64 - base;
      if (!high.length || ppd <= want * LEAST) break;
      if (room > 0) base += Math.min(room, Math.max.apply(null, high.map(function (m) { return m.over; })));
      else ppd = Math.max(want * LEAST, Math.min.apply(null, high.map(function (m) { return (base - m.len - 24) / m.d[2]; })));
    }
    return pick(lens, true);
  }
  function build() {
    var box = $('names'), old = picked && picked.d, font = getComputedStyle(pano).fontFamily; box.textContent = ''; picked = null;
    ctx.font = '15px ' + font; var lens = place.p.map(function (d) { return ctx.measureText(d[0]).width; });
    ctx.font = '12px ' + font; lens = place.p.map(function (d, i) { return (lens[i] + 31 + ctx.measureText(height(d[4])).width) * .71; });
    place.marks = fit(lens); place.marks.forEach(function (m) {
      var e = document.createElement('button'), s; e.type = 'button'; e.className = 'pk'; e.setAttribute('aria-pressed', 'false');
      e.innerHTML = '<i></i><b></b>'; s = add(e, 'span', m.d[0]); m.e = e; m.small = add(s, 'small', '');
      e.style.setProperty('--row', m.row.toFixed(1) + 'px'); e.style.setProperty('--len', (m.y - m.row).toFixed(1) + 'px');
      e.addEventListener('click', function () { if (!moved) { choose(m); } });
    });
    place.marks.sort(function (a, b) { return a.d[1] - b.d[1]; }).forEach(function (m) { box.appendChild(m.e); });
    units(); choose(place.marks.filter(function (m) { return m.d === old; })[0] || place.marks.filter(function (m) { return m.d[0] === place.key; })[0] || place.marks[0]);
  }
  // 標籤往右上斜 45 度：右邊那個的線和標籤要在左邊那個的右下方，隔開一個標籤的寬度
  function clash(a, b) {
    var dx = turn(b.d[1] - a.d[1]) * ppd; if (dx < 0) { var t = a; a = b; b = t; dx = -dx; }
    return dx < 24 || dx < a.len + 16 && dx + b.row - a.row < 47;
  }
  function draw() {
    var a0 = az - W / 2 / ppd, n = place.lines[0].length, i0 = Math.floor(a0 / STEP), i1 = Math.ceil((a0 + W / ppd) / STEP), k, i, x;
    ctx.clearRect(0, 0, W, H);
    for (k = place.lines.length - 1; k >= 0; k--) {
      var line = place.lines[k]; ctx.beginPath();
      for (i = i0; i <= i1; i++) { x = (i * STEP - a0) * ppd; ctx.lineTo(x, base - line[(i % n + n) % n] * ppd); }
      ctx.strokeStyle = 'rgba(255, 236, 214, ' + (k ? .3 : .12) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.lineTo(W + 20, H + 20); ctx.lineTo(-20, H + 20); ctx.closePath(); ctx.fillStyle = SKIN[k]; ctx.fill();
    }
    // 下方的方位
    ctx.fillStyle = SKIN[0]; ctx.fillRect(0, H - 40, W, 40); ctx.fillStyle = '#FFF'; ctx.textAlign = 'center'; ctx.font = '600 15px ' + getComputedStyle(pano).fontFamily;
    for (i = Math.ceil(a0 / 5) * 5; i <= a0 + W / ppd; i += 5) {
      x = (i - a0) * ppd; var d = (i % 360 + 360) % 360;
      if (d % 45 === 0) ctx.fillText(T.dirs[d / 45], x, H - 9); else { ctx.globalAlpha = .55; ctx.fillRect(x - .5, H - (d % 15 ? 17 : 21), 1, d % 15 ? 6 : 10); ctx.globalAlpha = 1; }
    }
    place.marks.forEach(function (m) {
      var p = W / 2 + turn(m.d[1] - az) * ppd, on = p > -m.len - 10 && p < W + 20;
      if (on !== m.on) { m.on = on; m.e.classList.toggle('on', on); }
      if (on) m.e.style.transform = 'translate3d(' + p.toFixed(1) + 'px,0,0)';
    });
  }
  function size() {
    var w = pano.clientWidth, h = pano.clientHeight; if (!place || !w || w === W && h === H) return;   // 山脈的資料可能還在下載
    var dpr = Math.min(2, window.devicePixelRatio || 1), small = w < 700; W = w; H = h; view.width = W * dpr; view.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var p = place.ppd * (small ? .74 : 1) * Math.min(1.25, Math.max(.8, H / 500)); if (p !== want || !place.marks || h !== built) { want = p; built = h; build(); }
    draw();
  }
  // 手機上地點排成一列，可以左右滑：把選到的那個移到中間
  function reveal() {
    var row = $('places'), b = row.querySelector('[aria-pressed="true"]');
    if (b && row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
  }
  function mark(id) { wanted = id; all('#places button', function (b) { b.setAttribute('aria-pressed', String(b.value === id)); }); reveal(); }
  // 山脈的資料在 js/places/，選到的時候才下載
  function go(id) {
    mark(id);
    if (PLACES[id]) return open(id);
    var s = document.createElement('script'); s.src = 'js/places/' + id + '.js';
    s.onload = function () { if (wanted === id) open(id); };
    s.onerror = function () { s.remove(); if (wanted === id && place) mark(place.id); };   // 下載失敗就留在原本的地點
    document.head.appendChild(s);
  }
  function open(id) {
    cancelAnimationFrame(spin); place = prepare(id); W = 0; place.marks = null; picked = null;
    pano.setAttribute('aria-label', T.look + ' ' + T[id]);
    // 窄的畫面放不下主角時，改成正對主角
    var to = place.at[Math.abs(turn(place.p[0][1] - place.at[0])) * place.ppd > pano.clientWidth * .42 ? 1 : 0]; az = still.matches ? to : to - 16; size();
    place.marks.forEach(function (m) { m.e.style.setProperty('--wait', (.25 + Math.abs(turn(m.d[1] - to)) * .022).toFixed(2) + 's'); });
    pano.classList.remove('rise'); void pano.offsetWidth; pano.classList.add('rise');
    if (!still.matches) glide(to, 1700);
  }
  var wanted = '';
  var aim = null;   // 還在轉的話，要轉到哪裡
  function step(d, ms) { glide((aim === null ? az : aim) + d, ms); }
  function glide(to, ms) {
    aim = to;
    cancelAnimationFrame(spin); var from = az, t0 = 0; if (still.matches) { az = to; aim = null; return draw(); }
    spin = requestAnimationFrame(function run(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / ms); az = from + (to - from) * (1 - Math.pow(1 - k, 3)); draw(); if (k < 1) spin = requestAnimationFrame(run); else aim = null; });
  }
  // 拖曳：左右轉動；上下滑動仍然是捲動頁面
  var down = null, moved = false, speed = 0, last = 0;
  pano.addEventListener('pointerdown', function (e) { if (e.button || e.target.closest('.turn')) return; cancelAnimationFrame(spin); aim = null; down = { x: e.clientX, az: az, id: e.pointerId }; moved = false; speed = 0; last = e.timeStamp; });
  pano.addEventListener('pointermove', function (e) {
    if (!down || e.pointerId !== down.id) return; var dx = e.clientX - down.x;
    if (!moved) { if (Math.abs(dx) < 6) return; moved = true; down.x = e.clientX; dx = 0; pano.classList.add('drag'); pano.setPointerCapture(e.pointerId); }
    var next = down.az - dx / ppd, dt = Math.max(1, e.timeStamp - last); speed = speed * .6 + (next - az) / dt * .4; last = e.timeStamp; az = next; draw();
  });
  function up(e) {
    if (!down || e.pointerId !== down.id) return; down = null; pano.classList.remove('drag'); az = (az % 360 + 360) % 360;
    if (moved && !still.matches && e.timeStamp - last < 80 && Math.abs(speed) > .004) glide(az + Math.max(-40, Math.min(40, speed * 420)), 900);
    setTimeout(function () { moved = false; }, 0);
  }
  pano.addEventListener('pointerup', up); pano.addEventListener('pointercancel', up);
  pano.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); cancelAnimationFrame(spin); aim = null; az += e.deltaX / ppd; draw(); }, { passive: false });
  pano.addEventListener('keydown', function (e) { var k = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!k) return; e.preventDefault(); step(k * 15, 350); });
  $('left').addEventListener('click', function () { step(-30, 600); });
  $('right').addEventListener('click', function () { step(30, 600); });
  Object.keys(HOME).forEach(function (lang) { var id = HOME[lang], b = add($('places'), 'button', ''); b.type = 'button'; b.value = id; b.addEventListener('click', function () { go(id); }); });
  window.addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(pano);
  // 用鍵盤移到山名時，瀏覽器會自己捲動這個區塊，捲回來
  pano.addEventListener('scroll', function () { pano.scrollLeft = 0; pano.scrollTop = 0; });
  show(root.lang); units(); root.classList.add('ready');
  go(HOME[SYSTEM_LANG] || HOME.en);
})();

