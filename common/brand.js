/* 율곡FEVER! 공통 머리 띠(12.18) — 안에서 쓰는 앱들이 같은 톤으로 보이게
   남색 띠에 불밤톨 아이콘 + "율곡FEVER!" + 앱 이름. 누르면 도구함으로 돌아감.
   쓰는 법: <script src="../common/brand.js" data-app="앱 이름"></script>
   앱이 직접 띄울 때는 data-app 없이 넣고 YBrand.show('앱 이름') (강사 초빙 포털의 담당자 화면처럼)
   다른 화면 안에 끼워 넣어진 경우(iframe)와 인쇄할 때는 안 보임 */
(function () {
  if (window.YBrand) return;
  var me = document.currentScript, base = me ? new URL('../', me.src).href : '../';
  var css = '#ybrand{height:46px;background:#14213d;color:#fff;display:flex;align-items:center;gap:14px;padding:0 max(16px,env(safe-area-inset-right)) 0 max(16px,env(safe-area-inset-left));font:600 15px/1 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;letter-spacing:-.2px;white-space:nowrap;overflow:hidden}' +
    '#ybrand a{display:flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-weight:800;font-size:17px}' +
    '#ybrand a img{width:28px;height:28px;border-radius:8px;display:block}#ybrand a em{font-style:normal}#ybrand a b{color:#e6c784;font-weight:900}' +
    '#ybrand span{padding-left:14px;border-left:1px solid rgba(255,255,255,.25);overflow:hidden;text-overflow:ellipsis}' +
    '@media print{#ybrand{display:none}}';
  function show(name) {
    if (window.top !== window.self || document.getElementById('ybrand') || !document.body) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'ybrand';
    var a = document.createElement('a'); a.href = base; a.title = '율곡FEVER! 도구함으로';
    var i = document.createElement('img'); i.src = base + 'icons/fever-192.png'; i.alt = '';
    var t = document.createElement('em'); t.appendChild(document.createTextNode('율곡')); var b = document.createElement('b'); b.textContent = 'FEVER!'; t.appendChild(b); a.appendChild(i); a.appendChild(t);
    var s = document.createElement('span'); s.textContent = name || '';
    d.appendChild(a); if (name) d.appendChild(s);
    document.body.insertBefore(d, document.body.firstChild);
  }
  window.YBrand = { show: show };
  var n = me && me.getAttribute('data-app');
  if (n) { if (document.body) show(n); else document.addEventListener('DOMContentLoaded', function () { show(n); }); }
})();
