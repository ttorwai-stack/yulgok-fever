/* 율곡연수원 앱 공통: 일정 관리 로그인 자동 이어 받기 (YMirae, 2027.1.2)
   왜 있나: 일정 관리 접속은 5시간 반이면 끝나서, 강사 업무 포털이 들어갈 때마다 "일정 관리에 로그인하라"고 했다.
            이 기기에 율곡FEVER! 로그인(30일, yf_sess)이 살아 있으면 FEVER!에서 일정 앱을 누른 것과 똑같이
            1회용 통행증을 받아 일정 접속(mirae_sess)을 만든다. FEVER! 로그인이 없으면 아무것도 하지 않는다.
   쓰는 법: const s = await YMirae();  // 일정 접속 열쇠, 없으면 ''.  서버가 만료라고 하면 YMirae(true)로 새로 받는다. */
(function () {
  if (window.YMirae) return;
  var HUB = 'https://script.google.com/macros/s/AKfycbzQDRGtWNYkox_yIWs0bvAOpP6QzVYiySbfEe7phqas-_1In6WU3Y_x7sqgOo7KWkQj/exec';
  var MIRAE = 'https://script.google.com/macros/s/AKfycbwXqRMaXli8l0NCgIjOeR6aSbnSwdOueuuqVUXiFhrY_n1Jc2Xd-XVBbgR7xAtb6lkL/exec';
  var flight = null;
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function now() { var o = get('mirae_sess'); return o && o.exp > Date.now() ? o.s : ''; }
  function post(url, body) { return fetch(url, { method: 'POST', body: JSON.stringify(body), ybg: true }).then(function (r) { return r.json(); }); }
  function appId(apps) { var a = (apps || []).filter(function (x) { return /\/yulgok-fever\/mirae\/(index\.html)?($|[?#])/.test(String(x.url || '')); })[0]; return a ? a.id : ''; }
  async function renew() {
    var h = get('yf_sess'); if (!h || !h.sess || !(h.exp > Date.now() + 60000)) return '';
    var last = get('yf_last'), id = appId(last && last.data && last.data.apps);
    if (!id) { var all = await post(HUB, { tok: h.sess, fn: 'apiGetAll', args: [] }); id = all.ok ? appId(all.data && all.data.apps) : ''; }
    if (!id) return '';
    var p = await post(HUB, { tok: h.sess, fn: 'apiPass', args: [id] }); if (!p.ok || !p.data) return '';
    var o = await post(MIRAE, { yp: p.data }); if (!o.ok || !o.sess || !o.me || o.me.status !== '승인') return '';
    try { localStorage.setItem('mirae_sess', JSON.stringify({ s: o.sess, exp: Date.now() + 5.5 * 3600e3 })); localStorage.setItem('mirae_sess_em', String(o.me.email || '')); } catch (e) { return ''; }
    return o.sess;
  }
  window.YMirae = function (force) {
    if (!force && now()) return Promise.resolve(now());
    return flight || (flight = renew().catch(function () { return ''; }).then(function (s) { flight = null; return s; }));
  };
})();
