/* 율곡FEVER! 공통 머리 띠(12.18) — 안에서 쓰는 앱들이 도구함과 같은 윗줄로 보이게
   PC: (12.24부터) 안 보임 — 앱은 FEVER!에서 새 창으로 열림.
   폰(700px 이하): 얇은 한 줄에 ‹ 와 앱 이름만. 도구함 메뉴는 넣지 않음(‹ 를 누르면 도구함).
   쓰는 법: <script src="../common/brand.js" data-app="앱 이름"></script>
   앱이 직접 띄울 때는 data-app 없이 넣고 YBrand.show('앱 이름'), 숨길 때 YBrand.hide()
   다른 화면 안에 끼워 넣어진 경우(iframe)와 인쇄할 때는 안 보임 */
(function () {
  if (window.YBrand) return;
  var me = document.currentScript, base = me ? new URL('../', me.src).href : 'https://ttorwai-stack.github.io/yulgok-fever/';
  var F = '"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var css = '#ybrand{height:60px;background:#14213d;color:#fff;display:flex;align-items:center;gap:18px;padding:0 max(20px,env(safe-area-inset-right)) 0 max(20px,env(safe-area-inset-left));font:600 15px/1 ' + F + ';letter-spacing:-.2px;white-space:nowrap;overflow:hidden}' +
    '#ybrand a{color:#fff;text-decoration:none}' +
    '#ybrand .yb-l{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px;letter-spacing:-.02em}' +
    '#ybrand .yb-l img{width:34px;height:34px;border-radius:10px;display:block}#ybrand .yb-l b{color:#e6c784;font-weight:900}#ybrand .yb-l em{font-style:normal}' +
    '#ybrand nav{display:flex;gap:4px;margin-left:12px;align-self:stretch}' +
    '#ybrand nav a{display:flex;align-items:center;padding:0 14px;color:#aeb8cf;font-weight:600}#ybrand nav a:hover{color:#fff}' +
    '#ybrand .yb-n{margin-left:auto;color:#c8d0e2;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis}' +
    '#ybrand .yb-b,#ybrand .yb-m{display:none}' +
    '@media(max-width:700px){html.ybon{--ybh:50px}#ybrand{height:50px;gap:8px;padding:0 14px;position:sticky;top:0;z-index:45}#ybrand .yb-l,#ybrand nav,#ybrand .yb-n{display:none}' +
    '#ybrand .yb-b{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:700;min-width:0}#ybrand .yb-b i{font-style:normal;font-size:22px;color:#c8d0e2;line-height:1;margin-top:-2px}#ybrand .yb-b span{overflow:hidden;text-overflow:ellipsis}' +
    '#ybrand .yb-m{display:block;margin-left:auto}#ybrand .yb-m img{width:26px;height:26px;border-radius:7px;display:block}}' +
    '@media print{#ybrand{display:none}}' +
    /* (12.24 사용자) PC에서는 앱이 새 창으로 열리므로 위쪽 포털 메뉴 띠를 없애고 앱을 크게 보여 줌. 폰만 얇은 한 줄 유지 */
    '@media(min-width:701px){#ybrand{display:none!important}}';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function show(name) {
    if (window.top !== window.self || !document.body) return;
    var d = document.getElementById('ybrand');
    tint(true);
    if (d) { d.hidden = false; return; }
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    d = el('div'); d.id = 'ybrand';
    var a = el('a', 'yb-l'); a.href = base; a.title = '율곡FEVER! 도구함으로';
    var i = el('img'); i.src = base + 'icons/fever-192.png'; i.alt = '';
    var t = el('em'); t.appendChild(document.createTextNode('율곡')); t.appendChild(el('b', '', 'FEVER!')); a.appendChild(i); a.appendChild(t);
    var n = el('nav');
    [['도구함', 'home'], ['미래인재', 'mirae'], ['자료실', 'files'], ['게시판', 'board']].forEach(function (x) { var l = el('a', '', x[0]); l.href = base + '#' + x[1]; n.appendChild(l); });
    var b = el('a', 'yb-b'); b.href = base; b.title = '도구함으로'; b.appendChild(el('i', '', '‹')); b.appendChild(el('span', '', name || '율곡FEVER!'));
    var m = el('a', 'yb-m'); m.href = base; var mi = el('img'); mi.src = base + 'icons/fever-192.png'; mi.alt = '도구함'; m.appendChild(mi);
    d.appendChild(a); d.appendChild(n); d.appendChild(el('span', 'yb-n', name || '')); d.appendChild(b); d.appendChild(m);
    document.body.insertBefore(d, document.body.firstChild);
  }
  /* 폰 맨 위(시계 줄)가 남색 띠와 같은 색으로 이어지게: 띠를 화면 위에 붙여 두고 브라우저 위쪽 색도 맞춤.
     앱에서 화면 위에 붙는 줄은 top:var(--ybh,0px) 로 띠 아래에 붙일 것 */
  var tm0;
  function tint(on) {
    document.documentElement.classList.toggle('ybon', on);
    var m = document.querySelector('meta[name="theme-color"]:not([media])');
    if (on) { if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; m.setAttribute('data-yb', '1'); document.head.appendChild(m); } else if (tm0 === undefined && !m.hasAttribute('data-yb')) tm0 = m.content; m.content = '#14213d'; }
    else if (m) { if (m.hasAttribute('data-yb')) m.remove(); else if (tm0 !== undefined) m.content = tm0; }
  }
  function hide() { var d = document.getElementById('ybrand'); if (d) d.hidden = true; tint(false); }
  window.YBrand = { show: show, hide: hide };
  var nm = me && me.getAttribute('data-app');
  if (nm) { if (document.body) show(nm); else document.addEventListener('DOMContentLoaded', function () { show(nm); }); }
})();
