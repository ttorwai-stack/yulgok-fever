/* 강사 화면 새 판(lec/): 파일을 끌어다 놓아 올리기.
   놓은 자리의 '올리기' 단추에 파일을 넣어 주기만 합니다. 올리는 일·검사는 지금 화면 그대로입니다. */
(function () {
  var SEL = 'input[type=file][data-chg]', marked = null;
  var hasFile = function (e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
  // 놓은 곳에서 가까운 칸부터, 올리기 칸이 하나로 정해지는 범위를 찾는다(날짜가 여럿이면 그 날짜 줄)
  function find(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.matches('label') && el.querySelector(SEL)) return { box: el, inp: el.querySelector(SEL) };
      if (el.matches('.mr,section,.cf-c')) {
        var list = [].filter.call(el.querySelectorAll(SEL), function (i) { return !i.dataset.rep && !i.disabled; });
        if (list.length === 1) return { box: el, inp: list[0] };
        if (list.length > 1) return null;
      }
    }
    return null;
  }
  function mark(box) { if (marked === box) return; if (marked) marked.classList.remove('dz'); marked = box; if (box) box.classList.add('dz'); }
  addEventListener('dragover', function (e) { if (!hasFile(e) || e.defaultPrevented) return; e.preventDefault(); var t = find(e.target); e.dataTransfer.dropEffect = t ? 'copy' : 'none'; mark(t && t.box); });
  addEventListener('dragleave', function (e) { if (!e.relatedTarget) mark(null); });
  addEventListener('drop', function (e) {
    if (!hasFile(e) || e.defaultPrevented) return;
    e.preventDefault(); mark(null);   // 빈 곳에 놓아도 파일이 열려 화면을 벗어나지 않게
    var t = find(e.target), files = e.dataTransfer.files;
    if (!t || !files.length) return;
    var dt = new DataTransfer();
    [].slice.call(files, 0, t.inp.multiple ? files.length : 1).forEach(function (f) { dt.items.add(f); });
    t.inp.files = dt.files;
    t.inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
})();
