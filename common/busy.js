/* 율곡FEVER! 공통 진행 표시(12.18) — 모든 자작 앱에 같은 모양으로
   진행 표시는 하나만(12.19 사용자: "로딩이 보이게 하는 건 하나로 충분, 적당한 위치에"):
   서버와 주고받는 동안 화면 아래 가운데에 "처리 중…" 알림 하나. 아래에 붙은 메뉴가 있으면 그 바로 위에.
   방금 누른 단추는 끝날 때까지 흐려지고 다시 눌리지 않음(바람개비는 안 붙임). 위쪽 막대는 쓰지 않음.
   자동으로 몇 초마다 새로 받아 오는 일(배경 갱신)은 표시하지 않음: 사람이 누르거나 고른 직후, 화면을 처음 열 때, 이미 표시 중인 일에 이어진 것만 표시
   쓰는 법: <script src="../common/busy.js"></script> (fetch는 자동으로 잡힘)
   fetch가 아닌 오래 걸리는 일은 YBusy.track(promise, '파일 읽는 중') 으로 감쌈 */
(function () {
  if (window.YBusy) return;
  var css =
    '#ypill{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;background:#16213d;color:#fff;font:600 13px/1 Pretendard,system-ui,sans-serif;padding:9px 14px 9px 12px;border-radius:999px;display:none;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
    '#ypill.on{display:flex}#ypill b{width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:yspin .7s linear infinite;display:inline-block;box-sizing:border-box}' +
    '#ypill b{border-color:#e0b13c;border-right-color:transparent}' +
    '@supports(-webkit-touch-callout:none){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' + /* 아이폰: 16px보다 작은 입력칸에 들어가면 화면이 확대된 채 안 돌아옴 */
    '@media(max-width:700px){html{overflow-x:clip;touch-action:pan-y}body{overflow-x:clip;overscroll-behavior-x:none}}' + /* 폰: 스크롤은 세로 하나만. 화면이 가로로 밀리거나 확대돼 돌아다니지 않게(안쪽 가로 넘김 칸은 그대로 움직임) */
    'html{-webkit-tap-highlight-color:transparent}.ybusy{pointer-events:none;opacity:.7}' +
    '@keyframes yspin{to{transform:rotate(360deg)}}' +
    '@media(prefers-reduced-motion:reduce){#ypill b{animation-duration:1.6s}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var pill, n = 0, nb = 0, pillT = 0, label = '';
  function els() {
    if (pill || !document.body) return;
    pill = document.createElement('div'); pill.id = 'ypill'; pill.setAttribute('role', 'status'); pill.appendChild(document.createElement('b')); pill.appendChild(document.createElement('span'));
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
  function upd() {
    els(); if (!pill) return;
    clearTimeout(pillT);
    if (n > 0) {
      pillT = setTimeout(function () { pill.lastChild.textContent = label || '처리 중…'; place(); pill.classList.add('on'); }, 400);
    } else { pill.classList.remove('on'); label = ''; }
  }
  /* 방금 누른 단추 기억 */
  var lastBtn = null, lastAt = 0, userAt = 0;
  ['click', 'submit', 'change', 'drop', 'keydown'].forEach(function (t) { document.addEventListener(t, function (e) { if (t !== 'keydown' || e.key === 'Enter') userAt = Date.now(); }, true); });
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
  var of = window.fetch;
  if (of) window.fetch = function () {
    var end = wanted() ? start() : function () { }, p;
    try { p = of.apply(this, arguments); } catch (e) { end(); throw e; }
    return p.then(function (r) { end(); return r; }, function (e) { end(); throw e; });
  };
  window.YBusy = {
    track: function (p, lbl) { var end = start(lbl); return Promise.resolve(p).then(function (v) { end(); return v; }, function (e) { end(); throw e; }); },
    start: start
  };
})();
