/* (12.22) 자주 묻는 질문: 연수생 [안내·자료] → '자주 묻는 질문'(찾기·펼치기), 관리자 [FAQ] 탭(한 번에 저장) */
let FAQ=null,FAQ_DIRTY=false;
const faqNorm=s=>String(s||'').toLowerCase().replace(/\s+/g,'');
/* (12.29) 안내 목차 안에서 펼쳐 보는 방식 — 받은 칸(box) 안에 찾기·목록을 그림 */
async function faqFill(box){
  if(!FAQ)box.innerHTML='<p class="empty">불러오는 중…</p>';
  try{FAQ=await api('apiFaq',ADM_GEN||'')}catch(e){if(!FAQ){box.innerHTML=`<p class="empty c-no">${esc(e.message)}${RE_BTN}</p>`;return}}
  if(!box.isConnected)return;
  const cats=[...new Set(FAQ.map(x=>x.cat).filter(Boolean))];
  box.innerHTML=`<div class="faqs"><input class="in" id="fqQ" type="search" placeholder="찾을 말(예: 복무, 여비, 녹화)" autocomplete="off" aria-label="질문 찾기">
   ${cats.length>1?`<div class="fqc" id="fqC"><button class="on" data-c="">전체</button>${cats.map(c=>`<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
   <div id="fqL"></div></div>`;
  let cat='';
  const draw=()=>{const q=faqNorm($('#fqQ').value),L=FAQ.filter(x=>(!cat||x.cat===cat)&&(!q||faqNorm(x.q+' '+x.a+' '+x.cat).includes(q)));
    $('#fqL').innerHTML=L.length?L.map(x=>`<details class="fq"><summary><b>Q</b><span>${esc(x.q)}</span>${x.cat&&cats.length>1&&!cat?`<em>${esc(x.cat)}</em>`:''}</summary>${gmark(x.a)}</details>`).join(''):`<p class="empty">찾는 질문이 없어요. 게시판 [질문]에 남겨 주세요.</p>`;
    if(q&&L.length===1)$('#fqL details').open=true};
  draw();
  $('#fqQ').oninput=draw;
  if($('#fqC'))$('#fqC').onclick=e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;$('#fqC').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));draw()};
  $('#fqL').addEventListener('keydown',e=>{const s=e.target.closest('summary');if(!s)return;const all=[...$('#fqL').querySelectorAll('summary')],i=all.indexOf(s);
    if(e.key==='ArrowDown'&&all[i+1]){e.preventDefault();all[i+1].focus()}else if(e.key==='ArrowUp'){e.preventDefault();(all[i-1]||$('#fqQ')).focus()}else if(e.key==='Escape'&&s.parentNode.open){e.preventDefault();e.stopPropagation();s.parentNode.open=false}});
  $('#fqQ').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const f=$('#fqL summary');if(f){e.preventDefault();f.focus()}}});
}
/* 관리자 [FAQ] */
function faqParse(t){ // Q. 질문 / A. 답(여러 줄) — 'Q. [분류] 질문'이면 분류도
  const out=[];let cur=null,mode='';
  String(t||'').split(/\r?\n/).forEach(l=>{let m;
    if((m=l.match(/^\s*(?:Q\d*|질문)\s*[.:)]?\s*(.+)$/i))){if(cur)out.push(cur);let q=m[1].trim(),c='';const k=q.match(/^\[([^\]]{1,20})\]\s*(.+)$/);if(k){c=k[1];q=k[2]}cur={id:'',cat:c,q,a:'',show:true};mode='q';return}
    if(cur&&(m=l.match(/^\s*(?:A\d*|답|답변)\s*[.:)]?\s*(.*)$/i))){cur.a=m[1];mode='a';return}
    if(!cur)return;if(mode==='a')cur.a+=(cur.a?'\n':'')+l;else if(l.trim())cur.q+=' '+l.trim()});
  if(cur)out.push(cur);return out.map(x=>({...x,a:x.a.replace(/\s+$/,'')})).filter(x=>x.q)}
async function aFaq(){
  const B=$('#aBody');B.innerHTML='<p class="muted">불러오는 중…</p>';let L;
  const at=admAt();try{L=await api('apiFaqAdmin',ADM_GEN)}catch(e){if(at!==admAt())return;B.innerHTML=`<p class="c-no">${esc(e.message)}${RE_BTN}</p>`;return}
  if(at!==admAt())return;
  FAQ_DIRTY=false;UNS.faq=()=>B.contains($('#fqSave'))&&(FAQ_DIRTY||!$('#fqP').hidden&&!!$('#fqT').value.trim());const g=ADM_GEN,cp=A=>A.map(x=>({id:x.id,cat:x.cat||'',q:x.q,a:x.a,show:x.show})),KN={cat:'분류',q:'질문',a:'답',show:'보임'};let L0=cp(L); /* L0=마지막으로 서버에서 받은 목록 */
  const mark=()=>{FAQ_DIRTY=true;const m=$('#fqMsg');if(m)m.textContent='저장 안 됨'};
  const draw=()=>{const cats=[...new Set(L.map(x=>x.cat).filter(Boolean))],pt=($('#fqT')||{}).value||'',po=!!$('#fqP')&&!$('#fqP').hidden; /* 붙여 넣던 글은 목록을 다시 그려도 그대로 */
    B.innerHTML=`<div class="tools"><b>${esc(ADM_GEN)} 질문 ${L.length}개</b><button class="b2" id="fqAdd">+ 질문 추가</button><button class="b2" id="fqPst">여러 개 붙여 넣기</button><span style="flex:1"></span><span class="small muted" id="fqMsg">${FAQ_DIRTY?'저장 안 됨':''}</span><button class="b2 pri" id="fqSave">저장</button></div>
    <div class="card fqpaste" id="fqP" hidden><b>여러 개 붙여 넣기</b> <span class="small muted">Q. 로 시작하는 줄이 질문, A. 로 시작하는 줄부터 다음 Q. 전까지가 답이에요. 분류는 Q. [복무] 처럼 앞에.</span>
     <textarea class="in" id="fqT" placeholder="Q. [복무] 연수 중 연가는 어떻게 신청하나요?&#10;A. 연수생 사이트 [출결·복무]에서 미리 신청해 승인을 받습니다.&#10;&#10;Q. 다음 질문"></textarea>
     <div class="tools" style="margin:8px 0 0"><button class="b2 pri" id="fqTGo">목록 끝에 더하기</button><button class="b2" id="fqTX">닫기</button><span class="small muted" id="fqTMsg"></span></div></div>
    <datalist id="fqCats">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
    <div class="scroll"><table class="fqt"><thead><tr><th style="width:74px">순서</th><th style="width:110px">분류</th><th>질문</th><th>답 <span class="small muted" style="font-weight:400">(안내와 같은 표기: **굵게**, - 목록, [이름](https://…))</span></th><th style="width:44px">보임</th><th style="width:52px"></th></tr></thead><tbody>
    ${L.length?L.map((x,i)=>`<tr class="${x.show?'':'hid'}"><td style="white-space:nowrap"><button class="b2 mini" data-up="${i}" ${i?'':'disabled'} aria-label="위로">▲</button> <button class="b2 mini" data-dn="${i}" ${i<L.length-1?'':'disabled'} aria-label="아래로">▼</button></td>
     <td><input class="in" data-i="${i}" data-k="cat" list="fqCats" maxlength="20" value="${esc(x.cat||'')}"></td><td><textarea class="in q" data-i="${i}" data-k="q" maxlength="300">${esc(x.q)}</textarea></td><td><textarea class="in" data-i="${i}" data-k="a" maxlength="4000">${esc(x.a)}</textarea></td>
     <td style="text-align:center"><input type="checkbox" data-i="${i}" data-k="show" ${x.show?'checked':''} aria-label="연수생에게 보임"></td><td><button class="b2 mini dang" data-rm="${i}">빼기</button></td></tr>`).join(''):'<tr><td colspan="6" class="muted">아직 질문이 없어요. [+ 질문 추가]나 [여러 개 붙여 넣기]로 넣어 주세요.</td></tr>'}
    </tbody></table></div><p class="small muted">연수생 화면 [안내·자료] 맨 위 '자주 묻는 질문'에 이 순서대로 보여요. 보임을 끄면 숨겨져요.</p>`;
    B.querySelectorAll('[data-k]').forEach(el=>el.addEventListener(el.type==='checkbox'?'change':'input',()=>{const x=L[+el.dataset.i];x[el.dataset.k]=el.type==='checkbox'?el.checked:el.value;if(el.type==='checkbox')el.closest('tr').classList.toggle('hid',!el.checked);mark()}));
    B.querySelectorAll('[data-up],[data-dn]').forEach(b=>b.onclick=()=>{const i=+(b.dataset.up||b.dataset.dn),j=b.dataset.up?i-1:i+1;[L[i],L[j]]=[L[j],L[i]];FAQ_DIRTY=true;draw();const f=B.querySelector(`[data-${b.dataset.up?'up':'dn'}="${j}"]`);if(f&&!f.disabled)f.focus()});
    B.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.rm];if((x.q||x.a)&&!confirm(`「${x.q.slice(0,30)}」을 뺄까요? (저장해야 반영돼요)`))return;L.splice(+b.dataset.rm,1);FAQ_DIRTY=true;draw()});
    if(pt){$('#fqT').value=pt;$('#fqP').hidden=!po}
    $('#fqAdd').onclick=()=>{L.push({id:'',cat:'',q:'',a:'',show:true});FAQ_DIRTY=true;draw();const t=B.querySelectorAll('textarea.q');t[t.length-1].focus()};
    $('#fqPst').onclick=()=>{$('#fqP').hidden=false;$('#fqT').focus()};
    $('#fqTX').onclick=()=>{$('#fqP').hidden=true};
    $('#fqTGo').onclick=()=>{const add=faqParse($('#fqT').value);if(!add.length){$('#fqTMsg').textContent='Q. 로 시작하는 줄을 찾지 못했어요.';return}
      const noA=add.filter(x=>!x.a).length;L.push(...add);FAQ_DIRTY=true;$('#fqT').value='';$('#fqP').hidden=true;draw();toast(`${add.length}개를 더했어요${noA?` (답 없는 것 ${noA}개)`:''}. 저장을 눌러야 반영돼요.`,3500)};
    /* (12.30) 목록을 통째로 저장하므로, 그사이 다른 사람이 넣거나 고친 질문이 사라지지 않게 지금 목록을 다시 받아 합침(TW) */
    $('#fqSave').onclick=async e=>{const b=e.currentTarget;b.disabled=true;
      try{const r=await YBusy.track((async()=>{const n=cp(await api('apiFaqAdmin',g)),m=cp(L),r=TW.list(L0,m,n,['cat','q','a','show']);
          if(r.hit.length&&!TW.ask('다른 사람이','같은 질문을',r.hit.map(h=>`「${h.n.q.slice(0,30)}」의 ${KN[h.k]}${TW.cut(h.n[h.k])}`),'저장'))return null;
          L=await api('apiFaqSave',g,r.v);L0=cp(L);return{back:r.back,more:TW.h(n)!==TW.h(m)&&TW.h(cp(r.v))!==TW.h(m)}})());
        if(!r){b.disabled=false;return}
        FAQ_DIRTY=false;FAQ=null;draw();toast('저장했습니다'+(r.back?`. 빼려던 질문 ${r.back}개는 그사이 다른 사람이 고쳐서 남겼습니다`:r.more?'. 그사이 다른 사람이 고친 것도 함께 남겼습니다':''),r.back||r.more?6000:0)}catch(x){toast(x.message,4000);b.disabled=false}};
  };draw();
}
(()=>{const st=document.createElement('style');st.textContent=`
.faqs{max-width:820px}.faqs #fqQ{width:100%;margin:4px 0 10px}
.fqc{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.fqc button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:16px;padding:4px 12px;font:inherit;font-size:.86rem;cursor:pointer}.fqc button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#fff)}
.fq{border-bottom:1px solid var(--line)}.fq summary{display:flex;gap:10px;align-items:baseline;padding:13px 2px;cursor:pointer;list-style:none;font-weight:700;line-height:1.5}.fq summary::-webkit-details-marker{display:none}
.fq summary>b{color:var(--acc);flex:none}.fq summary>span{flex:1}.fq summary>em{flex:none;font-style:normal;font-size:.75rem;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 6px}
.fq summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}.fq[open] summary{color:var(--acc)}.fq .gb{padding:0 2px 14px 26px}
.fqt td{vertical-align:top}.fqt textarea.in{width:100%;min-height:64px;resize:vertical}.fqt textarea.q{min-height:64px}.fqt input.in{width:100%}.fqt tr.hid td{opacity:.5}
.fqpaste{margin:0 0 12px}.fqpaste textarea{width:100%;min-height:180px;margin-top:8px}
.toc a.faqtoc{grid-column:1/-1}`;document.head.appendChild(st)})();
