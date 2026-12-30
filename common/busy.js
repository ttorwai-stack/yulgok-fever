/* 율곡FEVER! 공통 진행 표시(12.18) — 모든 자작 앱에 같은 모양으로
   진행 표시는 하나만(12.19 사용자: "로딩이 보이게 하는 건 하나로 충분, 적당한 위치에"):
   서버와 주고받는 동안 화면 아래 가운데에 "처리 중…" 알림 하나. 아래에 붙은 메뉴가 있으면 그 바로 위에.
   방금 누른 단추는 끝날 때까지 흐려지고 다시 눌리지 않음(바람개비는 안 붙임). 위쪽 막대는 쓰지 않음.
   자동으로 몇 초마다 새로 받아 오는 일(배경 갱신)은 표시하지 않음: 사람이 누르거나 고른 직후, 화면을 처음 열 때, 이미 표시 중인 일에 이어진 것만 표시
   쓰는 법: <script src="../common/busy.js"></script> (fetch는 자동으로 잡힘)
   fetch가 아닌 오래 걸리는 일은 YBusy.track(promise, '파일 읽는 중') 으로 감쌈
   (12.21 사용자) 처리 중에는 화면 전체를 흑백으로 바꾸고 먹통으로: 누르기·끌기·키 입력이 모두 무효(창 안 단추 포함).
   알림이 사라지고 색이 돌아오면 다시 쓸 수 있는 상태. 흑백은 0.15초 넘게 걸릴 때만(짧은 일은 깜빡이지 않게), 입력 막기는 바로.
   끝나지 않는 요청에 갇히지 않게 60초가 지나면 저절로 풀림
   (12.21 사용자) 잠깐 열어 보는 일(창·카드 열기, 목록 보기 등 읽기)은 흑백·잠금 없이 그대로 둠(깜빡임이 보기 싫음).
   흑백·잠금은 시간이 걸리는 일만: 저장·지우기·옮기기·복사·올리기·보내기 같은 쓰기 요청, 화면을 처음 여는 첫 불러오기, YBusy.track.
   읽기는 1초가 넘을 때만 아래 '불러오는 중…' 알림만 띄움. 요청마다 직접 정하려면 fetch 옵션 yheavy:true(흑백) / ylight:true(가볍게). */
(function () {
  /* (12.29) PC FEVER! 탭 안에서 열렸으면 바깥 창(common/tabs.js)에 알려, 뒤로 가기·링크·새로고침 키가 이 탭에만 듣게 앱 코드보다 먼저 걸게 함 */
  try { if (window.parent !== window && window.parent.YTabs) window.parent.YTabs.hook(window); } catch (e) { }
  if (window.YBusy) return;
  /* (12.30 사용자 "날짜 입력 창 이상") PC 크롬은 max가 없는 날짜칸의 연도를 6자리까지 받아 '202701-06'이 됨. 4자리에서 월로 넘어가게 max를 채움(모든 앱 날짜칸) */
  var DMAX = { date: '9999-12-31', 'datetime-local': '9999-12-31T23:59', month: '9999-12' };
  function dcap(e) { var t = e.target; if (t && t.tagName === 'INPUT' && DMAX[t.type] && !t.max) t.max = DMAX[t.type]; }
  document.addEventListener('pointerdown', dcap, true); document.addEventListener('focusin', dcap, true);
  var css =
    '#ypill{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;background:#16213d;color:#fff;font:600 13px/1 Pretendard,system-ui,sans-serif;padding:9px 14px 9px 12px;border-radius:999px;display:none;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
    '#ypill.on{display:flex}#ypill b{width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:yspin .7s linear infinite;display:inline-block;box-sizing:border-box}' +
    '#ypill b{border-color:#e0b13c;border-right-color:transparent}' +
    '@supports(-webkit-touch-callout:none){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' + /* 아이폰: 16px보다 작은 입력칸에 들어가면 화면이 확대된 채 안 돌아옴 */
    '@media(max-width:700px){html{overflow-x:clip;touch-action:pan-y}body{overflow-x:clip;overscroll-behavior-x:none}}' +
    /* (12.25 사용자 "글자가 넘치고 가로로 표류") 폰 공통 넘침 방지: 입력칸이 칸보다 커지지 않게, 아이폰 날짜칸이 기본 폭을 고집해 줄 전체를 밀어내지 않게, 그림·긴 글자도 화면 안에서 줄바꿈 */
    '@media(max-width:700px){input,select,textarea,button{max-width:100%}input,select,textarea{min-width:0}img,video,iframe,canvas{max-width:100%}pre{white-space:pre-wrap}body{overflow-wrap:break-word}}' +
    '@supports(-webkit-touch-callout:none){@media(max-width:700px){input[type=date],input[type=time],input[type=datetime-local],input[type=month]{-webkit-appearance:none;appearance:none;min-width:0;min-height:2.6em;text-align:left;background-clip:padding-box}input::-webkit-date-and-time-value{text-align:left;margin:0}}}' + /* 폰: 스크롤은 세로 하나만. 화면이 가로로 밀리거나 확대돼 돌아다니지 않게(안쪽 가로 넘김 칸은 그대로 움직임) */
    'html{-webkit-tap-highlight-color:transparent}.ybusy{pointer-events:none;opacity:.7}' +
    'html.ylock,html.ylock *{cursor:progress!important}html.ygray body,html.ygray dialog[open]{filter:grayscale(1) brightness(.97);transition:filter .15s}' +
    '#ypill[popover]{margin:0;inset:auto;left:50%;border:0}#ypill.lk{background:#2b2f38}' +
    '@keyframes yspin{to{transform:rotate(360deg)}}' +
    '@media(prefers-reduced-motion:reduce){#ypill b{animation-duration:1.6s}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var pill, n = 0, nb = 0, pillT = 0, label = '';
  function els() {
    if (pill || !document.body) return;
    pill = document.createElement('div'); pill.id = 'ypill'; pill.setAttribute('role', 'status'); pill.appendChild(document.createElement('b')); pill.appendChild(document.createElement('span'));
    try { if (pill.showPopover) pill.popover = 'manual'; } catch (x) { } /* 열린 창(dialog) 위에도 보이게 맨 위 층에 */
    document.body.appendChild(pill);
  }
  /* 아래에 붙어 있는 메뉴·단추 줄이 있으면 그 바로 위에 띄움(가리지 않게) */
  function place() {
    var bot = 18;
    try {
      var es = document.elementsFromPoint(innerWidth / 2, innerHeight - 3);
      for (var k = 0; k < es.length; k++) {
        var e = es[k]; if (e === pill || e === document.body || e === document.documentElement) continue;
        for (var q = e; q && q !== document.body; q = q.parentElement) {
          if (getComputedStyle(q).position === 'fixed') { var r = q.getBoundingClientRect(); if (r.height < innerHeight / 3 && r.bottom > innerHeight - 6) bot = Math.round(innerHeight - r.top + 12); k = es.length; break; }
        }
      }
    } catch (x) { }
    pill.style.bottom = bot + 'px';
  }
  /* 먹통: 처리 중엔 사람 입력을 모두 버림(스크롤만 허용) */
  var lk = 0, grayT = 0, lockT = 0, root = document.documentElement;
  function setLock(on) {
    if (on === !!lk) return; lk = on ? 1 : 0;
    clearTimeout(grayT); clearTimeout(lockT);
    if (on) {
      root.classList.add('ylock'); grayT = setTimeout(function () { root.classList.add('ygray'); }, 150);
      lockT = setTimeout(function () { n = 0; upd(); }, 60000);
      try { var a = document.activeElement; if (a && a !== document.body && a.blur && !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.blur(); } catch (x) { }
    } else { root.classList.remove('ylock', 'ygray'); }
  }
  function eat(e) {
    if (!lk || (e.target && e.target.closest && e.target.closest('[data-yfree]'))) return; /* 포털이 처리 중이어도 위쪽 탭 줄로는 다른 앱에 갈 수 있음 */
    if (e.type === 'keydown' && (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && /^[rR]$/.test(e.key)))) return; /* 새로고침은 둠 */
    e.preventDefault(); e.stopImmediatePropagation();
  }
  ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'touchstart', 'keydown', 'keypress', 'beforeinput', 'dragstart', 'drop', 'submit', 'paste', 'cut'].forEach(function (t) {
    window.addEventListener(t, eat, { capture: true, passive: false });
  });
  function upd() {
    els(); if (!pill) return;
    clearTimeout(pillT); setLock(n > 0);
    if (n > 0) {
      pillT = setTimeout(function () { pill.lastChild.textContent = (label || '처리 중…') + ' 잠시 기다려 주세요'; place(); pill.classList.add('on'); try { if (pill.showPopover && !pill.matches(':popover-open')) pill.showPopover(); } catch (x) { } }, 150);
    } else { pill.classList.remove('on'); label = ''; try { if (pill.hidePopover && pill.matches(':popover-open')) pill.hidePopover(); } catch (x) { } }
  }
  /* 방금 누른 단추 기억 */
  var lastBtn = null, lastAt = 0, userAt = 0;
  ['click', 'submit', 'change', 'drop', 'pointerup', 'keydown'].forEach(function (t) { document.addEventListener(t, function (e) { if (t !== 'keydown' || e.key === 'Enter') userAt = Date.now(); }, true); });
  function wanted() { return Date.now() - userAt < 1500 || (window.performance && performance.now() < 6000) || n > 0; }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,.btn,[role=button],a[data-act],input[type=submit]');
    lastBtn = b; lastAt = Date.now();
  }, true);
  document.addEventListener('submit', function (e) { var b = e.submitter || (e.target && e.target.querySelector('button:not([type=button]),input[type=submit]')); if (b) { lastBtn = b; lastAt = Date.now(); } }, true);
  function start(lbl) {
    n++; if (lbl) label = lbl;
    var b = (lastBtn && Date.now() - lastAt < 600 && document.contains(lastBtn)) ? lastBtn : null;
    /* 메뉴·탭 단추에는 고리를 붙이지 않음: 아래 '처리 중…'과 겹쳐 이중으로 돌고 글자가 밀림 */
    if (b && b.closest('nav,[role=tablist],.tabs,.bottom')) b = null;
    if (b) { nb++; b._yb = (b._yb || 0) + 1; b.classList.add('ybusy'); b.setAttribute('aria-busy', 'true'); }
    upd();
    var done = false;
    return function () {
      if (done) return; done = true; n = Math.max(0, n - 1); if (b) nb = Math.max(0, nb - 1);
      if (b && --b._yb <= 0) { b._yb = 0; b.classList.remove('ybusy'); b.removeAttribute('aria-busy'); }
      upd();
    };
  }
  /* 가벼운 읽기: 잠금·흑백 없이, 1초 넘으면 알림만 */
  var ln = 0, lnT = 0;
  function startLight() {
    ln++;
    if (ln === 1) { clearTimeout(lnT); lnT = setTimeout(function () { if (ln > 0 && n === 0) { els(); if (!pill) return; pill.lastChild.textContent = '불러오는 중…'; place(); pill.classList.add('on'); try { if (pill.showPopover && !pill.matches(':popover-open')) pill.showPopover(); } catch (x) { } } }, 1000); }
    var done = false;
    return function () { if (done) return; done = true; ln = Math.max(0, ln - 1); if (!ln) { clearTimeout(lnT); if (n === 0 && pill) { pill.classList.remove('on'); try { if (pill.hidePopover && pill.matches(':popover-open')) pill.hidePopover(); } catch (x) { } } } };
  }
  /* 쓰기로 보는 동사(함수 이름을 낱말로 나눠 하나라도 같으면): apiSaveTodo → save, apiDocUp → up, adm_delRoom → del */
  var WRITE_W = ' save add del delete set move copy up upload link unlink exclude make order rename mkdir rmdir send post submit apply approve reject lock unlock book cancel clear reset import sync create remove update write mark reg register join edit ack confirm pay clone purge extend respond bulk decide restore scan sub unsub off hide show request start done mail cmt ';
  function heavyOf(o) {
    if (o && o.yheavy) return true; if (o && o.ylight) return false;
    if (window.performance && performance.now() < 6000) return true; /* 화면을 처음 여는 중 */
    var b = o && o.body, m = typeof b === 'string' ? /"fn"\s*:\s*"([^"]+)"/.exec(b) : null;
    if (!m) return !!(o && o.method && String(o.method).toUpperCase() !== 'GET'); /* 이름을 모르면 POST는 무거운 쪽으로 */
    var w = m[1].replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
    for (var i = 0; i < w.length; i++) if (w[i] && WRITE_W.indexOf(' ' + w[i] + ' ') >= 0) return true;
    return false;
  }
  /* (12.30) 인터넷이 끊기면 브라우저는 'Failed to fetch'·'Load failed'처럼 영어로만, 구글 서버가 잠깐 막히면 답 대신 HTML 쪽을 줘 'Unexpected token <'로만 알려 줌
     → 어느 앱에서나 우리말로 보이게 여기서 한 번에 바꿈 */
  function netErr(e) { if (!e || e.name !== 'TypeError') return e; var x = new TypeError('인터넷 연결이 끊긴 것 같아요. 연결을 확인하고 다시 해 주세요.'); x.net = true; return x; }
  function koJson(r) {
    try { if (/^https:\/\/script\.google(usercontent)?\.com\//.test(r.url || '') || !r.url) { var j = r.json; r.json = function () { return j.call(r).catch(function (e) { if (e && e.name === 'SyntaxError') e = new Error('서버가 잠깐 답하지 못했어요. 잠시 뒤 다시 해 주세요.'); throw e; }); }; } } catch (x) { }
    return r;
  }
  var of = window.fetch;
  if (of) window.fetch = function () {
    var o = arguments[1], end = (o && o.ybg) || !wanted() ? function () { } : (heavyOf(o) ? start() : startLight()), p; /* ybg:true = 배경 갱신(표시·잠금 안 함) */
    try { p = of.apply(this, arguments); } catch (e) { end(); throw e; }
    return p.then(function (r) { end(); return koJson(r); }, function (e) { end(); throw netErr(e); });
  };
  window.YBusy = {
    track: function (p, lbl) { var end = start(lbl); return Promise.resolve(p).then(function (v) { end(); return v; }, function (e) { end(); throw e; }); },
    start: start
  };
})();
