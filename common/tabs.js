/* 율곡FEVER! PC 탭(12.29) — 앱을 새 창 대신 FEVER! 창 하나 안에서 탭으로 연다. 도구함(index.html)만 불러 씀. 폰은 켜지지 않음(on=false).
   (앱마다 새 창이 쌓여 지저분하던 12.24 방식을 바꿈)
   - 첫 탭은 늘 포털. 앱은 탭마다 iframe 하나, 이미 열린 앱은 그 탭으로. 안 보는 탭은 지우지 않고 감춰만 두므로 쓰던 내용·보던 자리가 남음
   - [새 창으로 빼기]를 누를 때만 따로 창. 다시 켜면 지난 탭을 되살리되 고른 탭만 바로 불러오고 나머지는 누를 때 불러옴
   - iframe 안에서 창 하나처럼 돌게 앱 쪽에 거는 것(hook): 뒤로 가기 칸을 탭마다 따로, 안 보는 탭은 document.hidden=true(자동 새로고침 쉼),
     다른 앱·포털로 가는 링크는 탭으로, F5·Ctrl+P·Ctrl+W는 지금 탭에만
     앱은 맨 앞에서 부르는 busy.js가 parent.YTabs.hook(window)로 스스로 걸고, busy.js가 없는 화면(설문 관리)은 여기서 문서가 바뀔 때 건다 */
(function () {
  if (window.YTabs) return;
  var KEY = 'yf_tabs', OUT = { 'a3d91f6c2e': 1 }; /* 누구어디: PC 확장·구글 로그인이 창 안의 창에서 안 되어 늘 새 창 */
  var ROOM = /^#room=[\w-]+$/, ROOT = new URL('./', location.href).pathname, HOME = '';
  var html = document.documentElement, env = null, bar, list, outB, box, wait;
  var T = {}, order = ['home'], cur = 'home', mru = [], first = false, afterLogin = '', hub = null, gn = 0;
  var RH = window.History.prototype, GUARD = 4;

  /* PC만: 마우스를 쓰는 큰 화면. 폰·태블릿과, 다른 창 안에 든 도구함에서는 끔 */
  function pc() {
    var u = navigator.userAgent;
    return window.parent === window && !/Android|iPhone|iPad|iPod|Mobile/i.test(u) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) &&
      matchMedia('(pointer:fine)').matches && (screen.availWidth || 900) >= 900; /* 막 뜨는 창은 화면 크기가 잠깐 0으로 나올 수 있음 */
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function app(id) { return ((env && env.apps()) || []).filter(function (a) { return a.id === id; })[0]; }
  function can(id) {
    var a = app(id); if (!a || !a.url || a.perm === '없음' || a.status === '준비중' || OUT[id]) return false;
    try { return new URL(a.url).origin === location.origin; } catch (e) { return false; }
  }

  /* ---------- 탭 줄 ---------- */
  /* (12.29 사용자 "탭이 띠처럼 끼어 보인다") 창 제목줄·탭 줄·앱 머리(common/head.css)를 모두 같은 남색 #14213d으로 이어 경계가 없게. 보는 탭만 밝게.
     설치한 창에서 크롬의 제목줄 숨기기(∧)를 누르면 탭이 창 제목줄 안(닫기 단추 옆)으로 올라감 = manifest의 window-controls-overlay */
  var CSS =
    'html.yt{--yth:36px;--ytt:min(26px,calc(var(--yth) - 5px))}html.yt body{padding-top:var(--yth)}html.yt .top,html.yt .modal{top:var(--yth)}html.yt .top .wrap{height:52px}html.yt nav.tabs button{height:52px;padding:1px 14px 0}html.yt-app{overflow:hidden}html.yt-app #ypill{display:none!important}' +
    '#ytb,#ytf,#ytb *{box-sizing:border-box}' +
    '#ytb{position:fixed;top:0;left:0;right:0;height:var(--yth);z-index:80;display:flex;align-items:center;gap:8px;padding:0 10px;background:#14213d;color:#b4bed3;font:600 13px/1 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;user-select:none;-webkit-user-select:none}' +
    '#ytb .yl{display:flex;gap:3px;flex:1 1 auto;min-width:0;height:var(--ytt);overflow-x:auto;scrollbar-width:none}#ytb .yl::-webkit-scrollbar{display:none}' +
    '#ytb .yt{flex:none;height:100%;display:flex;align-items:center;gap:7px;padding:0 7px 0 9px;border-radius:7px;cursor:pointer;outline:none}#ytb .yt[data-id=home]{padding-right:11px}' +
    '#ytb .yt:hover{color:#fff;background:rgba(255,255,255,.08)}#ytb .yt.on{color:#fff;background:rgba(255,255,255,.17)}' +
    '#ytb .yi{flex:none;width:16px;height:16px;font-size:14px;line-height:16px;text-align:center}#ytb .yi img{width:16px;height:16px;display:block;border-radius:4px}' +
    '#ytb .yn{flex:1 1 auto;min-width:0;max-width:240px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em}' +
    '#ytb .yx{flex:none;width:18px;height:18px;border:0;padding:0;border-radius:5px;background:none;color:inherit;font:400 15px/17px "Malgun Gothic",sans-serif;cursor:pointer;opacity:.5}' +
    '#ytb .yt:hover .yx,#ytb .yt.on .yx,#ytb .yt:focus-visible .yx{opacity:.75}#ytb .yt .yx:hover{opacity:1;background:rgba(255,255,255,.18)}' +
    /* 탭이 많아 자리가 모자랄 때: 짧은 이름은 그대로, 긴 이름부터 줄임. 안 보는 탭의 ×는 올렸을 때만 이름 끝에 겹쳐 띄움(폭이 흔들리지 않게) */
    '#ytb .tight .yt:not([data-id=home]){position:relative;flex:1 1 0;min-width:64px;max-width:max-content}#ytb .tight .yn{max-width:none}#ytb .tight .yt:not(.on):not([data-id=home]){padding-right:9px}' +
    '#ytb .tight .yt:not(.on) .yx{position:absolute;right:4px;top:calc(50% - 9px);opacity:0;background:#33405e}#ytb .tight .yt:not(.on):hover .yx,#ytb .tight .yt:not(.on):focus-visible .yx{opacity:1}#ytb .tight .yt:not(.on) .yx:hover{background:#4b5877}' +
    '#ytb .yo{flex:none;height:var(--ytt);border:0;padding:0 10px;border-radius:7px;background:none;color:inherit;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}#ytb .yo:hover{color:#fff;background:rgba(255,255,255,.09)}#ytb .yo[hidden]{display:none}' +
    '#ytb .yt:focus-visible,#ytb .yo:focus-visible{box-shadow:inset 0 0 0 2px #c9a45c}' +
    /* 창 제목줄 안: 높이·자리를 창 단추에 맞추고, 빈 곳은 창을 잡아 끄는 자리로 남김 */
    '@media (display-mode:window-controls-overlay){html.yt{--yth:env(titlebar-area-height,36px)}#ytb{padding-left:calc(env(titlebar-area-x,0px) + 10px);padding-right:calc(100vw - env(titlebar-area-x,0px) - env(titlebar-area-width,100vw) + 36px);-webkit-app-region:drag;app-region:drag}#ytb .yt,#ytb .yo{-webkit-app-region:no-drag;app-region:no-drag}}' +
    '#ytf{position:fixed;top:var(--yth);left:0;right:0;bottom:0;z-index:70;overflow:hidden;visibility:hidden;background:linear-gradient(#14213d 52px,transparent 0) #f3f4f7}html.yt-app #ytf{visibility:visible}' + /* 앱이 뜨기 전에도 머리 자리(52px)는 남색으로 이어 둠 */
    '#ytf iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0;visibility:hidden;color-scheme:normal}html.yt-app #ytf iframe.on{visibility:visible}#ytf iframe.ok{background:#fff}' +
    '#ytw{position:absolute;inset:0;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;font:500 15px/1.5 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;color:#5d6678}#ytw[hidden]{display:none}' +
    '#ytw button{border:1px solid #e2e5ec;background:#fff;color:#1b2333;border-radius:10px;padding:8px 14px;font:600 14px/1.4 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;cursor:pointer}' +
    /* 포털이 '처리 중' 흑백일 때도 머리 줄은 탭 줄과 같은 남색으로(앱은 head.css 7번이 같은 일을 함) */
    'html.yt.ygray::before,html.yt.ygray::after{content:"";position:fixed;top:var(--yth);left:0;right:0;height:52px;z-index:60;pointer-events:none;background:#f3ffff;mix-blend-mode:color-burn}html.yt.ygray::after{background:#14213d;mix-blend-mode:lighten}' +
    /* 포털의 스크롤 막대: 남색 줄이 창 끝까지 이어지고 막대는 그 아래에서 시작 */
    'html.yt::-webkit-scrollbar{width:14px;background:linear-gradient(#14213d calc(var(--yth) + 52px),#f3f4f7 0)}html.yt::-webkit-scrollbar-track{margin-top:calc(var(--yth) + 52px)}html.yt::-webkit-scrollbar-thumb{min-height:48px;border:4px solid transparent;border-radius:9px;background:#adb5c5 padding-box}html.yt::-webkit-scrollbar-thumb:hover{background-color:#8791a8}' +
    '@media print{html.yt{--yth:0px!important}#ytb,#ytf{display:none!important}html.yt body{padding-top:0}}';
  function build() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    bar = el('div'); bar.id = 'ytb'; bar.setAttribute('data-yfree', ''); /* 포털이 처리 중이라 잠겨도 다른 탭으로는 갈 수 있게(busy.js) */
    list = el('div', 'yl'); list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', '열린 앱');
    outB = el('button', 'yo', '새 창으로 빼기'); outB.type = 'button'; outB.hidden = true;
    bar.appendChild(list); bar.appendChild(outB);
    box = el('div'); box.id = 'ytf'; wait = el('div'); wait.id = 'ytw'; wait.hidden = true; box.appendChild(wait);
    /* body 밖에 둠: 처리 중 흑백(body 필터)이 탭 줄·앱까지 물들이거나 자리를 밀지 않게 */
    html.appendChild(bar); html.appendChild(box); html.classList.add('yt'); window.addEventListener('resize', fit);
    try { navigator.windowControlsOverlay.addEventListener('geometrychange', function () { fit(); rebar(); }); if (matchMedia('(display-mode:window-controls-overlay)').matches) setTimeout(rebar, 500); } catch (e) { } /* 제목줄 안에서는 창 단추 옆 빈자리가 바뀌어도 탭 폭을 다시 맞춤 */
    T.home = { id: 'home', title: '포털', tab: tabEl('home', '포털', 'icons/fever-192.png') }; list.appendChild(T.home.tab);
    list.addEventListener('mousedown', function (e) { if (e.button < 2) e.preventDefault(); }); /* 누르는 동안 초점이 탭 줄로 옮겨 가지 않게 */
    list.addEventListener('click', function (e) { var b = e.target.closest('.yt'); if (!b) return; if (e.target.closest('.yx')) close(b.dataset.id); else show(b.dataset.id); });
    list.addEventListener('auxclick', function (e) { var b = e.target.closest('.yt'); if (b && e.button === 1) { e.preventDefault(); close(b.dataset.id); } });
    list.addEventListener('wheel', function (e) { if (list.scrollWidth > list.clientWidth) { e.preventDefault(); list.scrollLeft += e.deltaY || e.deltaX; } }, { passive: false });
    list.addEventListener('keydown', barKey);
    outB.addEventListener('mousedown', function (e) { e.preventDefault(); });
    outB.addEventListener('click', function () { popOut(cur); });
  }
  function tabEl(id, name, icon) {
    var b = el('div', 'yt'), i = el('span', 'yi'), m; b.dataset.id = id; b.setAttribute('role', 'tab'); b.tabIndex = -1;
    if (/^https:\/\/|\.png$/.test(icon)) { m = el('img'); m.src = icon; m.alt = ''; i.appendChild(m); } else i.textContent = icon || '🧩';
    b.appendChild(i); b.appendChild(el('span', 'yn', name));
    if (id !== 'home') { var x = el('button', 'yx', '×'); x.type = 'button'; x.tabIndex = -1; x.title = '탭 닫기'; x.setAttribute('aria-label', name + ' 닫기'); b.appendChild(x); }
    return b;
  }
  /* 탭 줄 키보드: ←→로 옮기고 Enter로 열기, Delete로 닫기, Esc로 화면으로 */
  function barKey(e) {
    var L = [].slice.call(list.children), i = L.indexOf(document.activeElement), k = e.key, n; if (i < 0 || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'ArrowRight') n = L[(i + 1) % L.length]; else if (k === 'ArrowLeft') n = L[(i + L.length - 1) % L.length]; else if (k === 'Home') n = L[0]; else if (k === 'End') n = L[L.length - 1];
    if (n) { n.focus(); } else if (k === 'Enter' || k === ' ') show(L[i].dataset.id); else if (k === 'Escape') focusIn();
    else if (k === 'Delete') { if (close(L[i].dataset.id)) (list.children[i] || list.lastChild).focus(); } else return;
    e.preventDefault(); e.stopPropagation();
  }
  function paint() {
    order.forEach(function (id) {
      var t = T[id], b = t.tab, on = id === cur, n = b.querySelector('.yn');
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      if (n.textContent !== t.title) n.textContent = t.title; b.title = id === 'home' ? '' : t.title;
    });
    outB.hidden = cur === 'home'; document.title = cur === 'home' ? HOME : T[cur].title; fit();
    var t = T[cur]; wait.hidden = cur === 'home' || !!t.ok;
    if (!wait.hidden) {
      wait.textContent = t.bad ? '앱을 열지 못했습니다.' : '여는 중…';
      if (t.bad) { var r = el('button', '', '다시 시도'); r.type = 'button'; r.onclick = function () { load(t); }; wait.appendChild(r); }
    }
  }

  function fit() { list.classList.remove('tight'); list.classList.toggle('tight', list.scrollWidth > list.clientWidth); }
  /* 제목줄을 숨기거나 되돌리면 탭 줄 높이가 달라지는데, 크롬이 포털 스크롤 막대의 남색 칸 높이는 스스로 안 고침 → 막대를 새로 그리게 함 */
  var barH = 0; function rebar() { var h = bar.offsetHeight, s = document.documentElement.style; if (h === barH) return; barH = h; s.overflow = 'hidden'; void bar.offsetWidth; s.overflow = ''; }

  /* ---------- 열기·옮기기·닫기 ---------- */
  function make(id, title) {
    var a = app(id), t = T[id] = { id: id, title: title || a.name, fr: null, ok: false, bad: false, seq: 0 };
    t.tab = tabEl(id, t.title, a.icon); order.push(id); list.appendChild(t.tab); return t;
  }
  function live(t, d) { return !!t.fr && T[t.id] === t && t.doc === d; }
  function say(t) { try { t.doc.dispatchEvent(new t.win.Event('visibilitychange', { bubbles: true })); } catch (e) { } }
  /* 떠날 때 커서가 있던 칸(앱 안에 또 든 화면까지) → 돌아오면 이어서 칠 수 있게 */
  function caret(t) {
    var a; try { a = (t.doc || document).activeElement; while (a && a.tagName === 'IFRAME') a = a.contentDocument.activeElement; } catch (e) { }
    return a && a.tagName !== 'BODY' && !bar.contains(a) ? [a, [{ preventScroll: true }]] : null;
  }
  function focusIn() {
    var t = T[cur], z = t.foc, w = t.fr && t.fr.contentWindow, a = document.activeElement; t.foc = null;
    try {
      if (!w) { if (a && a !== document.body) a.blur(); } else if (!w.document.hasFocus()) { t.fr.focus(); w.focus(); }
      if (z && z[0].isConnected) z[0].focus.apply(z[0], z[1]);
    } catch (e) { }
  }
  function show(id) {
    var t = T[id], p = T[cur], f; if (!t) return false;
    if (p !== t) {
      p.foc = caret(p);
      /* 감추는 탭은 크기를 그대로 굳혀 둠: 창 크기를 바꿔도 안 보는 앱까지 다시 그리지 않게 */
      if (p.fr) { f = p.fr; f.style.width = f.offsetWidth + 'px'; f.style.height = f.offsetHeight + 'px'; f.classList.remove('on'); }
      mru = mru.filter(function (x) { return x !== id && x !== cur; }); mru.push(cur); cur = id; afterLogin = '';
    }
    html.classList.toggle('yt-app', id !== 'home'); document.body.inert = id !== 'home';
    if (t.fr) { t.fr.style.width = t.fr.style.height = ''; t.fr.classList.add('on'); }
    paint(); try { t.tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
    if (p !== t) {
      if (p.fr) say(p);
      if (t.fr) say(t); else if (id === 'home') document.dispatchEvent(new Event('visibilitychange')); /* 포털: 오래됐으면 목록 새로 받기 */
      save();
    }
    if (id !== 'home' && !t.fr && !t.busy) load(t);
    focusIn(); return true;
  }
  /* o.hash: 통행증 뒤에 붙일 자리(#room=…) · o.url: 이 주소 그대로(다른 앱이 만든 바로 가기) */
  function open(id, o) {
    o = o || {}; if (!can(id)) return false;
    var t = T[id];
    if (!t) { t = make(id); t.o = o; } else if (o.hash || (o.url && o.move)) {
      if (t.fr && dirty(t) && !confirm('「' + t.title + '」에 저장하지 않은 내용이 있습니다. 새로 고른 화면으로 옮기면 사라집니다. 옮길까요?')) return show(id);
      t.o = o; t.seq++; t.busy = false; drop(t);
    }
    return show(id);
  }
  function load(t) {
    var s = ++t.seq, o = t.o || {}, a = app(t.id), go; t.o = null; drop(t); t.busy = true; t.bad = false; if (cur === t.id) paint();
    go = o.url ? Promise.resolve(o.url) : env.pass(t.id).then(function (p) { a = app(t.id) || a; return a.url + (a.url.indexOf('?') < 0 ? '?' : '&') + 'yp=' + p; }, function () { return a.url; }).then(function (u) { return u + (o.hash || ''); });
    go.then(function (u) {
      if (T[t.id] !== t || t.seq !== s) return;
      t.busy = false; var f = t.fr = el('iframe'); f.title = t.title; f.src = u;
      f.addEventListener('load', function () { var ok = false; try { ok = !!f.contentWindow.document; } catch (e) { } if (t.fr !== f) return; if (ok) hook(f.contentWindow); t.bad = !ok; t.ok = ok; f.classList.toggle('ok', ok); if (!ok) { drop(t); t.busy = true; } paint(); });
      if (cur === t.id) f.classList.add('on'); else { f.style.width = box.clientWidth + 'px'; f.style.height = box.clientHeight + 'px'; }
      box.appendChild(f); watch(t, f); if (afterLogin === t.id) show(t.id); else if (cur === t.id) focusIn();
    });
  }
  /* 새 문서가 들어서면 바로 건다(busy.js가 먼저 걸었으면 아무 일도 안 함) */
  function watch(t, f) {
    var n = 0, i = setInterval(function () {
      if (t.fr !== f || ++n > 1200) return clearInterval(i);
      try { var w = f.contentWindow; if (w.location.href !== 'about:blank' && w.document.__yt !== 1 && w.document.documentElement) hook(w); if (w.document.__yt === 1) clearInterval(i); } catch (e) { }
    }, 50);
  }
  /* 화면에서는 바로 치우되 잠깐 뒤에 없앰: 막 누른 저장 요청이 끝까지 가게 */
  function drop(t) {
    var f = t.fr; if (!f) return; t.fr = null; t.ok = false; f.classList.remove('on'); f.tabIndex = -1; f.inert = true; say(t); t.doc = t.win = t.his = null;
    setTimeout(function () { f.remove(); }, 4000);
  }
  function close(id, sure) {
    var t = T[id], i; if (!t || id === 'home') return false;
    if (!sure && dirty(t)) { show(id); if (!confirm('저장하지 않은 내용이 있습니다. 탭을 닫으면 사라집니다. 닫을까요?')) return false; }
    if (cur === id) { mru = mru.filter(function (x) { return T[x] && x !== id; }); show(mru.pop() || 'home'); }
    delete T[id]; i = order.indexOf(id); order.splice(i, 1); mru = mru.filter(function (x) { return x !== id; }); t.seq++; drop(t); t.tab.remove(); fit(); save(); return true;
  }
  /* 앱이 '저장 안 한 내용' 경고(beforeunload)를 띄울 상태인지 미리 물어봄 */
  function dirty(t) {
    try { var e = t.doc.createEvent('BeforeUnloadEvent'); e.initEvent('beforeunload', false, true); t.win.dispatchEvent(e); return e.defaultPrevented || !!e.returnValue && e.returnValue !== true; } catch (e) { return false; }
  }
  function popOut(id) {
    var t = T[id], w; if (!t || id === 'home') return;
    if (dirty(t) && !confirm('저장하지 않은 내용이 있습니다. 새 창으로 옮기면 사라집니다. 옮길까요?')) return;
    w = env.win(t.title); if (!w) return env.say('새 창이 막혔습니다. 한 번 더 눌러 주세요.');
    env.send(id, w); close(id, true);
  }
  function step(n) {
    var h = cur === 'home' ? hub : T[cur].his, w = T[cur].win;
    if (h && h.can(n)) return h.move(n);
    try { if (w && w.navigation && w.navigation[n < 0 ? 'canGoBack' : 'canGoForward']) { w.navigation[n < 0 ? 'back' : 'forward'](); return true; } } catch (e) { }
    return false;
  }
  function back(n) { var t = T[cur]; if (t.doc && t.doc.documentElement.classList.contains('ylock')) return; if (!step(n) && n < 0 && cur !== 'home') show('home'); }
  function near(n) { var i = order.indexOf(cur); show(order[(i + n + order.length) % order.length]); }

  /* ---------- 주소 → 탭 ---------- */
  function where(u) {
    var x, p, g, hit = null; try { x = new URL(u, location.href); } catch (e) { return null; }
    if (x.origin !== location.origin) return null;
    p = x.pathname.replace(/index\.html$/, '');
    if (p === ROOT) {
      g = x.searchParams.get('go'); if (!g || g === env.equip) return { home: 1, view: g ? 'equip' : x.hash.slice(1) };
      return can(g) ? { id: g, go: 1, hash: ROOM.test(x.hash) ? x.hash : '' } : null;
    }
    env.apps().forEach(function (a) {
      var b, n = 0, own = true; if (!can(a.id)) return; b = new URL(a.url); if (b.pathname.replace(/index\.html$/, '') !== p) return;
      b.searchParams.forEach(function (v, k) { n++; if (x.searchParams.get(k) !== v) own = false; });
      if (own && (!hit || n > hit.n)) hit = { id: a.id, n: n, b: b };
    });
    if (!hit) return null;
    var more = []; x.searchParams.forEach(function (v, k) { if (!hit.b.searchParams.has(k)) more.push(k); });
    if (more.some(function (k) { return !/^(admin|t|stu)$/.test(k); })) return null; /* 강사용 링크(?r=)처럼 같은 주소라도 담당자 앱이 아닌 것은 지금처럼 새 창 */
    return { id: hit.id, url: more.length || x.hash ? x.href : '', move: /[#&]room=/.test(x.hash) || more.some(function (k) { return k !== 'admin'; }) };
  }
  /* 탭으로 열 주소면 열고 true. from = 누른 앱의 탭(없으면 포털·알림) */
  function route(u, from) {
    if (!env) return false; var r = where(u); if (!r) return false;
    if (r.home) { var gate = from && from.win && inHub(from.win); show('home'); if (gate) close(from.id, true); if (r.view) env.go(r.view); return true; }
    if (from && r.id === from.id) { if (!r.go) return false; from.o = { hash: r.hash }; load(from); return true; } /* [율곡FEVER!로 들어가기]: 그 탭에서 다시 들어감 */
    return open(r.id, r);
  }

  /* ---------- 앱 창(iframe)에 거는 것 ---------- */
  function tabOf(w) { for (var i = 1; i < order.length; i++) { var t = T[order[i]]; if (t.fr && t.fr.contentWindow === w) return t; } return null; }
  function hook(w) {
    var d, t; try { d = w.document; if (!env || d.__yt === 1) return; t = tabOf(w); if (!t) return; d.__yt = 1; } catch (e) { return; }
    t.win = w; t.doc = d; t.ok = true; t.bad = false; t.fr.classList.add('ok');
    d.documentElement.setAttribute('data-ytab', ''); /* 탭 안이라는 표시: 앱 머리가 그려지기 전에도 그 자리를 남색으로(head.css 7번) */
    var hid = Object.getOwnPropertyDescriptor(w.Document.prototype, 'hidden').get;
    Object.defineProperty(d, 'hidden', { configurable: true, get: function () { return !live(t, d) || cur !== t.id || hid.call(d); } });
    Object.defineProperty(d, 'visibilityState', { configurable: true, get: function () { return d.hidden ? 'hidden' : 'visible'; } });
    t.his = hist(w);
    var op = w.open; w.open = function (u, n) { try { if (u && !/^_(self|top|parent)$/i.test(n || '') && route(new URL(u, d.baseURI).href, t)) return null; } catch (e) { } return op.apply(w, arguments); };
    links(w, t); keys(w); quiet(w, t); noDrop(w);
    var name = function () { var x = d.title; if (x && x !== t.title && live(t, d) && !inHub(w)) { t.title = x; paint(); save(); } };
    new w.MutationObserver(name).observe(d.head || d.documentElement, { childList: true, characterData: true, subtree: true });
    d.addEventListener('DOMContentLoaded', function () { bases(d); name(); }); name();
    d.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') try { inner(e.target.contentWindow, t); } catch (x) { } }, true);
    w.addEventListener('pagehide', function () { if (t.fr && t.doc === d) { t.doc = t.win = t.his = null; watch(t, t.fr); } });
    try { w.navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && 'go' in e.data && live(t, d)) show(t.id); }); } catch (e) { } /* 연수생 앱 알림을 눌러 이 화면을 찾은 경우 */
    if (cur === t.id) paint();
  }
  function inHub(w) { return w.location.pathname.replace(/index\.html$/, '') === ROOT; } /* 앱 탭이 잠깐 도구함(?go=)을 거쳐 통행증을 받는 중 */
  function bases(d) { [].forEach.call(d.querySelectorAll('base[target]'), function (b) { b.removeAttribute('target'); }); }
  function linkOf(e) { var p = e.composedPath ? e.composedPath() : [], i; for (i = 0; i < p.length; i++) if ((p[i].tagName === 'A' || p[i].tagName === 'AREA') && typeof p[i].href === 'string' && p[i].href) return p[i]; return null; }
  function links(w, t) {
    var d = w.document; bases(d);
    /* 맨 바깥(_top)을 바꾸는 링크는 이 탭 안에서만 바뀌게 */
    w.addEventListener('click', function (e) { var a = linkOf(e); if (a && /^_(top|parent)$/i.test(a.target)) a.target = '_self'; }, true);
    w.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var a = linkOf(e); if (a && !a.hasAttribute('download') && a.getAttribute('href').charAt(0) !== '#' && route(a.href, t)) e.preventDefault();
    });
    /* 앱이 스스로 주소를 바꿔 다른 앱으로 갈 때(연수생 화면 → [관리 화면으로]): 이 탭은 그대로 두고 그 앱의 탭으로 */
    try {
      w.navigation.addEventListener('navigate', function (e) {
        if (e.navigationType !== 'push' || !e.cancelable || e.hashChange || e.downloadRequest != null || e.formData || !live(t, d)) return;
        var r = where(e.destination.url); if (r && r.id !== t.id && route(e.destination.url, t)) e.preventDefault();
      });
    } catch (e) { }
  }
  /* 앱 안에 또 든 화면(연수생 앱의 설문 관리): 링크·단축키·초점만 */
  function inner(w, t) { var d = w.document; if (d.__yt === 1 || w.location.href === 'about:blank') return; d.__yt = 1; links(w, t); keys(w); quiet(w, t); noDrop(w); }
  /* 안 보는 탭의 앱이 뒤에서 입력칸이나 창(dialog)으로 초점을 가져가, 지금 다른 탭에서 치던 글이 그쪽으로 새지 않게. 가려던 칸은 기억했다가 그 탭을 볼 때 옮김 */
  function quiet(w, t) {
    var d = t.doc, H = w.HTMLElement.prototype, D = w.HTMLDialogElement.prototype, fo = H.focus, cl = D.close;
    function bg() { return cur !== t.id || !live(t, d); }
    function mute(x, f, a, on) { var i = on.inert; on.inert = true; try { return f.apply(x, a); } finally { on.inert = i; } } /* 그 순간만 on이 초점을 못 받게 */
    H.focus = function () { if (bg()) t.foc = [this, arguments]; else return fo.apply(this, arguments); };
    ['show', 'showModal'].forEach(function (k) {
      var f = D[k]; D[k] = function () {
        var a = w.document.activeElement; if (!bg()) { this.__yf = a && a.tagName !== 'BODY' ? a : null; return f.apply(this, arguments); }
        t.foc = [this.querySelector('[autofocus]') || this.querySelector('input,select,textarea,button,a[href],[tabindex]') || this, []]; return mute(this, f, arguments, this);
      };
    });
    D.close = function () { var z = this.__yf; if (!z || !this.open || !bg()) return cl.apply(this, arguments); t.foc = [z, [{ preventScroll: true }]]; return mute(this, cl, arguments, z); };
    /* 그래도 가져갔으면 치던 칸으로 되돌림 */
    lost(w, t); w.addEventListener('focus', function () { if (!bg()) return; if (T[cur].lost) T[cur].foc = T[cur].lost; setTimeout(focusIn, 0); });
    /* 뒤에 있는 앱이 띄우는 알림·확인 창은 어느 앱 말인지 앞에 붙임 */
    ['alert', 'confirm', 'prompt'].forEach(function (k) { var f = w[k]; w[k] = function () { var a = [].slice.call(arguments); if (bg()) a[0] = '「' + t.title + '」 ' + a[0]; return f.apply(w, a); }; });
  }
  function lost(w, t) { w.addEventListener('focusout', function (e) { t.lost = [e.target, [{ preventScroll: true }]]; setTimeout(function () { t.lost = null; }, 0); }, true); }
  /* 놓을 곳이 아닌 데 파일을 떨어뜨려도 화면이 그 파일로 바뀌지 않게 */
  function noDrop(w) {
    ['dragover', 'drop'].forEach(function (k) {
      w.addEventListener(k, function (e) {
        if (e.defaultPrevented || !e.dataTransfer || [].indexOf.call(e.dataTransfer.types, 'Files') < 0 || (e.target.closest && e.target.closest('input[type=file]'))) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'none';
      });
    });
  }
  /* 뒤로 가기 칸을 탭마다 따로: 창 하나의 방문 기록을 여러 앱이 나눠 쓰면 한 앱의 뒤로 가기가 다른 앱에서 일어남 */
  function hist(w, top) {
    var H = w.history, rep = w.History.prototype.replaceState, st = [{ s: null, u: w.location.href }], i = 0;
    function real(u) { rep.call(H, top ? { ytg: gn } : null, '', u); }
    function url(u) { if (u != null && u !== '') real(u); return w.location.href; }
    function cl(s) { try { return s == null ? null : w.structuredClone(s); } catch (e) { return s; } }
    function def(k, v) { Object.defineProperty(H, k, { configurable: true, writable: true, value: v }); }
    function move(n) {
      var j = i + n, o = w.location.href, e; if (j < 0 || j >= st.length) return false;
      i = j; if (st[i].u !== o) real(st[i].u);
      e = new w.PopStateEvent('popstate', { state: st[i].s }); e.yt = 1; w.dispatchEvent(e);
      if (o.split('#')[0] === st[i].u.split('#')[0] && o !== st[i].u) w.dispatchEvent(new w.HashChangeEvent('hashchange', { oldURL: o, newURL: st[i].u }));
      return true;
    }
    def('pushState', function (s, x, u) { var h = url(u); st.length = i + 1; st.push({ s: cl(s), u: h }); i++; });
    def('replaceState', function (s, x, u) { st[i] = { s: cl(s), u: url(u) }; });
    def('go', function (n) { n = n | 0; if (!n) return w.location.reload(); setTimeout(function () { move(n); }, 0); });
    def('back', function () { H.go(-1); }); def('forward', function () { H.go(1); });
    Object.defineProperty(H, 'state', { configurable: true, get: function () { return st[i].s; } });
    Object.defineProperty(H, 'length', { configurable: true, get: function () { return st.length; } });
    return { can: function (n) { return i + n >= 0 && i + n < st.length; }, move: move };
  }
  /* 브라우저의 뒤로 단추: 창 자체의 기록에는 빈 칸 몇 개만 두고, 눌리면 지금 탭 안에서 한 단계 뒤로. 앱에 더 돌아갈 데가 없으면 포털로 */
  function stateTop() { return Object.getOwnPropertyDescriptor(RH, 'state').get.call(history); }
  function arm() { gn = (stateTop() || {}).ytg || 0; while (gn < GUARD) { gn++; RH.pushState.call(history, { ytg: gn }, ''); } }
  function onPop(e) {
    if (e.yt) return; e.stopImmediatePropagation();
    var was = gn, n = gn = (stateTop() || {}).ytg || 0; if (n === was) return;
    if (n > was) return void step(1);
    if (step(-1)) return; if (cur !== 'home') return void show('home');
    RH.go.call(history, -(n + 1)); /* 포털 첫 화면이면 원래처럼 이전 사이트로 */
  }
  /* 단축키: 지금 탭에만 듣게. 탭 고르기·닫기 키(Ctrl+Tab·Ctrl+1~9·Ctrl+PgUp/PgDn·Ctrl+W)는 설치한 FEVER! 창에서만. 브라우저 탭으로 쓸 때는 크롬 탭에 쓰는 키라 그대로 둠 */
  function keys(w) {
    w.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      var c = e.ctrlKey || e.metaKey, s = e.shiftKey, a = e.altKey, k = e.key, o = e.code, f = null, on = cur !== 'home', own = c && !a && !matchMedia('(display-mode:browser)').matches;
      if (a && !c && !s && (k === 'ArrowLeft' || k === 'ArrowRight')) f = function () { back(k === 'ArrowLeft' ? -1 : 1); };
      else if (k === 'BrowserBack' || k === 'BrowserForward') f = function () { back(k === 'BrowserBack' ? -1 : 1); };
      else if (!s && !a && (k === 'F5' && !c || c && o === 'KeyR')) f = refresh();
      else if (own && k === 'Tab') f = function () { near(s ? -1 : 1); };
      else if (own && !s && (k === 'PageUp' || k === 'PageDown')) f = function () { near(k === 'PageUp' ? -1 : 1); };
      else if (own && !s && /^Digit[1-9]$/.test(o)) f = function () { show(o === 'Digit9' ? order[order.length - 1] : order[+o.slice(5) - 1]); };
      else if (own && !s && on && (o === 'KeyW' || k === 'F4')) f = function () { close(cur); };
      else if (c && !a && !s && on && o === 'KeyP' && T[cur].win) f = function () { T[cur].win.print(); };
      if (f) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat || k === 'Tab') f(); }
    }, true);
    ['mousedown', 'mouseup', 'auxclick'].forEach(function (k) {
      w.addEventListener(k, function (e) { if (e.button !== 3 && e.button !== 4) return; e.preventDefault(); e.stopImmediatePropagation(); if (k === 'mouseup') back(e.button === 3 ? -1 : 1); }, true);
    });
    ['pointerdown', 'keydown'].forEach(function (k) { w.addEventListener(k, arm, { capture: true, passive: true }); });
  }
  /* F5: 앱 탭이면 그 앱만, 포털이면 열어 둔 앱은 그대로 두고 포털 자료만. 열린 앱이 없으면 원래 새로고침(Ctrl+F5는 늘 전체) */
  function refresh() {
    if (cur === 'home') return order.some(function (x) { return T[x].fr; }) ? env.refresh : null;
    return function () { var t = T[cur]; if (t.fr) try { t.fr.contentWindow.location.reload(); } catch (e) { load(t); } else if (!t.busy || t.bad) load(t); };
  }

  /* ---------- 지난 탭 ---------- */
  function save() {
    var s = JSON.stringify({ who: env.who(), on: cur, tabs: order.slice(1).map(function (id) { return { id: id, t: T[id].title.replace(/^\(\d+\)\s*/, '') }; }) });
    try { sessionStorage.setItem(KEY, s); } catch (e) { } if (first) try { localStorage.setItem(KEY, s); } catch (e) { }
  }
  function restore(S, stay) {
    var o; try { o = JSON.parse(S.getItem(KEY) || 'null'); } catch (e) { } if (!o || o.who !== env.who() || !o.tabs) return false;
    o.tabs.forEach(function (x) { if (!T[x.id] && can(x.id)) make(x.id, x.t); });
    if (!stay && cur === 'home' && T[o.on]) show(o.on); else paint(); return true;
  }

  window.YTabs = {
    on: false, pc: pc,
    /* e: { apps, pass(id), who(), go(view), refresh(), equip, win(title), send(id, w), say(msg) } · o.open = 알림에서 바로 열 앱 */
    init: function (e, o) {
      if (env || !pc()) return; env = e; o = o || {}; this.on = true; HOME = document.title;
      build(); hub = hist(window, true); gn = (stateTop() || {}).ytg || 0; keys(window); noDrop(window); lost(window, T.home); window.addEventListener('popstate', onPop, true);
      /* 새로고침이면 이 창의 탭, 새로 켠 것이면 지난번 탭. FEVER!를 두 창 띄우면 먼저 뜬 창만 지난 탭을 되살리고 기억함 */
      var nv = (performance.getEntriesByType('navigation')[0] || {}).type, done = nv === 'reload' && restore(sessionStorage, !!o.open); paint();
      var take = function () { first = true; if (!done) { done = true; restore(localStorage, !!o.open); } save(); };
      if (navigator.locks) navigator.locks.request('yf-tabs', { ifAvailable: true }, function (l) {
        if (l) { take(); return new Promise(function () { }); }
        done = true; navigator.locks.request('yf-tabs', function () { first = true; save(); return new Promise(function () { }); });
      }).catch(take); else take();
      if (o.open) open(o.open, { hash: ROOM.test(o.hash || '') ? o.hash : '' });
    },
    can: function (id) { return this.on && can(id); },
    open: open,
    route: function (u) { return this.on && route(u); },
    hook: hook,
    /* 탭 안에서 도구함 첫 화면이 열린 경우: 그 탭은 닫고 포털로 */
    home: function (w, view) { var t = env && tabOf(w); if (!t) return false; show('home'); close(t.id, true); if (view) env.go(view); return true; },
    /* 구글 로그인을 다시 받아야 할 때: 포털을 보여 주고, 끝나면 열던 탭으로 */
    login: function () { if (this.on && cur !== 'home') { var id = cur; show('home'); afterLogin = id; } },
    /* 로그아웃: 저장 안 한 내용이 있으면 먼저 물어보고 지난 탭 기억을 지움. 취소하면 false */
    bye: function () {
      if (!this.on) return true;
      if (order.some(function (id) { return T[id].fr && dirty(T[id]); }) && !confirm('저장하지 않은 내용이 있는 탭이 있습니다. 로그아웃하면 사라집니다. 로그아웃할까요?')) return false;
      save = function () { }; try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) { } return true;
    }
  };
  /* PC 알림을 누르면 서비스워커(sw.js)가 물어봄: 이 창에서 탭으로 열 수 있으면 열고 알려 줌 */
  if ('serviceWorker' in navigator && window.parent === window) navigator.serviceWorker.addEventListener('message', function (e) {
    if (e.data && e.data.ytab && e.ports[0]) e.ports[0].postMessage({ ok: !!window.YTabs.route(e.data.ytab) });
  });
})();
