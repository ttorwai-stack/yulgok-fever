/* YTwo: 두 사람이 같은 자료를 고칠 때, 먼저 저장한 사람의 내용이 사라지지 않게 칸마다 합치기 (12.30)
   base = 내가 화면을 열 때 받은 값, mine = 내가 고친 값, now = 저장 직전에 서버에서 다시 받은 값
   - 나만 고친 칸은 내 값, 남만 고친 칸은 남의 값
   - 둘이 서로 다르게 고친 칸은 hit에 담음(값은 내 값) → 화면이 저장하기 전에 물어볼 것 */
window.YTwo = (() => {
  const s = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v), same = (a, b) => s(a) === s(b);
  /* 한 줄: { v: 보낼 값, hit: 둘이 다르게 고친 칸, got: 남이 고친 것을 받아들인 칸 }
     m0 = 입력 칸에 처음 떠 있던 값(받은 값과 모양이 다를 때: 줄바꿈이 빠지는 한 줄 칸, 저절로 채워진 담당자 등). 내가 고쳤는지는 이것과 견줌 */
  function row(base, mine, now, keys, m0) {
    const v = Object.assign({}, mine), hit = [], got = [], first = m0 || base;
    keys.forEach(k => {
      const his = !same(now[k], base[k]);
      if (same(mine[k], first[k])) { v[k] = now[k]; if (his) got.push(k); }
      else if (his && !same(now[k], mine[k])) hit.push(k);
    });
    return { v, hit, got };
  }
  /* 통째로 저장하는 목록. id(줄) = 줄을 알아보는 값(이메일 등), mine의 줄은 처음 받은 id를 _o에 갖고 있음(새 줄은 _o 없음)
     { v: 보낼 목록, hit: [{ id, keys, row }], gone: 내가 고쳤는데 남이 뺀 줄, back: 내가 뺐는데 남이 그사이 고쳐서 남긴 줄, got: 받아들인 것의 수 } */
  function list(base, mine, now, keys, id) {
    const B = new Map(base.map(x => [id(x), x])), M = new Map(mine.filter(x => x._o != null).map(x => [x._o, x])), out = [], hit = [], gone = [], back = []; let got = 0;
    const clean = x => { const o = Object.assign({}, x); delete o._o; return o; }, diff = (a, b) => keys.some(k => !same(a[k], b[k])), seen = new Set();
    now.forEach(n => {
      const i = id(n), b = B.get(i), m = M.get(i); seen.add(i);
      if (m && b) { const r = row(b, clean(m), n, keys); out.push(r.v); got += r.got.length ? 1 : 0; if (r.hit.length) hit.push({ id: i, keys: r.hit, row: n }); }
      else if (b) { if (diff(b, n)) { back.push(n); out.push(clean(n)); } }  /* 내가 뺀 줄: 그사이 남이 고쳤으면 남겨 둠 */
      else { got++; out.push(clean(n)); }                                     /* 남이 새로 넣은 줄 */
    });
    mine.forEach(m => {
      if (m._o != null) { if (seen.has(m._o)) return; const b = B.get(m._o); if (b && diff(b, m)) gone.push(m); else got++; return; }  /* 남이 뺀 줄 */
      const j = out.findIndex(x => id(x) === id(m)); if (j < 0) { out.push(clean(m)); return; }
      const n = out[j], ks = keys.filter(k => !same(n[k], m[k])), bi = back.findIndex(x => id(x) === id(m)); if (bi >= 0) back.splice(bi, 1);
      if (ks.length) hit.push({ id: id(m), keys: ks, row: n }); out[j] = clean(m);  /* 둘이 같은 것을 새로 넣음, 또는 뺐다가 다시 넣음 */
    });
    return { v: out, hit, gone, back, got };
  }
  return { same, row, list };
})();
