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
  /* 폰에서 옆으로 쓸어 이웃 탭으로: YNav.swipe('탭 단추 고르는 말') — 켜진 단추(.on) 옆 단추를 눌러 준다.
     창이 떠 있거나, 입력 중이거나, 가로로 넘기는 칸 안이거나, 화면 가장자리(뒤로 가기 쓸기)에서 시작하면 하지 않는다 */
  window.YNav.swipe = function (sel) {
    var x0, y0, t0, ok = false;
    function vis(b) { return b.offsetParent !== null || getComputedStyle(b).position === 'fixed' && getComputedStyle(b).display !== 'none'; }
    function free(el) {
      for (; el && el !== document.documentElement; el = el.parentElement) {
        if (el.matches && el.matches('.modal,.sheet,#sheet,#pop,#tdr,dialog,input,textarea,select,[contenteditable],[data-noswipe]')) return false;
        if (el.scrollWidth > el.clientWidth + 6 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return false;
      }
      return true;
    }
    addEventListener('touchstart', function (e) {
      ok = false; if (e.touches.length !== 1 || !matchMedia('(max-width:700px)').matches) return;
      var t = e.touches[0]; if (t.clientX < 28 || t.clientX > innerWidth - 28 || !free(e.target)) return;
      if (document.querySelector('.modal,dialog[open],#sheet:not([hidden]),#pop:not([hidden]),#tdr.on')) return;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); ok = true;
    }, { passive: true });
    addEventListener('touchend', function (e) {
      if (!ok) return; ok = false;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5 || Date.now() - t0 > 600) return;
      var L = [].filter.call(document.querySelectorAll(sel), vis), i = -1;
      L.forEach(function (b, k) { if (b.classList.contains('on') || b.getAttribute('aria-selected') === 'true') i = k; });
      var n = L[i + (dx < 0 ? 1 : -1)]; if (i < 0 || !n) return;
      n.click();
    }, { passive: true });
  };
  addEventListener('popstate', function () {
    if (lock > 0) { lock--; return; }
    closing = null;
    if (h) h(top());
  });
})();
