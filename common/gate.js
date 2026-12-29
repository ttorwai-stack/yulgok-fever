/* 율곡연수원 앱 공통: 구글 로그인 자리 (YGate, 2026.12.30)
   왜 있나: 카카오톡·네이버 앱처럼 '앱 안에서 연 화면'에서는 구글이 로그인을 막아 둔다(403 disallowed_useragent).
            로그인 단추는 보이는데 눌러도 안 되므로, 그 자리에 [다른 브라우저로 열기]를 놓는다(지금 주소 그대로 열림).
            인터넷이 느리거나 막혀 구글 로그인 단추가 안 올 때는, 빈자리로 두지 않고 까닭과 [다시 불러오기]를 보여 준다.
   쓰는 법: 로그인 화면을 그린 뒤, 구글 단추를 부르기 전에  if (window.YGate) await YGate(단추 자리);
            보통 브라우저는 그대로 지나간다. 앱 안 화면은 [여기서 그대로 로그인해 보기]를 누를 때까지 기다린다. */
(function () {
  if (window.YGate) return;
  var UA = navigator.userAgent || '', IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), KKO = /KAKAOTALK/i.test(UA);
  /* save.js(YSave)의 앱 안 화면 구분과 같게 둘 것 */
  var INAPP = KKO || /NAVER\(inapp|FBAN|FBAV|Instagram|Line\/|DaumApps|everytimeApp|BAND\/|; wv\)/i.test(UA);
  var css = '.ygt{font-size:16px;line-height:1.65;word-break:keep-all;text-align:inherit}.ygt p{margin:0 0 12px}.ygt .s{font-size:14px;opacity:.8;margin:10px 0 0}.ygt a{color:inherit;text-decoration:underline}' +
    '.ygt button{appearance:none;font:inherit;font-weight:700;min-height:48px;padding:0 20px;margin:0 8px 8px 0;border-radius:10px;border:1px solid #cfd5e1;background:#fff;color:#14213d;cursor:pointer}.ygt button.g{background:#14213d;border-color:#14213d;color:#fff}' +
    '.ygt.dk button{background:transparent;color:#eef1f7;border-color:#5b6785}.ygt.dk button.g{background:#eef1f7;border-color:#eef1f7;color:#14213d}';
  function dark() { try { for (var e = document.body; e; e = e.parentElement) { var m = /rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?/.exec(getComputedStyle(e).backgroundColor); if (m && m[4] !== '0') return +m[1] * .3 + +m[2] * .59 + +m[3] * .11 < 90; } } catch (e) { } return false; }
  function box(html) {
    if (!document.getElementById('ygt-css')) { var s = document.createElement('style'); s.id = 'ygt-css'; s.textContent = css; document.head.appendChild(s); }
    var d = document.createElement('div'); d.className = 'ygt' + (dark() ? ' dk' : ''); d.innerHTML = html; return d;
  }
  function out() {
    var u = location.href;
    location.href = KKO ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u) : 'intent://' + u.replace(/^https?:\/\//, '').replace(/#.*$/, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' + encodeURIComponent(u) + ';end';
  }
  function copy(t) {
    function old() { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-999px;top:0;font-size:16px'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok; }
    try { return navigator.clipboard.writeText(t).then(function () { return true; }, old); } catch (e) { return Promise.resolve(old()); }
  }
  function guide(el) {
    var btn = KKO || !IOS; /* 아이폰의 다른 앱 안 화면은 바깥 브라우저를 여는 길이 없어 주소를 복사해 옮김 */
    var d = box('<p><b>' + (KKO ? '카카오톡' : '이 앱') + ' 안에서는 구글 로그인이 되지 않아요.</b><br>' + (btn ? '아래 단추를 누르면 쓰시던 브라우저로 열려요.' : '주소를 복사해 Safari에 붙여 넣어 주세요.') + '</p>' +
      (btn ? '<button type="button" class="g" data-out>다른 브라우저로 열기</button>' : '') + '<button type="button"' + (btn ? '' : ' class="g"') + ' data-cp>주소 복사</button>' +
      (KKO ? '<p class="s">열리지 않으면 ' + (IOS ? '오른쪽 아래 ⋯ 를 누르고 [Safari로 열기]를' : '오른쪽 위 ⋮ 를 누르고 [다른 브라우저로 열기]를') + ' 골라 주세요.</p>' : '') + '<p class="s"><a href="#" data-go>여기서 그대로 로그인해 보기</a></p>');
    el.textContent = ''; el.appendChild(d);
    return new Promise(function (go) {
      var o = d.querySelector('[data-out]'), c = d.querySelector('[data-cp]'); if (o) o.onclick = out;
      c.onclick = function () { copy(location.href).then(function (ok) { c.textContent = ok ? '복사했어요' : '복사하지 못했어요'; setTimeout(function () { c.textContent = '주소 복사'; }, 2500); }); };
      d.querySelector('[data-go]').onclick = function (e) { e.preventDefault(); d.remove(); go(); };
    });
  }
  /** 구글 단추가 8초 넘게 안 오면 까닭을 보임. 늦게라도 오면 저절로 지움 */
  function late(el) {
    var n = 0, m = null, t = setInterval(function () {
      if (!document.contains(el) || (window.google && google.accounts && google.accounts.id)) { clearInterval(t); if (m) m.remove(); return; }
      if (++n !== 16) return;
      m = box('<p>구글 로그인 단추를 불러오지 못했어요.<br>인터넷 연결을 확인하고 다시 불러와 주세요.</p><button type="button" class="g">다시 불러오기</button>'); m.querySelector('button').onclick = function () { location.reload(); }; el.after(m);
    }, 500);
  }
  window.YGate = function (el) { if (!el) return Promise.resolve(); if (INAPP) return guide(el).then(function () { late(el); }); late(el); return Promise.resolve(); };
  window.YGate.inapp = INAPP;
})();
