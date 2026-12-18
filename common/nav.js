/* 뒤로 가기(아이폰 가장자리 쓸기·안드로이드 뒤로 단추·브라우저 뒤로)가 앱 안에서 한 단계씩 돌아가게 하는 공통 도구(12.19)
   쓰는 법: 화면·탭·창을 열 때 YNav.go('이름'), 앱이 스스로 닫았을 때 YNav.done('이름'),
           YNav.on(function(key){ ... })  ← 뒤로·앞으로 갔을 때 지금 있어야 할 자리(key, 맨 처음이면 '')를 받아 화면을 맞춘다 */
(function () {
  if (window.YNav) return;
  var h = null, lock = 0, closing = null;
  function top() { try { return (history.state && history.state.yn) || ''; } catch (e) { return ''; } }
  window.YNav = {
    on: function (fn) { h = fn; },
    top: top,
    go: function (key) {
      if (closing === key) { closing = null; return; }
      if (top() === key) return;
      try { history.pushState({ yn: key }, ''); } catch (e) { /* 막힌 환경이면 그냥 둔다 */ }
    },
    done: function (key) {
      if (top() !== key || closing) return;
      closing = key;
      setTimeout(function () { if (closing !== key) return; closing = null; if (top() !== key) return; lock++; try { history.back(); } catch (e) { lock--; } }, 0);
    }
  };
  addEventListener('popstate', function () {
    if (lock > 0) { lock--; return; }
    closing = null;
    if (h) h(top());
  });
})();
