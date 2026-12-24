/* 율곡FEVER! 받은 알림함(12.24): 폰 알림이 오면 서비스워커가 이 기기에 기록해 두고,
 * FEVER! 🔔에서 '어느 앱에서 온 알림인지' 목록으로 보여 줌. 홈 화면 아이콘 숫자 = 안 읽은 알림 수.
 * 서비스워커(importScripts)와 페이지(script) 둘 다에서 씀. 같은 github.io 출처라 다른 앱의 서비스워커도 같은 함에 넣을 수 있음. */
(function (G) {
  var DB = 'yf-inbox', ST = 'n', KEEP = 60;
  var NAMES = { '860bc44b7b': '강사 초빙 포털', 'fa11ad05fa': '워크스페이스', 'hub': '율곡FEVER!', 'm15': '미래인재 연수생 화면' };
  function open() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { var s = r.result.createObjectStore(ST, { keyPath: 'id' }); s.createIndex('at', 'at'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction(ST, mode), s = t.objectStore(ST), out = fn(s);
        t.oncomplete = function () { db.close(); ok(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { db.close(); no(t.error); };
      });
    });
  }
  function all() { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.at - x.at; }); }); }
  var YInbox = {
    appName: function (id, fallback) { return NAMES[id] || fallback || '율곡FEVER!'; },
    /* items: [{id, app, appName?, title, body, url}] */
    add: function (items) {
      var now = Date.now();
      return tx('readwrite', function (s) {
        (items || []).forEach(function (n, i) {
          s.put({ id: String(n.id || ('L' + now + '-' + i)), app: n.app || '', appName: n.appName || YInbox.appName(n.app), title: n.title || '', body: n.body || '', url: n.url || '', at: n.at || now, read: false });
        });
      }).then(all).then(function (a) {
        var old = a.slice(KEEP);
        return old.length ? tx('readwrite', function (s) { old.forEach(function (n) { s.delete(n.id); }); }) : null;
      }).then(YInbox.badge);
    },
    list: all,
    unread: function () { return all().then(function (a) { return a.filter(function (n) { return !n.read; }).length; }); },
    readAll: function () { return all().then(function (a) { return tx('readwrite', function (s) { a.forEach(function (n) { if (!n.read) { n.read = true; s.put(n); } }); }); }).then(YInbox.badge); },
    read: function (id) { return tx('readwrite', function (s) { var g = s.get(String(id)); g.onsuccess = function () { var n = g.result; if (n && !n.read) { n.read = true; s.put(n); } }; }).then(YInbox.badge); },
    clear: function () { return tx('readwrite', function (s) { s.clear(); }).then(YInbox.badge); },
    /* 홈 화면 아이콘 숫자를 이 함의 안 읽은 수로 맞춤(다른 화면이 남긴 숫자도 이걸로 덮음) */
    badge: function () {
      return YInbox.unread().then(function (c) {
        var nv = G.navigator;
        try { if (nv && nv.setAppBadge) { c ? nv.setAppBadge(c) : nv.clearAppBadge(); } } catch (e) {}
        return c;
      });
    }
  };
  G.YInbox = YInbox;
})(self);
