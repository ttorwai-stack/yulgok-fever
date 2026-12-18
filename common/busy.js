/* 율곡FEVER! 공통 진행 표시(12.18) — 모든 자작 앱에 같은 모양으로
   1) 서버와 주고받는 동안 화면 맨 위에 금빛 막대가 흐름
   2) 방금 누른 단추에는 바람개비(돌아가는 고리)가 붙고, 끝날 때까지 다시 눌리지 않음
   3) 1.5초가 넘으면 아래쪽에 "처리 중…" 알림
   자동으로 몇 초마다 새로 받아 오는 일(배경 갱신)은 표시하지 않음: 사람이 누르거나 고른 직후, 화면을 처음 열 때, 이미 표시 중인 일에 이어진 것만 표시
   쓰는 법: <script src="../common/busy.js"></script> (fetch는 자동으로 잡힘)
   fetch가 아닌 오래 걸리는 일은 YBusy.track(promise, '파일 읽는 중') 으로 감쌈 */
(function () {
  if (window.YBusy) return;
  var css = '#ybar{position:fixed;left:0;top:0;right:0;height:3px;z-index:2147483000;pointer-events:none;opacity:0;transition:opacity .15s;overflow:hidden;background:rgba(224,177,60,.22)}' +
    '#ybar.on{opacity:1}#ybar i{position:absolute;top:0;bottom:0;width:36%;background:#e0b13c;border-radius:3px;animation:ybar 1.1s ease-in-out infinite}' +
    '@keyframes ybar{0%{left:-36%}100%{left:100%}}' +
    '#ypill{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;background:#16213d;color:#fff;font:600 13px/1 Pretendard,system-ui,sans-serif;padding:9px 14px 9px 12px;border-radius:999px;display:none;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
    '#ypill.on{display:flex}#ypill b,.ybusy::after{width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:yspin .7s linear infinite;display:inline-block;box-sizing:border-box}' +
    '#ypill b{border-color:#e0b13c;border-right-color:transparent}' +
    '.ybusy{pointer-events:none;opacity:.85;position:relative}.ybusy::after{content:"";margin-left:7px;vertical-align:-2px;width:12px;height:12px}' +
    '@keyframes yspin{to{transform:rotate(360deg)}}' +
    '@media(prefers-reduced-motion:reduce){#ybar i{animation-duration:2.4s}.ybusy::after,#ypill b{animation-duration:1.6s}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var bar, pill, n = 0, showT = 0, pillT = 0, label = '';
  function els() {
    if (bar || !document.body) return;
    bar = document.createElement('div'); bar.id = 'ybar'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', '처리 중'); bar.appendChild(document.createElement('i'));
    pill = document.createElement('div'); pill.id = 'ypill'; pill.setAttribute('role', 'status'); pill.appendChild(document.createElement('b')); pill.appendChild(document.createElement('span'));
    document.body.appendChild(bar); document.body.appendChild(pill);
  }
  function upd() {
    els(); if (!bar) return;
    clearTimeout(showT); clearTimeout(pillT);
    if (n > 0) {
      showT = setTimeout(function () { bar.classList.add('on'); }, 120);
      pillT = setTimeout(function () { pill.lastChild.textContent = label || '처리 중…'; pill.classList.add('on'); }, 1500);
    } else { bar.classList.remove('on'); pill.classList.remove('on'); label = ''; }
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
    n++; if (lbl) label = lbl; upd();
    var b = (lastBtn && Date.now() - lastAt < 600 && document.contains(lastBtn)) ? lastBtn : null;
    /* 메뉴·탭 단추에는 고리를 붙이지 않음: 아래 '처리 중…'과 겹쳐 이중으로 돌고 글자가 밀림 */
    if (b && b.closest('nav,[role=tablist],.tabs,.bottom')) b = null;
    if (b) { b._yb = (b._yb || 0) + 1; b.classList.add('ybusy'); b.setAttribute('aria-busy', 'true'); }
    var done = false;
    return function () {
      if (done) return; done = true; n = Math.max(0, n - 1); upd();
      if (b && --b._yb <= 0) { b._yb = 0; b.classList.remove('ybusy'); b.removeAttribute('aria-busy'); }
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
