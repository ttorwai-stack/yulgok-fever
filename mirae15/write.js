/* 미래인재 운영 [공지]·[안내]·[자료] 게시판과 담당자 글쓰기 화면(12.29)
   사용자 "게시글 스타일로 · 옆에 새 공지 칸은 뭐냐" → 목록 옆 좁은 입력칸을 없애고 목록(한 줄씩) → 글 보기 → 글쓰기(화면 전체).
   쓰던 글은 [임시 저장]으로 서버(시트 탭 '임시글')에 남겨 다른 PC에서도 이어 씀. 연수생에게는 [게시하기]를 눌러야 보임.
   $·esc·api·toast·sheet·noticeCard·symBar·gmark 등은 index.html 것을, 안내 본문 칸은 rich.js 것을 씀 */
(function(){
'use strict';
const at=s=>String(s||'').replace(/^(\d{4})-0?(\d+)-0?(\d+)/,'$1. $2. $3.'),day=s=>at(s).split(' ').slice(0,3).join(' ');

/* ===== 게시판: 목록 → 글 보기(세 탭이 같이 씀) =====
   BX = {tab, kind, load(), list():보일 순서대로, head·row(x,i,L)·drow(임시본):표, act(단추,id), title·sub·meta·body·foot·btns(x):글 보기, shown(x):그린 뒤, write(x,임시본), del(id), ask(x):지울 때 물음,
         add:새로 만들기 단추 이름, only:true 면 임시 저장·고치기가 없음(파일 올리기)} */
let BX=null,DR=[],DRBAD=0,CUR='',LAST='',LY=0; /* DR=임시본, DRBAD=임시본을 못 받음, CUR=보고 있는 글, LAST·LY=목록으로 돌아올 자리 */
const draftOf=id=>DR.find(d=>d.ref===id);
async function board(bx){
  const B=$('#aBody');shut();BX=bx;LAST='';LY=0;DRBAD=0;B.innerHTML='<p class="muted">불러오는 중…</p>';const at=admAt(); /* (12.30) 메뉴나 기수를 바꾼 뒤 늦게 온 답은 버림 */
  try{const r=await Promise.all([bx.load(),bx.only?[]:api('apiDraftList',bx.kind).catch(()=>{DRBAD=1;return[]})]);if(at!==admAt())return;DR=r[1];list()}
  catch(e){if(at===admAt())B.innerHTML=`<p class="c-no">${esc(e.message)}${RE_BTN}</p>`}
}
function shut(){if(CUR){CUR='';YNav.done('n')}}
window.wrShut=shut; /* 글을 보다가 다른 탭으로 갈 때(admTab) */
function list(){
  const B=$('#aBody'),L=BX.list(),W=DR.filter(d=>!d.ref||!L.some(x=>x.id===d.ref));shut();
  B.innerHTML=`<div class="tools"><button class="b2 pri" id="naNew">＋ ${BX.add||BX.kind+' 작성'}</button></div>${DRBAD?'<p class="c-no" style="margin:0 0 10px">임시 저장한 글을 불러오지 못했습니다. <button class="b2" data-re>다시 불러오기</button></p>':''}
   <div class="scroll"><table class="na-t"><thead><tr>${BX.head}</tr></thead><tbody>${W.map(d=>`<tr data-d="${esc(d.id)}">${BX.drow(d)}</tr>`).join('')}${L.map((x,i)=>BX.row(x,i,L)).join('')}
   ${W.length||L.length?'':`<tr class="none"><td colspan="${BX.head.split('<th').length-1}" class="c muted">아직 올린 ${BX.only?BX.kind+'가':'글이'} 없습니다.</td></tr>`}</tbody></table></div>`;
  $('#naNew').onclick=()=>BX.write(null,null);
  B.querySelector('tbody').onclick=e=>{const r=e.target.closest('tr'),b=e.target.closest('[data-act]');if(!r)return;
    if(b)BX.act(b,r.dataset.n);else if(r.dataset.d)BX.write(null,DR.find(d=>d.id===r.dataset.d));else if(r.dataset.n){LY=scrollY;view(r.dataset.n)}};
  scrollTo(0,LY);const f=LAST&&B.querySelector(`tr[data-n="${CSS.escape(LAST)}"] .tt button`);if(f)f.focus({preventScroll:true});
}
function view(id){
  const B=$('#aBody'),L=BX.list(),i=L.findIndex(x=>x.id===id),x=L[i];if(!x){list();return}
  if(!CUR)YNav.go('n');CUR=LAST=id;const d=draftOf(id),near=[['윗글',L[i-1]],['아랫글',L[i+1]]].filter(p=>p[1]);
  B.innerHTML=`<div class="tools"><button class="b2" id="naBk">‹ 목록</button><span class="wr-sp"></span>${BX.btns?BX.btns(x):''}${BX.only?'':`<button class="b2" id="naEd">${d?'이어서 고치기':'고치기'}</button>`}<button class="b2 dang" id="naDel">지우기</button></div>
   <article class="scroll na-v" tabindex="-1"><header><h2>${BX.title(x)}</h2>${BX.sub&&BX.sub(x)?`<p>${esc(BX.sub(x))}</p>`:''}<p>${BX.meta(x).map(m=>`<span>${esc(m)}</span>`).join('')}${d?`<span class="hwhid">고치는 중 · ${esc(at(d.at))} 임시 저장</span>`:''}</p></header>
   <div class="na-b">${BX.body(x)}</div>${BX.foot?BX.foot(x):''}</article>
   ${near.length?`<div class="scroll na-pn">${near.map(p=>`<button type="button" data-n="${esc(p[1].id)}"><i>${p[0]}</i><b>${BX.title(p[1])}</b><i>${esc(day(p[1].at))}</i></button>`).join('')}</div>`:''}`;
  scrollTo(0,0);B.querySelector('.na-v').focus({preventScroll:true});
  $('#naBk').onclick=list;if(!BX.only)$('#naEd').onclick=()=>BX.write(x,d);
  $('#naDel').onclick=async()=>{if(!confirm(BX.ask(x)))return;try{await BX.del(id);DR=DR.filter(q=>q.ref!==id);LAST='';list();toast('지웠습니다')}catch(e){toast(e.message,4000)}};
  B.querySelectorAll('.na-pn button').forEach(b=>b.onclick=()=>view(b.dataset.n));
  if(BX.shown)BX.shown(x);
}
/* 뒤로 가기: 글 보기 → 목록, 앞으로 가기: 보던 글 다시 */
window.wrNav=k=>{if(!BX||ADM_TAB!==BX.tab)return;if(CUR&&k!=='n'){CUR='';list()}else if(!CUR&&k==='n'&&LAST&&BX.list().some(x=>x.id===LAST)){CUR=LAST;view(LAST)}};
/* ↑↓ 줄 이동(엔터로 열기), 글 보기에서 Esc = 목록 */
document.addEventListener('keydown',e=>{if(!BX||ADM_TAB!==BX.tab||e.isComposing||e.defaultPrevented||!$('#sheet').hidden||!$('#pop').hidden||$('#adm').hidden||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(CUR){if(e.key==='Escape'){e.preventDefault();list()}return}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const R=[...document.querySelectorAll('#aBody .na-t .tt button')];if(!R.length)return;
  const r=document.activeElement.closest('tr'),i=r?R.findIndex(b=>r.contains(b)):-1;e.preventDefault();R[e.key==='ArrowDown'?Math.min(R.length-1,i+1):Math.max(0,i-1)].focus()});

/* ===== 글쓰기 화면 틀 =====
   위 '‹ 목록', 아래 고정 줄(임시 저장·게시하기). 저장 안 한 글은 나갈 때 묻고, 창이 갑자기 닫혀도 이 PC에 남은 글을 다음에 되살림
   o = {ref:고치는 글 ID, draft:임시본, base:처음 값, max:글자 한도, fields·opt:칸, init(창), fill(값), val():값, pv(값):미리보기, send(값,임시본ID), said(값):올린 뒤 알림,
        pick(글):서버 글에서 고치는 칸만, nm:칸 이름(두 사람이 같이 고칠 때, 12.30), once:true 면 임시 저장 없이 한 번에 올림, head·go:화면 이름·단추 이름, need(값):[알림, 갈 칸], first:처음 커서} */
let UNSAVED=()=>false;
function wrOpen(o){
  const bx=BX,{kind,tab}=BX,bk=()=>'wr_'+kind+'_'+(o.ref||did||'new');let did=o.draft?o.draft.id:'',saved='',tm=0,H0=null,H=null; /* H=고치기 시작할 때 글의 지문(임시본이면 그것을 쓰기 시작할 때 것). 올리기 직전에 지금 글과 견줌 */
  const s=sheet(`<div class="wr-top"><button type="button" class="b2" data-esc>‹ ${o.ref?'돌아가기':'목록'}</button><h1>${o.head||kind+(o.ref?' 고치기':' 작성')}</h1><span class="wr-sp"></span><button type="button" class="b2" id="wrPv" aria-pressed="false">미리보기</button></div>
    <div class="wr-f" id="wrF">${o.fields}</div><div class="wr-f wr-p" id="wrP" hidden></div>
    <div class="wr-bar">${o.once?'':'<button type="button" class="b2 dang" id="wrDel">임시 저장 지우기</button>'}<span class="small muted" id="wrMsg" role="status"></span><span class="wr-sp"></span>${o.opt||''}${o.once?'':'<button type="button" class="btn ghost" id="wrTmp">임시 저장</button>'}<button type="button" class="btn" id="wrGo">${o.go||'게시하기'}</button></div>`),P=s.querySelector('.page');
  P.classList.add('wr');o.init(s);
  const now=()=>JSON.stringify(o.val()),dirty=()=>now()!==saved,msg=t=>{$('#wrMsg').textContent=t},dels=()=>{if(!o.once)$('#wrDel').hidden=!did};
  const cnt=()=>{const c=$('#wrCnt');if(!c)return;const n=o.val().body.length;c.textContent=n.toLocaleString()+' / '+o.max.toLocaleString()+'자';c.classList.toggle('c-no',n>o.max)};
  const fill=v=>{o.fill(v);const G=$('#wrGen');if(!G.value)G.value=o.base.gen;cnt()}; /* 고를 수 없는 기수가 되살아나면 빈 값(=전체)으로 올라가지 않게 */
  const keep=()=>{clearTimeout(tm);LS.del(bk())}; /* 이 PC에 남겨 둔 글 치움 */
  const mark=()=>{H=H0=TW.mark(o.base,Object.keys(o.base),o.val())};if(o.ref){fill(o.base);mark()}
  if(o.draft){fill(o.draft.data);if(H&&o.draft.data._h)H=o.draft.data._h}else if(!o.ref)fill(o.base);
  saved=now();dels();if(o.draft)msg(at(o.draft.at)+' 임시 저장'+(o.draft.by&&o.draft.by!==ME.name?' · '+o.draft.by:''));
  if(!o.once)try{const b=JSON.parse(LS.get(bk())||'null');if(b){fill(b);if(dirty()){if(H&&b._h)H=b._h;msg('저장하지 못하고 닫힌 글을 되살렸어요')}else keep()}}catch(e){}
  /* 목록을 받은 뒤 다른 사람이 고친 글을 연 것이면, 아직 아무것도 안 적었을 때만 지금 글로 바꿔 보임(적었으면 올릴 때 합침) */
  if(H&&!did)bx.load(1).then(()=>{const n=bx.list().find(x=>x.id===o.ref);if(!n||!document.contains(P)||$('#sheet').hidden||did||dirty())return;const b=o.pick(n);if(TW.h(b)===TW.h(o.base))return;o.base=b;fill(b);mark();saved=now();msg('그사이 고쳐진 글로 새로 불러왔어요')}).catch(()=>{});
  UNSAVED=()=>!$('#sheet').hidden&&document.contains(P)&&dirty();
  const typed=()=>{cnt();if(o.once)return;clearTimeout(tm);tm=setTimeout(()=>{if(!document.contains(P))return;if(dirty()){LS.set(bk(),JSON.stringify(H?{...o.val(),_h:H}:o.val()));msg('저장하지 않은 내용이 있어요')}else{LS.del(bk());msg('')}},300)};
  P.addEventListener('input',typed);P.addEventListener('change',typed);
  const out=ok=>{keep();closeSheet();if(ADM_TAB!==tab)return;if(ok&&!o.ref){LAST='';LY=0}o.ref&&CUR?view(o.ref):list()};
  s.querySelector('[data-esc]').onclick=()=>{if(dirty()&&!confirm(o.once?'아직 올리지 않았어요. 그냥 나갈까요?':'저장하지 않은 내용이 있어요. 그냥 나갈까요?'))return;out()};
  $('#wrPv').onclick=e=>{const p=$('#wrP').hidden,b=e.currentTarget;if(p){$('#wrP').innerHTML='<p class="small muted">연수생 폰에서 이렇게 보입니다.</p>'+o.pv(o.val());loadImgs($('#wrP'))}$('#wrP').hidden=!p;$('#wrF').hidden=p;b.textContent=p?'계속 작성':'미리보기';b.setAttribute('aria-pressed',p)};
  if(!o.once)$('#wrTmp').onclick=async()=>{const v=o.val();if(!v.title&&!v.body){toast('제목이나 내용을 먼저 적어 주세요');return}
    try{const r=await api('apiDraftSave',kind,o.ref||'',H?{...v,_h:H}:v,did);keep();did=r.id;saved=JSON.stringify(v);DR=DR.filter(x=>x.id!==r.id);DR.unshift(r);dels();msg(r.at.slice(11)+' 임시 저장했어요')}catch(e){toast(e.message,4000)}};
  if(!o.once)$('#wrDel').onclick=async()=>{if(!confirm(o.ref?'임시 저장한 내용을 지우고, 지금 게시된 글로 되돌릴까요?':'임시 저장한 글을 지울까요?'))return;
    try{await api('apiDraftDel',did);DR=DR.filter(x=>x.id!==did);if(!o.ref){out();toast('지웠습니다');return}keep();did='';fill(o.base);H=H0;saved=now();dels();msg('게시된 글로 되돌렸어요')}catch(e){toast(e.message,4000)}};
  /* (12.30) 올리기 직전에 지금 글을 다시 받아 견줌: 다른 사람이 고친 칸은 살리고, 같은 칸을 둘이 고쳤거나 글이 지워졌으면 물어봄. 그만두면 null */
  const check=async v=>{if(!H)return{v,id:o.ref,got:[]};const D=(await Promise.all([api('apiDraftList',kind).catch(()=>[]),bx.load()]))[0],x=bx.list().find(y=>y.id===o.ref),d=D.find(y=>y.ref===o.ref&&y.id!==did);
    if(!x)return confirm('그사이 이 글이 지워졌습니다. 지금 작성한 것을 새 글로 올릴까요?\n[취소]를 누르면 올리지 않고, 작성하던 내용은 그대로 둡니다.')?{v,got:[]}:null;
    if(d&&!confirm(`${TW.who(d.by)} 이 글을 고치다가 임시 저장해 둔 것이 있습니다(${at(d.at)}).\n지금 게시하면 그 임시 저장한 글은 지워집니다. 게시할까요?`))return null; /* 서버가 게시할 때 그 글의 임시본을 모두 치움 */
    const n=o.pick(x),ks=Object.keys(n),r=TW.mix(H,v,n,ks);if(r.hit.length&&!TW.ask(TW.who(x.by),'이 글을',r.hit.map(k=>o.nm[k]+TW.cut(n[k])),'게시'))return null;
    return{v:r.v,id:o.ref,got:ks.filter(k=>TW.h(r.v[k])!==TW.h(v[k])).map(k=>o.nm[k])}};
  $('#wrGo').onclick=async e=>{const v=o.val(),n=v.body.length-o.max,no=o.need&&o.need(v)||(!v.title&&!o.need?['제목을 적어 주세요','#wrTitle']:n>0?[`내용이 ${o.max.toLocaleString()}자를 넘었어요. ${n.toLocaleString()}자를 줄여 주세요.`,'#wrBody']:null),b=e.currentTarget;
    if(no){if($('#wrF').hidden)$('#wrPv').click();toast(no[0],4000);$(no[1]).focus();return}
    b.disabled=true;try{const c=await YBusy.track((async()=>{const c=await check(v);if(c)await o.send(c.v,did||undefined,c.id);return c})());if(!c){b.disabled=false;return}
      DR=DR.filter(x=>x.id!==did&&!(o.ref&&x.ref===o.ref));out(true);toast((o.said?o.said(c.v):'게시했습니다')+(c.got.length?`. 그사이 다른 사람이 고친 ${c.got.join(', ')}도 그대로 두었습니다`:''),c.got.length?6000:4000)}catch(x){toast(x.message,4000);b.disabled=false}};
  $('#wrTitle').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#wrBody').focus()}};
  setTimeout(()=>{const t=$(o.first||(o.ref||o.draft?'#wrBody':'#wrTitle'));if(t)t.focus()},50);
}
addEventListener('beforeunload',e=>{if(UNSAVED()){e.preventDefault();e.returnValue=''}});
const gens=(...g)=>{const G=['전체'].concat(ME.gens);g.forEach(x=>{if(x&&!G.includes(x))G.push(x)});return `<label class="f"><span>기수</span><select class="in" id="wrGen">${G.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`};
const title=n=>`<label class="f"><span>제목</span><input class="in" id="wrTitle" maxlength="${n}" autocomplete="off"></label>`;
const hid=t=>`<span class="hwhid">${t}</span>`,tds=(...L)=>L.map(t=>`<td class="c">${t}</td>`).join(''),ths=L=>L.map(h=>h[1]?`<th class="c" style="width:${h[1]}px">${h[0]}</th>`:`<th>${h[0]}</th>`).join('');

/* (12.30) 목록 받기: bg=1 은 뒤에서 조용히. 그사이 저장하거나 지웠으면 늦게 온 답은 버림(지운 글이 되살아나 보이지 않게) */
let LQ=0;const take=async(bg,...a)=>{const q=++LQ,L=await (bg?apiBg:api)(...a);if(bg&&q!==LQ)throw new Error('늦게 온 답');return L};
/* ===== [공지] ===== */
window.aNotice=()=>board({tab:'notice',kind:'공지',
  load:async bg=>{NOTICES=await take(bg,'apiNotices')},
  list:()=>NOTICES.map((x,i)=>({...x,no:NOTICES.length-i})).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)), /* 연수생 화면처럼 고정 먼저, 그다음 최근 것 */
  head:ths([['번호',72],['제목'],['기수',84],['작성자',120],['게시일',132],['읽음',96]]),
  row:x=>`<tr data-n="${esc(x.id)}"${x.pin?' class="pin"':''}><td class="c">${x.pin?'<span title="위에 고정">📌</span>':x.no}</td><td class="tt"><button type="button">${esc(x.title)}</button>${draftOf(x.id)?' '+hid('고치는 중'):''}</td>${tds(esc(x.gen),esc(x.by),esc(day(x.at)),x.reads+' / '+x.total)}</tr>`,
  drow:d=>`<td></td><td class="tt">${hid('임시 저장')} <button type="button">${esc(d.data.title||'(제목 없음)')}</button></td>${tds(esc(d.data.gen||''),esc(d.by),esc(day(d.at)),'-')}`,
  title:x=>(x.pin?'📌 ':'')+esc(x.title),meta:x=>[x.gen,x.by,at(x.at)],body:x=>x.body?esc(x.body):'<span class="muted">내용이 없습니다.</span>',
  foot:x=>`<div class="na-r" id="naR"><p><b>읽음 ${x.reads} / ${x.total}</b></p></div>`,
  shown:x=>api('apiNoticeReads',x.id).then(R=>{const w=$('#naR');if(CUR!==x.id||!w)return;const no=R.filter(p=>!p.at),many=new Set(R.map(p=>p.gen)).size>1;
    w.innerHTML=`<p><b>읽음 ${R.length-no.length} / ${R.length}</b>${no.length?`<span>안 읽은 사람 ${no.length}명</span>`:R.length?'<span>모두 읽었어요</span>':''}</p>${no.length?`<ul>${no.map(p=>`<li><i>${esc((many?p.gen+' ':'')+p.no)}</i> ${esc(p.name)}</li>`).join('')}</ul>`:''}`}).catch(()=>{}),
  ask:x=>`「${x.title}」 공지를 지울까요?\n연수생 화면에서도 사라지고 되돌릴 수 없습니다.`,del:async id=>{NOTICES=await take(0,'apiDelNotice',id)},
  write:(x,d)=>{const pick=x=>({gen:x.gen,title:x.title,body:x.body,pin:x.pin}),base=x?pick(x):{gen:ME.gens.includes(ADM_GEN)?ADM_GEN:'전체',title:'',body:'',pin:false,push:true};
    wrOpen({ref:x&&x.id,draft:d,base,pick,nm:{gen:'기수',title:'제목',body:'내용',pin:'위에 고정'},max:2000,
      fields:`<div class="wr-r">${gens(base.gen,d&&d.data.gen)}${title(80)}<label class="ck"><input type="checkbox" id="wrPin"> 위에 고정</label></div>
       <div class="f grow"><span><label for="wrBody">내용</label><small id="wrCnt"></small></span><div class="dtb">${SYMS}</div><textarea class="in" id="wrBody"></textarea></div>`,
      opt:x?'':'<label class="ck"><input type="checkbox" id="wrPush"> 폰 알림 보내기</label>',
      init:s=>symBar(s,$('#wrBody')),
      fill:v=>{$('#wrGen').value=v.gen;$('#wrTitle').value=v.title||'';$('#wrBody').value=v.body||'';$('#wrPin').checked=!!v.pin;if($('#wrPush'))$('#wrPush').checked=!!v.push},
      val:()=>{const v={gen:$('#wrGen').value,title:$('#wrTitle').value.trim(),body:$('#wrBody').value.trimEnd(),pin:$('#wrPin').checked};if($('#wrPush'))v.push=$('#wrPush').checked;return v},
      pv:v=>{NT_OPEN.add('~pv');const h=noticeCard({id:'~pv',title:v.title||'(제목 없음)',body:v.body,pin:v.pin,at:x?x.at:todayStr()+' '+nowHM()});NT_OPEN.delete('~pv');return h},
      send:async(v,did,id)=>{NOTICES=await take(0,'apiSaveNotice',{...v,id,draft:did})}})}});

/* ===== [안내] ===== */
let GL=[],GAT=0;const gUp=async(...a)=>{GL=await take(0,...a);GAT=Date.now();GUIDES=null},ico=x=>esc(x.icon||'📄');
const ICONS='📄 🛏️ 🍚 🗺️ ✅ ☎️ 🚌 🚗 📶 💻 📱 🏥 💊 📅 ⏰ 📎 📝 🎓 🎤 🧳 👕 🔑 🚭 ☕ 🏃 💳 📷 💡 🔔 ⚠️ 🌙 ❓'.split(' ');
window.aGuide=()=>board({tab:'guide',kind:'안내',load:async bg=>{GL=await take(bg,'apiGuidesAdmin');GAT=Date.now();GUIDES=null},list:()=>GL, /* 이 순서대로 연수생 [안내·자료]에 뜸 */
  head:ths([['순서',104],['제목'],['기수',84],['작성자',120],['고친 날',132],['연수생 화면',116]]),
  row:(x,i,L)=>`<tr data-n="${esc(x.id)}"${x.show?'':' class="off"'}><td class="c mv"><button type="button" class="b2 mini" data-act="-1" aria-label="위로"${i?'':' disabled'}>▲</button> <button type="button" class="b2 mini" data-act="1" aria-label="아래로"${i<L.length-1?'':' disabled'}>▼</button></td>
   <td class="tt"><button type="button">${ico(x)} ${esc(x.title)}</button>${draftOf(x.id)?' '+hid('고치는 중'):''} <span class="small muted">${esc(x.sum)}</span></td>${tds(esc(x.gen),esc(x.by),esc(day(x.at)))}<td class="c mv"><button type="button" class="b2 mini" data-act="show">${x.show?'보임':'숨김'}</button></td></tr>`,
  drow:d=>`<td></td><td class="tt">${hid('임시 저장')} <button type="button">${ico(d.data)} ${esc(d.data.title||'(제목 없음)')}</button></td>${tds(esc(d.data.gen||''),esc(d.by),esc(day(d.at)),'-')}`,
  act:async(b,id)=>{const w=b.dataset.act;
    try{if(w==='show')await gUp('apiShowGuide',id,!GL.find(x=>x.id===id).show);else await YBusy.track((async()=>{if(Date.now()-GAT>25000)await gUp('apiGuidesAdmin'); /* 순서도 통째로 저장 → 오래된 화면이면 지금 순서를 먼저 받음 */
        const ids=GL.map(x=>x.id),i=ids.indexOf(id),j=i+ +w;if(i<0)throw new Error('그사이 지워진 안내입니다.');if(j<0||j>=ids.length)return;ids.splice(j,0,ids.splice(i,1)[0]);await gUp('apiMoveGuide',ids)})());
      LY=scrollY;LAST=id;list();const q=$('#aBody').querySelector(`tr[data-n="${CSS.escape(id)}"] [data-act="${w}"]:not([disabled])`);if(q)q.focus({preventScroll:true})}catch(e){toast(e.message,4000)}},
  title:x=>ico(x)+' '+esc(x.title)+(x.show?'':' '+hid('숨김')),sub:x=>x.sum,meta:x=>[x.gen,x.by,at(x.at)],body:x=>x.body?gmark(x.body):'<span class="muted">내용이 없습니다.</span>',
  btns:x=>`<button class="b2" id="naSh">연수생에게 ${x.show?'숨기기':'보이기'}</button>`,
  shown:x=>{loadImgs($('#aBody'));$('#naSh').onclick=async()=>{try{await gUp('apiShowGuide',x.id,!x.show);view(x.id);toast(x.show?'연수생에게 숨겼습니다':'이제 연수생에게 보입니다')}catch(e){toast(e.message,4000)}}},
  ask:x=>`「${x.title}」 안내를 지울까요?\n되돌릴 수 없습니다. 잠시 안 보이게만 하려면 [연수생에게 숨기기]를 누르세요.`,del:id=>gUp('apiDelGuide',id),
  write:(x,d)=>{const pick=x=>({gen:x.gen,icon:x.icon,title:x.title,sum:x.sum,body:x.body,show:x.show}),base=x?pick(x):{gen:'전체',icon:'',title:'',sum:'',body:'',show:true};let ED;
    wrOpen({ref:x&&x.id,draft:d,base,pick,nm:{gen:'기수',icon:'아이콘',title:'제목',sum:'한 줄 요약',body:'내용',show:'연수생에게 보이기'},max:20000,
      fields:`<div class="wr-r g">${gens(base.gen,d&&d.data.gen)}<div class="f wr-ic"><span>아이콘</span><button type="button" class="in" id="wrIco" aria-label="아이콘 고르기" aria-expanded="false"></button><div id="wrIcs" hidden>${ICONS.map(c=>`<button type="button">${c}</button>`).join('')}<label>다른 그림문자 <input class="in" id="wrIcx" maxlength="8" autocomplete="off"></label></div></div>
        ${title(60)}<label class="f"><span>한 줄 요약</span><input class="in" id="wrSum" maxlength="80" autocomplete="off"></label></div>
       <div class="f grow"><span><b id="wrBl">내용</b><small id="wrCnt"></small></span><div class="dtb" id="wrT"></div><div class="in wr-e gb" id="wrBody" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-labelledby="wrBl"></div></div>`,
      opt:'<label class="ck"><input type="checkbox" id="wrShow"> 연수생에게 보이기</label>',
      init:()=>{ED=wrRich($('#wrBody'),$('#wrT'),()=>$('#wrGen').value);icons()},
      fill:v=>{$('#wrGen').value=v.gen;$('#wrIco').textContent=v.icon||ICONS[0];$('#wrTitle').value=v.title||'';$('#wrSum').value=v.sum||'';$('#wrShow').checked=!!v.show;ED.set(v.body||'')},
      val:()=>({gen:$('#wrGen').value,icon:$('#wrIco').textContent,title:$('#wrTitle').value.trim(),sum:$('#wrSum').value.trim(),body:ED.get(),show:$('#wrShow').checked}),
      pv:v=>`<div class="gacc"><details class="gi" open><summary><i>${ico(v)}</i><span><b>${esc(v.title||'(제목 없음)')}</b>${v.sum?`<em>${esc(v.sum)}</em>`:''}</span></summary><div class="gbody">${gmark(v.body)}</div></details></div>`,
      send:(v,did,id)=>gUp('apiSaveGuide',{...v,id,draft:did}),said:v=>v.show?'게시했습니다':'저장했습니다. 연수생에게는 숨겨져 있습니다'})}});
/* ===== [자료] ===== 파일 하나 = 줄 하나. 서버에는 올리기·지우기만 있음(고칠 것이 있으면 지우고 다시 올림) */
let FL=[];
const fpv=()=>ME.st?ME.gens[0]:''; /* 담당자가 시험 기수 명단에도 들어 있으면 서버가 그 기수 자료만 줌 → 미리보기처럼 물어 모든 기수를 받음 */
window.aFile=()=>board({tab:'file',kind:'자료',add:'자료 올리기',only:true,load:async()=>{const at=admAt(),r=await apiAs(fpv(),'apiFiles','');if(at===admAt())FL=r},list:()=>FL,
  head:'<th>제목</th><th class="na-fn">파일</th>'+ths([['크기',88],['기수',84],['분류',104],['올린 사람',116],['올린 날',132],['받기',88]]),
  row:x=>`<tr data-n="${esc(x.id)}"><td class="tt"><button type="button">${esc(x.title)}</button> <span class="small muted">${esc(x.desc)}</span></td><td class="na-fn small muted">${esc(x.name)}</td>${tds(kb(x.size),esc(x.gen),esc(x.cat),esc(x.by),esc(day(x.at)))}<td class="c mv"><button type="button" class="b2 mini" data-act="get">받기</button></td></tr>`,
  act:(b,id)=>getFile(id,b,fpv()),
  title:x=>esc(x.title),meta:x=>[x.gen,x.cat,x.by,at(x.at)],
  body:x=>`${x.desc?`<p>${esc(x.desc)}</p>`:''}<div class="na-f"><b>${esc(x.name)}</b><span class="muted">${kb(x.size)}</span><button type="button" class="b2 pri" id="naGet">받기</button></div>`,
  shown:x=>{$('#naGet').onclick=e=>getFile(x.id,e.currentTarget,fpv())},
  ask:x=>`「${x.title}」 자료를 지울까요?\n연수생 화면에서도 사라집니다. 파일은 드라이브 휴지통으로 갑니다.`,del:async id=>{FL=await api('apiDelFile',id)},
  write:()=>{const base={gen:ME.gens.includes(ADM_GEN)?ADM_GEN:'전체',cat:CATS[0],title:'',body:'',file:''};let F=null;
    const pick=L=>{const f=L[0];if(!f)return;if(L.length>1){toast('파일은 하나씩 올려 주세요',4000);return}if(f.size>MAXF){toast('15MB를 넘는 파일은 올릴 수 없어요',4000);return}
      const t=$('#wrTitle'),nm=f=>f.name.replace(/\.[^.]+$/,'').slice(0,80);if(!t.value.trim()||(F&&t.value===nm(F)))t.value=nm(f);F=f;$('#wrPick').innerHTML=`<b>${esc(f.name)}</b><span class="muted">${kb(f.size)}</span><span class="small muted">다른 파일로 바꾸려면 누르세요</span>`;t.focus();t.select()};
    wrOpen({base,max:300,once:true,head:'자료 올리기',go:'올리기',first:'#wrPick',
      fields:`<div class="wr-r u">${gens(base.gen)}<label class="f"><span>분류</span><select class="in" id="wrCat">${CATS.map(c=>`<option>${c}</option>`).join('')}</select></label>${title(80)}<label class="f"><span>설명</span><input class="in" id="wrBody" maxlength="300" autocomplete="off"></label></div>
       <div class="f grow"><span>파일</span><input type="file" id="wrFile" hidden><button type="button" class="in wr-dz" id="wrPick"><b>여기로 파일을 끌어다 놓거나 눌러서 고르세요</b><span class="small muted">하나씩, 15MB까지</span></button></div>
       <p class="small muted wr-nt">연수생 앱 [안내·자료]에 뜨고, 연수생은 앱 안에서만 받을 수 있습니다(드라이브 공유 안 함).<br>강사가 보낸 원고는 여기 올리지 않아도 날짜별 강의자료로 저절로 정리되어 금요일에 한 주 치씩 공개됩니다. 미리 공개하거나 내리기는 강사 초빙 포털의 [강의자료]에서 합니다.</p>`,
      init:s=>{const i=$('#wrFile'),z=$('#wrPick'),P=s.querySelector('.page');z.onclick=()=>i.click();i.onchange=()=>{const L=[...i.files];i.value='';pick(L)};
        ['dragenter','dragover'].forEach(k=>P.addEventListener(k,e=>{e.preventDefault();z.classList.add('on')}));P.addEventListener('dragleave',e=>{if(!P.contains(e.relatedTarget))z.classList.remove('on')});
        P.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('on');pick([...e.dataTransfer.files])});
        $('#wrBody').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$(F?'#wrGo':'#wrPick').focus()}}},
      fill:v=>{$('#wrGen').value=v.gen;$('#wrCat').value=v.cat;$('#wrTitle').value=v.title;$('#wrBody').value=v.body},
      val:()=>({gen:$('#wrGen').value,cat:$('#wrCat').value,title:$('#wrTitle').value.trim(),body:$('#wrBody').value.trim(),file:F?F.name+F.size:''}),
      need:()=>F?null:['파일을 골라 주세요','#wrPick'],
      pv:v=>fileCard({id:'',title:v.title||(F?F.name:'(제목 없음)'),cat:v.cat,name:F?F.name:'(파일 없음)',size:F?F.size:0,at:todayStr(),desc:v.body}),
      send:async v=>{FL=await api('apiSaveFile',{gen:v.gen,cat:v.cat,title:v.title,desc:v.body,name:F.name,mime:F.type},await toB64(F))},said:()=>'올렸습니다'})}});
const CATS=['강의자료','서식','안내문','기타'];

/* 아이콘 고르기: 누르면 펼침, 고르거나 바깥을 누르거나 Esc로 닫힘 */
function icons(){
  const b=$('#wrIco'),p=$('#wrIcs'),x=$('#wrIcx'),w=b.parentNode,open=on=>{p.hidden=!on;b.setAttribute('aria-expanded',on)},set=t=>{b.textContent=t;b.dispatchEvent(new Event('input',{bubbles:true}))};
  b.onclick=()=>{open(p.hidden);x.value=''};p.onclick=e=>{const c=e.target.closest('button');if(c){set(c.textContent);open(false);b.focus()}};
  x.oninput=()=>{if(x.value.trim())set(x.value.trim())};
  w.addEventListener('keydown',e=>{if(!p.hidden&&!e.isComposing&&(e.key==='Escape'||(e.key==='Enter'&&e.target===x))){e.preventDefault();open(false);b.focus()}});
  w.closest('.page').addEventListener('mousedown',e=>{if(!w.contains(e.target))open(false)});
}

document.head.insertAdjacentHTML('beforeend',`<style>
.wr-sp{flex:1}.na-t .hwhid,.na-v .hwhid,.na-pn .hwhid{background:var(--acc-t);color:var(--acc)}
.na-t{table-layout:fixed}.na-t th,.na-t td{padding:10px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.na-t .c{text-align:center}
.na-t tbody tr:not(.none){cursor:pointer}.na-t tr.pin td{background:color-mix(in srgb,var(--acc-t) 45%,transparent)}.na-t tbody tr:not(.none):hover td,.na-t tbody tr:focus-within td{background:var(--acc-t)}.na-t tr.off td:not(.mv){color:var(--muted)}
.na-t .tt button{border:0;background:none;padding:0;font-weight:600;text-align:left}.na-t .pin .tt button{font-weight:800}.na-t tr:hover .tt button{text-decoration:underline}.na-t .tt button:focus-visible{outline-offset:1px;border-radius:3px}.na-t .tt .small{margin-left:12px}
.na-t td.mv{padding-top:6px;padding-bottom:6px;overflow:visible}.na-t .mv .b2:disabled{opacity:.3;cursor:default}
.na-v{outline:0}.na-v header{padding:18px 22px 14px;border-bottom:1px solid var(--line)}.na-v h2{font-size:1.35rem;margin:0 0 6px;overflow-wrap:anywhere}.na-v header p{display:flex;flex-wrap:wrap;gap:2px 16px;margin:0;color:var(--muted);font-size:.9rem}
.na-b{padding:22px;min-height:240px;max-width:62rem;white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem;line-height:1.7}.na-b .gb{white-space:normal}.na-b .gb>:first-child{margin-top:0}.na-b .gb img{max-height:460px;width:auto}.na-b .gb .btn{width:fit-content;min-width:200px}
.na-r{padding:14px 22px;border-top:1px solid var(--line);font-size:.92rem}.na-r p{display:flex;gap:14px;margin:0}.na-r ul{display:flex;flex-wrap:wrap;gap:4px 16px;list-style:none;margin:8px 0 0}.na-r li i{font-style:normal;color:var(--muted);font-variant-numeric:tabular-nums}
.na-t .na-fn{width:22%}@media(max-width:1150px){.na-t .na-fn{display:none}}.na-b>p{margin:0 0 16px}.na-f{display:inline-flex;flex-wrap:wrap;gap:8px 16px;align-items:center;white-space:normal;padding:12px 16px;border:1px solid var(--line);border-radius:10px}
.na-pn{margin-top:12px}.na-pn button{display:flex;gap:16px;width:100%;padding:10px 22px;border:0;background:none;text-align:left}.na-pn button+button{border-top:1px solid var(--line)}.na-pn button:hover{background:var(--acc-t)}.na-pn button:focus-visible{outline-offset:-3px}.na-pn i{flex:none;font-style:normal;color:var(--muted);font-size:.9rem}.na-pn i:first-child{width:3.4em}.na-pn b{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sheet .page.wr{max-width:1240px;min-height:100%;display:flex;flex-direction:column;padding:18px 28px 0}
.wr-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}.wr-top h1{font-size:1.25rem;margin:0}
.wr-f{flex:1;display:flex;flex-direction:column;gap:14px}.wr .f{display:flex;flex-direction:column;gap:6px;min-width:0}.wr .f>span{display:flex;gap:10px;align-items:baseline;font-weight:700;font-size:.92rem}.wr .f>span small{margin-left:auto;font-weight:400;color:var(--muted);font-variant-numeric:tabular-nums}.wr .f>span small.c-no{color:var(--no);font-weight:700}
.wr-r{display:grid;grid-template-columns:120px minmax(0,1fr) auto;gap:12px;align-items:end}.wr-r.g{grid-template-columns:120px 76px minmax(0,1fr) minmax(0,1fr)}.wr-r.u{grid-template-columns:120px 130px minmax(0,1fr) minmax(0,1fr)}.wr .ck{display:flex;gap:7px;align-items:center;min-height:42px;font-weight:600;white-space:nowrap}.wr .ck input{width:18px;height:18px;accent-color:var(--acc)}
.wr .in{width:100%;height:44px;background:var(--card)}.wr .in:focus-visible{outline-width:2px;outline-offset:-1px}.wr .grow{flex:1}.wr .dtb{display:flex;gap:6px;flex-wrap:wrap}.wr .dtb [aria-pressed=true]{background:var(--acc);color:var(--on-acc)}
.wr textarea.in,.wr .wr-e{flex:1 0 auto;height:auto;min-height:300px;padding:16px 18px;font-size:1rem;line-height:1.7;resize:none;field-sizing:content}
.wr-ic{position:relative}#wrIco{font-size:1.3rem;padding:0;line-height:1}#wrIcs{position:absolute;z-index:5;top:calc(100% + 6px);left:0;width:348px;display:grid;grid-template-columns:repeat(8,1fr);gap:2px;padding:10px;background:var(--card);border:1px solid var(--line);border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.18)}#wrIcs button{border:0;background:none;border-radius:6px;font-size:1.3rem;height:38px;padding:0;line-height:1}#wrIcs button:hover{background:var(--acc-t)}#wrIcs label{grid-column:1/-1;display:flex;gap:8px;align-items:center;white-space:nowrap;font-size:.88rem;margin-top:6px}
.wr .wr-dz{flex:1;height:auto;min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:2px dashed var(--line);font-size:1.05rem;overflow-wrap:anywhere;cursor:pointer}.wr .wr-dz:hover,.wr .wr-dz.on{border-color:var(--acc);background:var(--acc-t)}.wr-nt{margin:0;line-height:1.7}
.wr-p{align-items:center;gap:8px}.wr-p>*{width:100%;max-width:390px;margin:0}.wr-p>p{text-align:center}.wr-p .ntb p{overflow-wrap:anywhere}
.wr-bar{position:sticky;bottom:0;z-index:4;display:flex;gap:12px;align-items:center;margin-top:14px;padding:12px 0;background:var(--paper);border-top:1px solid var(--line)}.wr-bar .btn{width:150px;min-height:46px;margin:0;padding:8px 12px;font-size:1rem}.wr-bar .ck{margin-right:4px}body:has(#sheet:not([hidden]) .wr-bar) .toast{bottom:88px}
</style>`);
})();
