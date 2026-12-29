/* 미래인재 운영 [공지] 게시판과 담당자 글쓰기 화면(12.29)
   사용자 "게시글 스타일로 · 옆에 새 공지 칸은 뭐냐" → 목록 옆 좁은 입력칸을 없애고 목록(한 줄씩) → 글 보기 → 글쓰기(화면 전체).
   쓰던 글은 [임시 저장]으로 서버(시트 탭 '임시글')에 남겨 다른 PC에서도 이어 씀. 연수생에게는 [게시하기]를 눌러야 보임.
   $·esc·api·toast·sheet·noticeCard·symBar 등은 index.html 것을 같이 씀 */
(function(){
'use strict';
const at=s=>String(s||'').replace(/^(\d{4})-0?(\d+)-0?(\d+)/,'$1. $2. $3.'),day=s=>at(s).split(' ').slice(0,3).join(' ');

/* ---------- 글쓰기 화면 틀 ----------
   위 '‹ 목록', 아래 고정 줄(임시 저장·게시하기). 저장 안 한 글은 나갈 때 묻고, 창이 갑자기 닫혀도 이 PC에 남은 글을 다음에 되살림
   o = {kind, ref(고치는 글 ID), draft(임시본), head, back, fields, opt, go(단추 이름), fill(값), val():값, pv(값):미리보기, check(값):못 올리는 까닭, send(값,임시본ID), done()} */
let ISOPEN=()=>false;
function wrOpen(o,v0){
  let did=o.draft?o.draft.id:'',saved='',tm=0;const bk=()=>'wr_'+o.kind+'_'+(o.ref||did||'new');
  const s=sheet(`<div class="wr-top"><button type="button" class="b2" data-esc>‹ ${o.back||'목록'}</button><h1>${o.head}</h1><span class="wr-sp"></span><button type="button" class="b2" id="wrPv" aria-pressed="false">미리보기</button></div>
    <div class="wr-f" id="wrF">${o.fields}</div><div class="wr-f wr-p" id="wrP" hidden></div>
    <div class="wr-bar"><button type="button" class="b2 dang" id="wrDel">임시 저장 지우기</button><span class="small muted" id="wrMsg" role="status"></span><span class="wr-sp"></span>${o.opt||''}<button type="button" class="btn ghost" id="wrTmp">임시 저장</button><button type="button" class="btn" id="wrGo">${o.go||'게시하기'}</button></div>`);
  s.querySelector('.page').classList.add('wr');
  const now=()=>JSON.stringify(o.val()),dirty=()=>now()!==saved,msg=t=>{$('#wrMsg').textContent=t},dels=()=>{$('#wrDel').hidden=!did};
  o.fill(o.draft?o.draft.data:v0);saved=now();dels();if(o.draft)msg(at(o.draft.at)+' 임시 저장'+(o.draft.by&&o.draft.by!==ME.name?' · '+o.draft.by:''));
  try{const b=JSON.parse(LS.get(bk())||'null');if(b){o.fill(b);if(dirty())msg('저장하지 못하고 닫힌 글을 되살렸어요');else LS.del(bk())}}catch(e){}
  ISOPEN=()=>!$('#sheet').hidden&&!!$('#wrGo')&&dirty();
  const typed=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!$('#wrGo'))return;if(dirty()){LS.set(bk(),now());msg('저장하지 않은 내용이 있어요')}else{LS.del(bk());msg('')}},400)};
  s.querySelector('.page').addEventListener('input',typed);s.querySelector('.page').addEventListener('change',typed);
  const out=()=>{clearTimeout(tm);LS.del(bk());closeSheet()};
  s.querySelector('[data-esc]').onclick=()=>{if(dirty()&&!confirm('저장하지 않은 내용이 있어요. 그냥 나갈까요?'))return;out();o.done()};
  $('#wrPv').onclick=e=>{const p=$('#wrP').hidden;if(p)$('#wrP').innerHTML=o.pv(o.val());$('#wrP').hidden=!p;$('#wrF').hidden=p;e.currentTarget.textContent=p?'계속 작성':'미리보기';e.currentTarget.setAttribute('aria-pressed',p)};
  $('#wrTmp').onclick=async()=>{const v=o.val();if(!v.title&&!v.body){toast('제목이나 내용을 먼저 적어 주세요');return}
    try{const r=await api('apiDraftSave',o.kind,o.ref||'',v,did);clearTimeout(tm);LS.del(bk());did=r.id;saved=JSON.stringify(v);DR=DR.filter(x=>x.id!==r.id);DR.unshift(r);dels();msg(r.at.slice(11)+' 임시 저장했어요')}catch(e){toast(e.message,4000)}};
  $('#wrDel').onclick=async()=>{if(!confirm(o.ref?'임시 저장한 내용을 지우고, 지금 게시된 글로 되돌릴까요?':'임시 저장한 글을 지울까요?'))return;
    try{await api('apiDraftDel',did);DR=DR.filter(x=>x.id!==did);clearTimeout(tm);LS.del(bk());if(!o.ref){closeSheet();o.done();toast('지웠습니다');return}did='';o.fill(v0);saved=now();dels();msg('게시된 글로 되돌렸어요')}catch(e){toast(e.message,4000)}};
  $('#wrGo').onclick=async e=>{const v=o.val(),no=o.check(v);if(no){if($('#wrF').hidden)$('#wrPv').click();toast(no[0],4000);if(no[1])$(no[1]).focus();return}
    const b=e.currentTarget;b.disabled=true;try{await o.send(v,did);DR=DR.filter(x=>x.id!==did&&!(o.ref&&x.ref===o.ref));out();o.done(true)}catch(x){toast(x.message,4000);if(document.contains(b))b.disabled=false}};
  return s;
}
addEventListener('beforeunload',e=>{if(ISOPEN()){e.preventDefault();e.returnValue=''}});

/* ---------- [공지] ---------- */
let DR=[],CUR='',LAST='',LY=0; /* DR=임시본, CUR=보고 있는 글, LAST·LY=목록으로 돌아올 자리 */
const NMAX=2000;
const sorted=()=>NOTICES.map((x,i)=>({...x,no:NOTICES.length-i})).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)),draftOf=id=>DR.find(d=>d.ref===id);
window.aNotice=async function(){
  const B=$('#aBody');shut();LAST='';LY=0;B.innerHTML='<p class="muted">불러오는 중…</p>';
  try{[NOTICES,DR]=await Promise.all([api('apiNotices'),api('apiDraftList','공지').catch(()=>[])])}catch(e){B.innerHTML=`<p class="c-no">${esc(e.message)}</p>`;return}
  if(ADM_TAB==='notice')list();
};
function shut(){if(CUR){CUR='';YNav.done('n')}}
window.wrShut=shut; /* 글을 보다가 다른 탭으로 갈 때(admTab) */
function list(){
  const B=$('#aBody'),L=sorted(),W=DR.filter(d=>!d.ref||!NOTICES.some(x=>x.id===d.ref));shut();
  B.innerHTML=`<div class="tools"><button class="b2 pri" id="naNew">＋ 공지 작성</button></div>
   <div class="scroll"><table class="na-t"><thead><tr><th class="c n">번호</th><th>제목</th><th class="c g">기수</th><th class="c w">작성자</th><th class="c d">게시일</th><th class="c r">읽음</th></tr></thead><tbody>
   ${W.map(d=>`<tr data-d="${esc(d.id)}"><td class="c"></td><td class="tt"><span class="hwhid">임시 저장</span> <button type="button">${esc(d.data.title||'(제목 없음)')}</button></td><td class="c">${esc(d.data.gen||'')}</td><td class="c">${esc(d.by)}</td><td class="c muted">${esc(day(d.at))}</td><td class="c muted">-</td></tr>`).join('')}
   ${L.map(x=>`<tr data-n="${esc(x.id)}"${x.pin?' class="pin"':''}><td class="c">${x.pin?'<span title="위에 고정">📌</span>':x.no}</td><td class="tt"><button type="button">${esc(x.title)}</button>${draftOf(x.id)?' <span class="hwhid">고치는 중</span>':''}</td><td class="c">${esc(x.gen)}</td><td class="c">${esc(x.by)}</td><td class="c">${esc(day(x.at))}</td><td class="c">${x.reads} / ${x.total}</td></tr>`).join('')}
   ${W.length||L.length?'':'<tr class="none"><td colspan="6" class="c muted">아직 올린 공지가 없습니다.</td></tr>'}</tbody></table></div>`;
  $('#naNew').onclick=()=>write(null,null);
  B.querySelector('tbody').onclick=e=>{const r=e.target.closest('tr');if(!r)return;if(r.dataset.d)write(null,DR.find(d=>d.id===r.dataset.d));else if(r.dataset.n){LY=scrollY;view(r.dataset.n)}};
  scrollTo(0,LY);const f=LAST&&B.querySelector(`tr[data-n="${CSS.escape(LAST)}"] button`);if(f)f.focus({preventScroll:true});
}
function view(id){
  const B=$('#aBody'),L=sorted(),i=L.findIndex(x=>x.id===id),x=L[i];if(!x){list();return}
  if(!CUR)YNav.go('n');CUR=LAST=id;const d=draftOf(id);
  B.innerHTML=`<div class="tools"><button class="b2" id="naBk">‹ 목록</button><span class="wr-sp"></span><button class="b2" id="naEd">${d?'이어서 고치기':'고치기'}</button><button class="b2 dang" id="naDel">지우기</button></div>
   <article class="scroll na-v" tabindex="-1"><header><h2>${x.pin?'📌 ':''}${esc(x.title)}</h2><p><span>${esc(x.gen)}</span><span>${esc(x.by)}</span><span>${esc(at(x.at))}</span>${d?`<span class="hwhid">고치는 중 · ${esc(at(d.at))} 임시 저장</span>`:''}</p></header>
   <div class="na-b">${x.body?esc(x.body):'<span class="muted">내용이 없습니다.</span>'}</div>
   <div class="na-r" id="naR"><p><b>읽음 ${x.reads} / ${x.total}</b></p></div></article>
   ${[['윗글',L[i-1]],['아랫글',L[i+1]]].some(p=>p[1])?`<div class="scroll na-pn">${[['윗글',L[i-1]],['아랫글',L[i+1]]].filter(p=>p[1]).map(p=>`<button type="button" data-n="${esc(p[1].id)}"><span>${p[0]}</span><b>${esc(p[1].title)}</b><i>${esc(day(p[1].at))}</i></button>`).join('')}</div>`:''}`;
  scrollTo(0,0);B.querySelector('.na-v').focus({preventScroll:true});
  $('#naBk').onclick=list;$('#naEd').onclick=()=>write(x,d);
  $('#naDel').onclick=async()=>{if(!confirm(`「${x.title}」 공지를 지울까요?\n연수생 화면에서도 사라지고 되돌릴 수 없습니다.`))return;try{NOTICES=await api('apiDelNotice',id);DR=DR.filter(q=>q.ref!==id);LAST='';list();toast('지웠습니다')}catch(e){toast(e.message,4000)}};
  B.querySelectorAll('.na-pn button').forEach(b=>b.onclick=()=>view(b.dataset.n));
  api('apiNoticeReads',id).then(R=>{const w=$('#naR');if(CUR!==id||!w)return;const no=R.filter(p=>!p.at),many=new Set(R.map(p=>p.gen)).size>1;
    w.innerHTML=`<p><b>읽음 ${R.length-no.length} / ${R.length}</b>${no.length?`<span>안 읽은 사람 ${no.length}명</span>`:R.length?'<span>모두 읽었어요</span>':''}</p>${no.length?`<ul>${no.map(p=>`<li><i>${esc((many?p.gen+' ':'')+p.no)}</i> ${esc(p.name)}</li>`).join('')}</ul>`:''}`}).catch(()=>{});
}
/* 공지 작성·고치기: x=고칠 공지(없으면 새 공지), d=임시본 */
function write(x,d){
  const base=x?{gen:x.gen,title:x.title,body:x.body,pin:x.pin}:{gen:ME.gens.includes(ADM_GEN)?ADM_GEN:'전체',title:'',body:'',pin:false,push:true};
  const gens=['전체'].concat(ME.gens);[base.gen,d&&d.data.gen].forEach(g=>{if(g&&!gens.includes(g))gens.push(g)});
  const cnt=()=>{const n=$('#wrBody').value.length,c=$('#wrCnt');c.textContent=n.toLocaleString()+' / '+NMAX.toLocaleString()+'자';c.classList.toggle('c-no',n>NMAX)};
  const s=wrOpen({kind:'공지',ref:x?x.id:'',draft:d,head:x?'공지 고치기':'공지 작성',back:x?'돌아가기':'목록',
    fields:`<div class="wr-r"><label class="f"><span>기수</span><select class="in" id="wrGen">${gens.map(g=>`<option>${esc(g)}</option>`).join('')}</select></label>
      <label class="f"><span>제목</span><input class="in" id="wrTitle" maxlength="80" autocomplete="off"></label><label class="ck"><input type="checkbox" id="wrPin"> 위에 고정</label></div>
      <div class="f grow"><span><label for="wrBody">내용</label><small id="wrCnt"></small></span><div class="dtb">${SYMS}</div><textarea class="in" id="wrBody"></textarea></div>`,
    opt:x?'':'<label class="ck"><input type="checkbox" id="wrPush"> 폰 알림 보내기</label>',
    fill:v=>{const G=$('#wrGen');G.value=v.gen;if(!G.value)G.value=base.gen;$('#wrTitle').value=v.title||'';$('#wrBody').value=v.body||'';$('#wrPin').checked=!!v.pin;if($('#wrPush'))$('#wrPush').checked=!!v.push;cnt()},
    val:()=>{const v={gen:$('#wrGen').value,title:$('#wrTitle').value.trim(),body:$('#wrBody').value.trimEnd(),pin:$('#wrPin').checked};if($('#wrPush'))v.push=$('#wrPush').checked;return v},
    pv:v=>{NT_OPEN.add('~pv');const h=noticeCard({id:'~pv',title:v.title||'(제목 없음)',body:v.body,pin:v.pin,at:x?x.at:todayStr()+' '+nowHM()});NT_OPEN.delete('~pv');return `<p class="small muted">연수생 폰에서 이렇게 보입니다.</p>${h}`},
    check:v=>!v.title?['제목을 적어 주세요','#wrTitle']:v.body.length>NMAX?[`내용이 ${NMAX.toLocaleString()}자를 넘었어요. ${(v.body.length-NMAX).toLocaleString()}자를 줄여 주세요.`,'#wrBody']:null,
    send:async(v,did)=>{NOTICES=await api('apiSaveNotice',{...v,id:x?x.id:undefined,draft:did||undefined})},
    done:ok=>{if(ADM_TAB!=='notice')return;if(ok&&!x){LAST='';LY=0}x&&CUR?view(x.id):list();if(ok)toast('게시했습니다')}},base);
  symBar(s,$('#wrBody'));$('#wrBody').addEventListener('input',cnt);
  $('#wrTitle').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#wrBody').focus()}};
  setTimeout(()=>{const t=$(x||d?'#wrBody':'#wrTitle');if(t)t.focus()},50);
}
/* 뒤로 가기: 글 보기 → 목록, 앞으로 가기: 보던 글 다시 */
window.wrNav=k=>{if(ADM_TAB!=='notice'||!NOTICES)return;if(CUR&&k!=='n'){CUR='';list()}else if(!CUR&&k==='n'&&LAST&&NOTICES.some(x=>x.id===LAST)){CUR=LAST;view(LAST)}};
/* ↑↓ 줄 이동(엔터로 열기), 글 보기에서 Esc = 목록 */
document.addEventListener('keydown',e=>{if(ADM_TAB!=='notice'||e.isComposing||e.defaultPrevented||!$('#sheet').hidden||!$('#pop').hidden||$('#adm').hidden||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(CUR){if(e.key==='Escape'){e.preventDefault();list()}return}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const R=[...document.querySelectorAll('#aBody .na-t tbody button')];if(!R.length)return;
  const i=R.indexOf(document.activeElement);e.preventDefault();R[e.key==='ArrowDown'?Math.min(R.length-1,i+1):Math.max(0,i-1)].focus()});

document.head.insertAdjacentHTML('beforeend',`<style>
.wr-sp{flex:1}.na-t .hwhid,.na-v .hwhid{background:var(--acc-t);color:var(--acc)}
.na-t{table-layout:fixed}.na-t th,.na-t td{padding:10px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.na-t .c{text-align:center}
.na-t .n{width:72px}.na-t .g{width:84px}.na-t .w{width:120px}.na-t .d{width:132px}.na-t .r{width:96px}
.na-t tbody tr:not(.none){cursor:pointer}.na-t tr.pin td{background:color-mix(in srgb,var(--acc-t) 45%,transparent)}.na-t tbody tr:not(.none):hover td,.na-t tbody tr:focus-within td{background:var(--acc-t)}
.na-t .tt button{border:0;background:none;padding:0;font-weight:600;text-align:left}.na-t .pin .tt button{font-weight:800}.na-t tr:hover .tt button{text-decoration:underline}.na-t .tt button:focus-visible{outline-offset:1px;border-radius:3px}
.na-v{outline:0}.na-v header{padding:18px 22px 14px;border-bottom:1px solid var(--line)}.na-v h2{font-size:1.35rem;margin:0 0 6px;overflow-wrap:anywhere}.na-v header p{display:flex;flex-wrap:wrap;gap:2px 16px;margin:0;color:var(--muted);font-size:.9rem}
.na-b{padding:22px;min-height:240px;max-width:62rem;white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem;line-height:1.7}
.na-r{padding:14px 22px;border-top:1px solid var(--line);font-size:.92rem}.na-r p{display:flex;gap:14px;margin:0}.na-r ul{display:flex;flex-wrap:wrap;gap:4px 16px;list-style:none;margin:8px 0 0}.na-r li i{font-style:normal;color:var(--muted);font-variant-numeric:tabular-nums}
.na-pn{margin-top:12px}.na-pn button{display:flex;gap:16px;width:100%;padding:10px 22px;border:0;background:none;text-align:left}.na-pn button+button{border-top:1px solid var(--line)}.na-pn button:hover{background:var(--acc-t)}.na-pn button:focus-visible{outline-offset:-3px}.na-pn span,.na-pn i{flex:none;font-style:normal;color:var(--muted);font-size:.9rem}.na-pn span{width:3.4em}.na-pn b{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sheet .page.wr{max-width:1240px;min-height:100%;display:flex;flex-direction:column;padding:18px 28px 0}
.wr-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}.wr-top h1{font-size:1.25rem;margin:0}
.wr-f{flex:1;display:flex;flex-direction:column;gap:14px}.wr .f{display:flex;flex-direction:column;gap:6px;min-width:0}.wr .f>span{display:flex;gap:10px;align-items:baseline;font-weight:700;font-size:.92rem}.wr .f>span small{margin-left:auto;font-weight:400;color:var(--muted);font-variant-numeric:tabular-nums}.wr .f>span small.c-no{color:var(--no);font-weight:700}
.wr-r{display:grid;grid-template-columns:120px minmax(0,1fr) auto;gap:12px;align-items:end}.wr .ck{display:flex;gap:7px;align-items:center;min-height:42px;font-weight:600;white-space:nowrap}.wr .ck input{width:18px;height:18px;accent-color:var(--acc)}
.wr .in{width:100%;height:44px;background:var(--card)}.wr .in:focus-visible{outline-width:2px;outline-offset:-1px}.wr .grow{flex:1}.wr .dtb{display:flex;gap:6px;flex-wrap:wrap}.wr textarea.in{flex:1 0 auto;height:auto;min-height:300px;padding:16px 18px;font-size:1rem;line-height:1.7;resize:none;field-sizing:content}
.wr-p{align-items:center;gap:8px}.wr-p>.card{width:100%;max-width:390px;margin:0}.wr-p .ntb p{overflow-wrap:anywhere}
.wr-bar{position:sticky;bottom:0;display:flex;gap:12px;align-items:center;margin-top:14px;padding:12px 0;background:var(--paper);border-top:1px solid var(--line)}.wr-bar .btn{width:150px;min-height:46px;margin:0;padding:8px 12px;font-size:1rem}.wr-bar .ck{margin-right:4px}
</style>`);
})();
