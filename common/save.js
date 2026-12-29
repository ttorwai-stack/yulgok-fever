/* 율곡연수원 앱 공통: 파일 내려받기 (YSave, 2026.12.30)
   왜 있나: 아이폰·아이패드의 홈 화면 앱(또는 카카오톡 같은 앱 안 화면)에서는 보통 방식의 내려받기가 저장되지 않고,
            파일만 화면 가득 열려 되돌아올 단추가 없다(앱을 껐다 켜야 함). 그래서 아이폰·아이패드는 '파일에 저장' 창을 띄운다.
            그 창은 손으로 누른 직후에만 열리므로, 파일을 받아 오느라 늦어졌으면 [저장하기]를 한 번 더 누르게 한다.
            PC·안드로이드는 예전 그대로 바로 내려받는다.
   쓰는 법: YSave.file(blob, '이름.hwpx')              … Blob
            YSave.b64(글자, '이름.hwpx', 'application/…')  … 서버가 준 base64
            YSave.xlsx(책, '이름.xlsx')                 … XLSX.writeFile 대신
            YSave.pdf(A4 요소(들), '이름.pdf')           … 화면에 그린 쪽을 PDF 파일로(아이폰은 인쇄 창이 안 열릴 때가 있음)
            YSave.ios / YSave.inapp                     … 아이폰·아이패드인지 / 저장이 막힌 앱 안 화면인지
   돌려주는 값: 'down' 내려받음 · 'share' 저장 창에서 마침 · 'cancel' 그만둠 · 'inapp' 다른 브라우저로 열기 안내 */
(function () {
  if (window.YSave) return;
  var UA = navigator.userAgent || '', IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
  /* 앱 안 화면(인앱 브라우저). 안드로이드의 이런 화면은 내려받기를 아예 못 함 */
  var KKO = /KAKAOTALK/i.test(UA), INAPP = KKO || /NAVER\(inapp|FBAN|FBAV|Instagram|Line\/|DaumApps|everytimeApp|BAND\/|; wv\)/i.test(UA);
  var ALONE = navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  function can(f) { try { return !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } }
  function mk(blob, name) { try { return new File([blob], name, { type: blob.type || 'application/octet-stream' }); } catch (e) { return null; } }
  function clean(n) { return String(n || '파일').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() || '파일'; }

  function down(blob, name) {
    var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    /* 사파리는 '다운로드하시겠습니까' 창에서 늦게 누르면 이미 지운 주소라 실패함 → 넉넉히 두었다가 지움 */
    setTimeout(function () { a.remove(); }, 1000); setTimeout(function () { URL.revokeObjectURL(u); }, 5 * 60e3); return 'down';
  }

  /* 작은 창 하나. 바깥을 누르거나 Esc·뒤로 가기면 닫힘 */
  var css = '.ysv{position:fixed;inset:0;margin:auto;height:fit-content;width:min(380px,calc(100vw - 32px));border:0;border-radius:14px;padding:0;background:#fff;color:#14213d;box-shadow:0 18px 50px rgba(15,21,36,.34);font:15.5px/1.6 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;text-align:left}' +
    '.ysv::backdrop{background:rgba(15,21,36,.45)}.ysv>div{padding:20px 20px 16px}.ysv h3{margin:0 0 8px;font:700 17.5px/1.4 inherit;font-family:inherit;color:inherit}.ysv p{margin:0;color:#4a5468;word-break:keep-all;overflow-wrap:anywhere}.ysv .n{margin:0 0 10px;padding:8px 11px;border-radius:8px;background:#f2f4f8;color:#14213d;font-size:14.5px}' +
    '.ysv .b{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}.ysv button{appearance:none;font:600 15.5px/1.2 inherit;font-family:inherit;font-weight:600;min-height:46px;padding:0 18px;border-radius:10px;border:1px solid #cfd5e1;background:#fff;color:#14213d;cursor:pointer;flex:1 1 auto}.ysv button.g{background:#14213d;border-color:#14213d;color:#fff}' +
    '.ysv.dk{background:#1b2436;color:#eef1f7}.ysv.dk p{color:#b9c2d4}.ysv.dk .n{background:#121a29;color:#eef1f7}.ysv.dk button{background:#1b2436;color:#eef1f7;border-color:#46526b}.ysv.dk button.g{background:#eef1f7;color:#14213d;border-color:#eef1f7}';
  var st = null, cur = null;
  /* 앱마다 어두운 모드 방식이 달라, 지금 화면의 실제 바탕색으로 정함 */
  function dark() { try { for (var e = document.body; e; e = e.parentElement) { var m = /rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?/.exec(getComputedStyle(e).backgroundColor); if (m && m[4] !== '0') return +m[1] * .3 + +m[2] * .59 + +m[3] * .11 < 90; } } catch (e) { } return false; }
  function shut(v) { var c = cur; if (!c) return; cur = null; try { c.d.close(); } catch (e) { } c.d.remove(); c.res(v); }
  function ask(html, on) {
    if (cur) shut('cancel'); if (!st) { st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
    return new Promise(function (res) {
      var d = document.createElement('dialog'); d.className = 'ysv' + (dark() ? ' dk' : ''); d.setAttribute('data-yfree', ''); d.innerHTML = '<div>' + html + '</div>'; document.body.appendChild(d); cur = { d: d, res: res };
      /* 열려 있는 동안의 누르기·키는 이 창 것: 뒤에 있는 앱의 '바깥 누르면 닫기'·단축키가 같이 듣지 않게 */
      ['click', 'pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function (t) { d.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'click' && (e.target === d || e.target.closest('[data-x]'))) shut('cancel'); if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); shut('cancel'); } }); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); shut('cancel'); });
      try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } on(d);
    });
  }
  addEventListener('popstate', function () { shut('cancel'); });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /** 저장 창이 바로 안 열렸을 때 한 번 더 누르게 하는 창. 두 번째도 막히면 다른 길로 넘어감(같은 말만 되풀이하지 않게) */
  function shareAsk(f) {
    var bad = 0;
    return ask('<h3>파일이 준비됐어요</h3><p class="n">' + esc(f.name) + '</p><p data-m>[저장하기]를 누르고, 열리는 창에서 [파일에 저장]을 골라 주세요.</p><div class="b"><button type="button" data-x>닫기</button><button type="button" class="g" data-go>저장하기</button></div>', function (d) {
      var go = d.querySelector('[data-go]'), m = d.querySelector('[data-m]');
      go.onclick = function () {
        navigator.share({ files: [f] }).then(function () { shut('share'); }, function (e) {
          if (e && e.name === 'AbortError') return;
          if (++bad < 2) m.textContent = '저장 창을 열지 못했어요. [저장하기]를 한 번 더 눌러 주세요.';
          else if (INAPP || !ALONE) shut('other'); /* 앱 안 화면은 다른 브라우저로, 사파리 같은 보통 브라우저는 예전 방식으로 */
          else m.textContent = '저장 창이 열리지 않아요. 이 창을 닫고 앱을 껐다 켠 뒤 다시 해 주세요.'; /* 홈 화면 앱에서 예전 방식으로 받으면 화면이 갇힘 */
        });
      };
      try { go.focus(); } catch (e) { }
    }).then(function (v) { return v !== 'other' ? v : INAPP ? inappAsk() : down(f, f.name); });
  }
  function inappAsk() {
    var url = location.href;
    return ask('<h3>여기서는 파일을 받을 수 없어요</h3><p>' + (KKO ? '카카오톡' : '앱') + ' 안에서 연 화면은 파일 저장이 막혀 있어요. 다른 브라우저로 열어 다시 받아 주세요.</p><div class="b"><button type="button" data-cp>주소 복사</button><button type="button" class="g" data-out>다른 브라우저로 열기</button></div>', function (d) {
      var cp = d.querySelector('[data-cp]');
      d.querySelector('[data-out]').onclick = function () { location.href = KKO ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url) : 'intent://' + url.replace(/^https?:\/\//, '').replace(/#.*$/, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' + encodeURIComponent(url) + ';end'; };
      cp.onclick = function () { copy(url).then(function (ok) { cp.textContent = ok ? '복사했어요' : '복사하지 못했어요'; }); };
    }).then(function () { return 'inapp'; });
  }
  function copy(t) {
    function old() { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-999px;top:0;font-size:16px'; (cur ? cur.d : document.body).appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok; }
    try { return navigator.clipboard.writeText(t).then(function () { return true; }, old); } catch (e) { return Promise.resolve(old()); }
  }

  function file(blob, name) {
    name = clean(name);
    if (IOS) {
      var f = mk(blob, name);
      if (f && can(f)) return navigator.share({ files: [f] }).then(function () { return 'share'; }, function (e) { return e && e.name === 'AbortError' ? 'cancel' : shareAsk(f); });
      if (INAPP) return inappAsk();
    } else if (AND && INAPP) return inappAsk();
    return Promise.resolve(down(blob, name));
  }
  function bytes(b64) { var b = atob(b64), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

  /* ---------- 화면에 그린 A4 쪽 → PDF 파일 ----------
     브라우저가 이미 정한 자리(글자 칸·선·바탕·사진)를 그대로 캔버스에 옮겨 그려, 쪽마다 그림 한 장짜리 PDF로 묶는다 */
  function pdf(els, name, opt) {
    els = [].slice.call(els.length === undefined || els.nodeType ? [els] : els); opt = opt || {};
    var box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:' + (opt.width || '210mm') + ';height:0;overflow:hidden;visibility:visible;opacity:0;pointer-events:none;z-index:-1'; box.setAttribute('aria-hidden', 'true');
    var work = (async function () {
      els.forEach(function (e) { var c = e.cloneNode(true); c.style.transform = 'none'; c.style.margin = '0'; c.style.boxShadow = 'none'; box.appendChild(c); }); document.body.appendChild(box);
      await Promise.all([].map.call(box.querySelectorAll('img'), function (im) { return im.complete && im.naturalWidth ? 0 : im.decode ? im.decode().catch(function () { }) : new Promise(function (r) { im.onload = im.onerror = r; }); }));
      try { box.offsetHeight; await Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 4000); })]); } catch (e) { }
      var P = []; for (var i = 0; i < box.children.length; i++) P.push(await page(box.children[i], opt.scale || (els.length > 40 ? 1.7 : 2.4))); return book(P);
    })();
    if (window.YBusy) window.YBusy.track(work, 'PDF 만드는 중…');
    return work.then(function (b) { box.remove(); return file(b, /\.pdf$/i.test(name) ? name : name + '.pdf'); }, function (e) { box.remove(); throw e; });
  }
  function page(root, S) {
    var R = root.getBoundingClientRect(), W = R.width, H = R.height, c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S);
    var g = c.getContext('2d', { alpha: false }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(S, S); g.translate(-R.left, -R.top); g.textBaseline = 'alphabetic';
    var clear = function (x) { return !x || x === 'transparent' || /,\s*0\)$/.test(x) || /\/\s*0\)$/.test(x); };
    (function walk(el) {
      var s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return; var r = el.getBoundingClientRect();
      if (r.width && r.height) {
        if (!clear(s.backgroundColor)) { g.fillStyle = s.backgroundColor; g.fillRect(r.left, r.top, r.width, r.height); }
        [['Top', r.left, r.top, r.width, 0], ['Bottom', r.left, r.bottom, r.width, 0], ['Left', r.left, r.top, 0, r.height], ['Right', r.right, r.top, 0, r.height]].forEach(function (b) {
          var w = parseFloat(s['border' + b[0] + 'Width']), k = s['border' + b[0] + 'Style'], col = s['border' + b[0] + 'Color']; if (!w || k === 'none' || k === 'hidden' || clear(col)) return; g.fillStyle = col;
          var x = b[1] - (b[0] === 'Right' ? w : 0), y = b[2] - (b[0] === 'Bottom' ? w : 0), bw = b[3] || w, bh = b[4] || w;
          if (k === 'dashed' || k === 'dotted') { var st = k === 'dotted' ? w * 2 : w * 4, L = b[3] || b[4]; for (var q = 0; q < L; q += st) b[3] ? g.fillRect(x + q, y, Math.min(st / 2, L - q), bh) : g.fillRect(x, y + q, bw, Math.min(st / 2, L - q)); } else g.fillRect(x, y, bw, bh);
        });
        if (el.tagName === 'IMG' && el.naturalWidth) { try { g.drawImage(el, r.left + parseFloat(s.paddingLeft || 0), r.top + parseFloat(s.paddingTop || 0), el.clientWidth || r.width, el.clientHeight || r.height); } catch (e) { } }
        if (el.tagName === 'CANVAS') { try { g.drawImage(el, r.left, r.top, r.width, r.height); } catch (e) { } }
      }
      for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && n.nodeValue.trim()) text(n, s); }
    })(root);
    function text(n, s) {
      var t = n.nodeValue, rg = document.createRange(), re = /\S+/g, m; g.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; g.fillStyle = s.color; try { g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; } catch (e) { }
      var fm = g.measureText('가Ag'), A = fm.fontBoundingBoxAscent || parseFloat(s.fontSize) * .95, D = fm.fontBoundingBoxDescent || parseFloat(s.fontSize) * .25;
      var put = function (x, a, b) { if (!x) return; var q = [].filter.call(rg.getClientRects(), function (z) { return z.width > 0; }); if (!q.length) return; var z = q[0], y = z.top + (z.height - A - D) / 2 + A, w = t.slice(a, b); if (b - a > 1 && Math.abs(g.measureText(w).width - z.width) > 1.5) { for (var i = a; i < b; i++) { var r1 = document.createRange(); r1.setStart(n, i); r1.setEnd(n, i + 1); var c1 = r1.getClientRects()[0]; if (c1) g.fillText(t[i], c1.left, y); } } else g.fillText(w, z.left, y); if (/underline/.test(s.textDecorationLine || s.textDecoration)) g.fillRect(z.left, y + 1.5, z.width, 1); if (/line-through/.test(s.textDecorationLine || s.textDecoration)) g.fillRect(z.left, z.top + z.height / 2, z.width, 1); };
      while ((m = re.exec(t))) {
        var a = m.index, b = a + m[0].length; rg.setStart(n, a); rg.setEnd(n, b); var L = [].filter.call(rg.getClientRects(), function (z) { return z.width > 0; });
        if (L.length <= 1) { put(L.length, a, b); continue; }
        /* 한 낱말이 두 줄로 갈라지면 줄마다 끊어 그림 */
        var i0 = a, top = null; for (var i = a; i < b; i++) { rg.setStart(n, i); rg.setEnd(n, i + 1); var z = rg.getClientRects()[0]; if (!z) continue; if (top === null) top = z.top; else if (Math.abs(z.top - top) > z.height / 2) { rg.setStart(n, i0); rg.setEnd(n, i); put(1, i0, i); i0 = i; top = z.top; } } rg.setStart(n, i0); rg.setEnd(n, b); put(1, i0, b);
      }
    }
    return new Promise(function (ok, no) { c.toBlob(function (b) { if (!b) return no(new Error('PDF를 만들지 못했어요.')); b.arrayBuffer().then(function (x) { var o = { j: new Uint8Array(x), w: c.width, h: c.height, pw: W * .75, ph: H * .75 }; c.width = c.height = 0; ok(o); }, no); }, 'image/jpeg', .9); });
  }
  function book(P) {
    var out = [], len = 0, off = [], enc = new TextEncoder(); function put(x) { var u = typeof x === 'string' ? enc.encode(x) : x; out.push(u); len += u.length; } function obj(i, x) { off[i] = len; put(i + ' 0 obj\n' + x + '\nendobj\n'); }
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + P.length + '/Kids[' + P.map(function (p, i) { return 3 + i * 3 + ' 0 R'; }).join(' ') + ']>>');
    P.forEach(function (p, i) { var a = 3 + i * 3, w = p.pw.toFixed(2), h = p.ph.toFixed(2), s = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /I Do Q';
      obj(a, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + w + ' ' + h + ']/Resources<</XObject<</I ' + (a + 1) + ' 0 R>>>>/Contents ' + (a + 2) + ' 0 R>>');
      off[a + 1] = len; put(a + 1 + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.j.length + '>>stream\n'); put(p.j); put('\nendstream\nendobj\n');
      obj(a + 2, '<</Length ' + s.length + '>>stream\n' + s + '\nendstream'); });
    var x = len, N = 3 + P.length * 3; put('xref\n0 ' + N + '\n0000000000 65535 f \n'); for (var i = 1; i < N; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n'); put('trailer\n<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
    return new Blob(out, { type: 'application/pdf' });
  }

  /* 그냥 걸어 둔 내려받기 링크(<a href="파일" download>)도 아이폰·앱 안 화면에서는 같은 길로. 안 그러면 파일만 화면 가득 열려 앱으로 되돌아올 수 없음 */
  if (IOS || INAPP) addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]'); if (!a || e.defaultPrevented || !/^https?:/.test(a.href)) return; e.preventDefault();
    fetch(a.href).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return file(b, a.getAttribute('download') || decodeURIComponent(a.pathname.split('/').pop())); },
      function () { return ask('<h3>파일을 받지 못했어요</h3><p>인터넷 연결을 확인하고 다시 눌러 주세요.</p><div class="b"><button type="button" class="g" data-x>닫기</button></div>', function () { }); });
  });

  window.YSave = {
    ios: IOS, inapp: INAPP, file: file, pdf: pdf,
    b64: function (b, name, mime) { return file(new Blob([bytes(b)], { type: mime || 'application/octet-stream' }), name); },
    xlsx: function (wb, name, o) { return file(new Blob([window.XLSX.write(wb, Object.assign({}, o, { bookType: 'xlsx', type: 'array' }))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); }
  };
})();
