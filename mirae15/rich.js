/* 서식 그대로 쓰는 본문 칸(12.29, 담당자 [안내] 글쓰기에서 씀. write.js)
   연수생이 보는 모양(index.html gmark 결과)을 그대로 띄워 그 안에 바로 쓰고, 저장할 때만 gmark 표기로 되돌림:
   ## 소제목 · - 목록 · **굵게** · [이름](https://주소) · [버튼: 이름](https://주소) · [사진:ID] · 빈 줄 = 문단 나눔
   사진·버튼은 글자가 섞이지 않게 통째로 다루는 덩어리(.we-x, data-m = 그 표기). 본문 칸 바로 아래에는 P·H3·UL·덩어리만 둠(tidy)
   window.wrRich(본문 칸, 단추 줄, 기수를 돌려주는 함수) → {set(표기), get():표기} */
(function(){
'use strict';
const one=t=>t.replace(/\u200b/g,'').replace(/\s+/g,' ').trim(),BLOCK=/^(P|DIV|BLOCKQUOTE|PRE|TABLE|THEAD|TBODY|TR|TD|TH|SECTION|ARTICLE|FIGURE)$/,LIST=/^[UO]L$/,HD=/^H[1-6]$/,Z='\u200b', /* Z = 일부러 비운 줄(gmark 는 빈 줄을 버리므로 보이지 않는 글자로 남김) */
  nm=t=>one(t).replace(/\[/g,'［').replace(/\]/g,'］'); /* 링크·버튼 이름 속 대괄호는 표기와 섞이지 않게 넓은 대괄호로 */
/* 화면 → 표기 */
function toMark(root){
  const out=[]; /* {t: p 문단 | h 소제목 | l 목록 줄 | x 사진·버튼 | z 빈 줄, s: 표기, g: 같은 목록인지} */
  const inl=(L,w)=>[...L].map(c=>{ /* w=이미 굵게 안(겹친 굵게는 한 번만 표기) */
    if(c.nodeType===3)return c.data.replace(/\u200b/g,'').replace(/[\u00a0\s]+/g,' ');
    if(c.nodeType!==1)return '';
    if(c.tagName==='BR')return '\n';
    const b=/^(B|STRONG)$/.test(c.tagName),s=inl(c.childNodes,w||b);
    if(b&&!w)return s.split('\n').map(x=>x.trim()?'**'+x+'**':x).join('\n');
    if(c.tagName==='A'&&s.trim()&&/^https:\/\/[^\s)]+$/.test(c.getAttribute('href')||''))return s.match(/^\s*/)[0]+`[${nm(s)}](${c.getAttribute('href')})`+s.match(/\s*$/)[0]; /* 이름 앞뒤 빈칸은 링크 밖에 남김 */
    return s}).join('');
  const txt=L=>inl(L).replace(/\[(?=[^\]\n]*\[[^\]\n]+\]\(https:\/\/)/g,'［'); /* 닫지 않은 '[' 뒤에 링크가 오면 그 글자까지 링크 이름으로 읽히므로 넓은 대괄호로 */
  const each=(L,t,m,g)=>txt(L).split('\n').map(one).filter(Boolean).forEach(s=>out.push({t,s:m+s,g}));
  const li=(c,g)=>{each([...c.childNodes].filter(k=>!LIST.test(k.tagName||'')),'l','- ',g);[...c.children].filter(k=>LIST.test(k.tagName)).forEach(k=>ul(k,g))};
  const ul=(c,g)=>[...c.children].forEach(k=>LIST.test(k.tagName)?ul(k,g):li(k,g));
  const walk=n=>{
    let buf=[];const flush=()=>{const s=txt(buf).split('\n').map(x=>x.trim().replace(/^(?=[-·•]\s|#{2,3}\s|\[(사진|버튼):)/,Z)).join('\n').replace(/^\n+|\n+$/g,'');buf=[];if(s)out.push({t:'p',s});return s};
    [...n.childNodes].forEach(c=>{const T=c.nodeType===1?c.tagName:'';
      if(T&&c.dataset.m){flush();out.push({t:'x',s:c.dataset.m})}
      else if(HD.test(T)){flush();each(c.childNodes,'h','## ')}
      else if(LIST.test(T)){flush();ul(c,c)}
      else if(T==='LI'){flush();li(c,n)}
      else if(BLOCK.test(T)){flush();const k=out.length;walk(c);if(T==='P'&&k===out.length)out.push({t:'z',s:Z})}
      else buf.push(c)});
    flush()};
  walk(root);
  const O=out.filter((b,i)=>b.t!=='z'||([-1,1].every(d=>{let j=i+d;while(out[j]&&out[j].t==='z')j+=d;return out[j]&&out[j].t!=='x'}))); /* 맨 앞뒤와 사진·버튼 옆의 빈 줄은 쓰는 자리일 뿐이라 버림 */
  return O.map((b,i)=>{const p=O[i-1];return (!p?'':p.t==='h'||(p.t==='l'&&b.t==='l'&&p.g===b.g)?'\n':'\n\n')+b.s}).join('');
}
/* 표기 → 화면 */
const html=m=>gmark(m).replace(/^<div class="gb">|<\/div>$/g,'').replace(/<p>\u200b<\/p>/g,'<p><br></p>');
const tool=(m,w)=>`<div class="we-x" contenteditable="false" data-m="${esc(m)}">${w}<span class="we-t"><button type="button" class="b2 mini" data-t="u">위로</button><button type="button" class="b2 mini" data-t="d">아래로</button>${/^\[버튼/.test(m)?'<button type="button" class="b2 mini" data-t="e">고치기</button>':''}<button type="button" class="b2 mini dang" data-t="x">빼기</button></span></div>`;
const btnM=(n,u)=>`[버튼: ${n}](${u})`,pic=id=>tool(`[사진:${id}]`,`<img data-gimg="${esc(id)}" alt="안내 사진">`),btn=(n,u)=>tool(btnM(n,u),`<a class="btn sm" href="${esc(u)}" tabindex="-1">${esc(n)}</a>`);
const el=(t,...c)=>{const n=document.createElement(t);n.append(...c);return n},make=h=>{const w=el('div');w.innerHTML=h;return w},line=()=>el('p',el('br'));
const isX=n=>!!n&&n.nodeType===1&&n.classList.contains('we-x'),idx=n=>[...n.parentNode.childNodes].indexOf(n),empty=n=>!one(n.textContent)&&!n.querySelector('img,.we-x'),blank=n=>n.tagName==='P'&&empty(n);
const rg=(a,i,b,j)=>{const r=document.createRange();r.setStart(a,i);if(b)r.setEnd(b,j);return r};
/* 주소 다듬기: gmark 는 https:// 만 링크로 봄 */
const url=u=>{u=u.trim().replace(/\s/g,'%20').replace(/\)/g,'%29').replace(/^https:\/\//i,'https://');if(u&&!/^[a-z][\w+.-]*:/i.test(u))u='https://'+u;return /^https:\/\/[^\s)]+\.[^\s)]+$/.test(u)?u:''};

function rich(E,T,gen){
  T.innerHTML=`${[['h','소제목'],['l','• 목록'],['b','굵게'],['a','링크'],['k','버튼'],['i','사진']].map(b=>`<button type="button" class="b2 mini" data-w="${b[0]}">${b[1]}</button>`).join('')}<input type="file" accept="image/*" multiple hidden>
   <form class="wr-lk" hidden><label>이름 <input class="in" name="n" autocomplete="off"></label><label>주소 <input class="in" name="u" placeholder="https://" autocomplete="off"></label><button class="b2 pri">넣기</button><button type="button" class="b2" data-l="rm">링크 빼기</button><button type="button" class="b2" data-l="x">취소</button></form>`;
  const F=T.querySelector('form'),file=T.querySelector('input[type=file]'),exec=(c,v)=>document.execCommand(c,false,v||null);
  let R=null,ED=null,SRC='',BASE='',hold=false,comp=false; /* R=마지막 커서 자리(다른 칸·창에 다녀와도 그 자리에 넣음), ED=고치는 링크·버튼, hold=내가 고치는 중, comp=한글 조합 중 */

  /* ----- 커서 ----- */
  const sel=()=>{const s=getSelection();return s.rangeCount&&E.contains(s.getRangeAt(0).commonAncestorContainer)?s.getRangeAt(0):null};
  /* 커서가 본문 칸·목록의 맨 끝이나 빈 줄의 <br> 뒤에 있으면 크롬이 조합 중인 한글을 놓쳐 두 번 찍음 → 글자가 들어갈 자리로 옮김 */
  const fit=(n,o)=>{while(n.nodeType===1){const a=n.childNodes[o-1],b=n.childNodes[o],c=b||a;if(n===E||n.tagName==='UL'){if(!c||isX(c))break;n=c;o=b?0:c.childNodes.length}else if(!b&&a&&a.tagName==='BR')o--;else if(!b&&a&&a.nodeType===3){n=a;o=a.length}else break}return[n,o]};
  const put=r=>{if(r.collapsed)r=rg(...fit(r.startContainer,r.startOffset));const s=getSelection();s.removeAllRanges();s.addRange(r);R=r.cloneRange()},caret=(n,end)=>{const r=document.createRange();r.selectNodeContents(n);r.collapse(!end);put(r)};
  const back=()=>{const r=sel()||(R&&E.contains(R.commonAncestorContainer)?R:null);E.focus();r?put(r):caret(E.lastElementChild||E,true);return sel()};
  const topOf=n=>{while(n&&n.parentNode!==E)n=n.parentNode;return n},lineOf=n=>{const l=(n.nodeType===1?n:n.parentNode).closest('li');return l&&E.contains(l)?l:topOf(n)};
  const up=q=>{const r=sel()||R,n=r&&r.startContainer,h=n&&(n.nodeType===1?n:n.parentNode).closest(q);return h&&h!==E&&E.contains(h)?h:null};
  /* 문단 l 안에서 커서가 있는 줄(줄바꿈으로 나눈 한 줄)의 처음과 끝 */
  const ends=(l,r)=>{const c=r.cloneRange(),B=[...l.querySelectorAll('br')].map(b=>[b.parentNode,idx(b)]);c.collapse(true);const p=B.filter(b=>c.comparePoint(b[0],b[1]+1)<=0).pop();return [p?[p[0],p[1]+1]:[l,0],B.find(b=>c.comparePoint(b[0],b[1])>=0)||[l,l.childNodes.length]]};
  /* 덩어리를 옮기는 동안 커서를 글자에 묶어 둠(글자가 없는 자리는 빈 글자로 표시) */
  const keep=f=>{const r=sel(),mk=(n,o)=>{if(n.nodeType===3)return{n,o};const m=document.createTextNode('');n.insertBefore(m,n.childNodes[o]||null);return{n:m,m:1}};if(!r){f();return}
    const b=mk(r.endContainer,r.endOffset),a=r.collapsed?b:mk(r.startContainer,r.startOffset);f();
    const at=p=>{if(!E.contains(p.n))return null;if(!p.m)return[p.n,Math.min(p.o,p.n.length)];const q=p.n.parentNode,i=idx(p.n);p.n.remove();return[q,i]},x=at(a),y=a===b?x:at(b);
    if(x&&y)put(rg(...x,...y));else if(x||y)put(rg(...(x||y)))};

  /* ----- 정리 ----- */
  const IN='p,h1,h2,h3,h4,h5,h6,ul,ol,div,blockquote,pre,table';
  const messy=()=>[...E.childNodes].some(n=>n.nodeType===3?n.data.trim():!isX(n)&&!/^(P|H3|UL)$/.test(n.tagName))||!!E.querySelector(`:scope>p :is(${IN}),:scope>h3 :is(${IN}),li :is(${IN}),ul>:not(li)`);
  /* 브라우저가 문단 속에 목록·문단을 겹쳐 넣거나, 줄을 합칠 때 글꼴·크기를 덧붙인 것을 풀어 나란히 놓음 */
  const tidy=()=>{const S=[...E.querySelectorAll('span,font,[style]')].filter(n=>!n.closest('.we-x'));if(S.length)keep(()=>S.forEach(n=>/^(SPAN|FONT)$/.test(n.tagName)?n.replaceWith(...n.childNodes):n.removeAttribute('style')));
    const A=E.querySelectorAll('a a,:is(b,strong) :is(b,strong)');if(A.length)keep(()=>A.forEach(n=>n.replaceWith(...n.childNodes)));
    if(!messy())return;
    keep(()=>{const out=[];let buf=[];const flush=t=>{if(buf.some(n=>n.nodeType!==3||n.data.trim()))out.push(el(t,...buf));buf=[]};
      const lis=(n,u)=>[...n.childNodes].forEach(c=>{if(LIST.test(c.tagName||''))lis(c,u);else if(c.tagName==='LI'){const m=el('li'),w=x=>[...x.childNodes].forEach(k=>{if(LIST.test(k.tagName||'')){if(!m.parentNode)u.append(m);lis(k,u)}else if(BLOCK.test(k.tagName||'')||HD.test(k.tagName||''))w(k);else m.append(k)});u.append(m);w(c)}else if(c.nodeType===1||c.data.trim())u.append(el('li',c))});
      const walk=(n,t)=>{[...n.childNodes].forEach(c=>{const g=c.nodeType===1?c.tagName:'';if(isX(c)){flush(t);out.push(c)}else if(LIST.test(g)||g==='LI'){flush(t);const u=el('ul');lis(g==='LI'?el('ul',c):c,u);if(u.firstChild)out.push(u)}else if(HD.test(g)){flush(t);walk(c,'h3')}else if(BLOCK.test(g)){flush(t);walk(c,t)}else buf.push(c)});flush(t)};
      walk(E,'p');E.replaceChildren(...out)})};
  /* 사진 불러오기: 못 불러온 사진을 글자 칠 때마다 서버에 다시 묻지 않게, 한 번 물어본 것은 받아 둔 것(GIMG)만 넣음 */
  const TRY=new Set(),pics=()=>{const L=[...E.querySelectorAll('img[data-gimg]:not([src])')].map(i=>i.dataset.gimg).filter(i=>GIMG[i]||!TRY.has(i));if(L.length){L.forEach(i=>TRY.add(i));loadImgs(E)}};
  /* 맨사진·맨버튼을 덩어리로 감싸고, 덩어리 앞뒤에 글을 쓸 빈 줄을 둠(이 빈 줄은 저장되지 않음) */
  const norm=()=>{E.normalize(); /* 잘게 나뉜 글자·빈 글자를 합침(빈 글자 옆에서도 한글이 겹쳐 찍힘) */
    E.querySelectorAll('img[data-gimg],a.btn').forEach(n=>{if(isX(n.closest('.we-x')))return;const x=make(n.tagName==='IMG'?pic(n.dataset.gimg):btn(one(n.textContent),n.getAttribute('href'))).firstChild,t=topOf(n);if(t===n)n.replaceWith(x);else{t.after(x);n.remove();if(empty(t))t.remove()}});
    const r=sel(),c=r&&topOf(r.startContainer),X=E.querySelectorAll(':scope>.we-x');
    X.forEach(x=>[x.previousElementSibling,x.nextElementSibling].forEach(n=>{if(n&&n!==c&&blank(n))n.remove()}));
    X.forEach(x=>{const p=x.previousElementSibling;if(!p||isX(p))x.before(line());if(!x.nextElementSibling)x.after(line())});
    E.querySelectorAll('ul').forEach(u=>{if(!u.firstElementChild)u.remove()});
    if(!E.firstElementChild)E.replaceChildren(line());
    E.querySelectorAll('p,h3,li').forEach(n=>{if(!n.textContent&&!n.querySelector('br')){const on=r&&n.contains(r.startContainer);n.replaceChildren(el('br'));if(on)put(rg(n,0))}});
    if(r&&sel()&&sel().startContainer===E){const n=E.children[Math.min(sel().startOffset,E.children.length-1)];caret(isX(n)?n.nextElementSibling:n)}
    pics()};

  /* ----- 되돌리기 -----
     브라우저 것은 사진을 넣고 빼거나 목록을 정리하면 어긋나서, 모양과 커서 자리를 그대로 찍어 두고 씀. b=고치기 전 커서, a=고친 뒤 커서 */
  let H=[],hi=0,ht='',hm=0,BC=null,mute=false;
  const path=(n,o)=>{const P=[o];while(n!==E){P.unshift(idx(n));n=n.parentNode}return P},pos=()=>{const r=sel();return r&&[path(r.startContainer,r.startOffset),path(r.endContainer,r.endOffset)]};
  const go=p=>{const f=P=>{let n=E;P.slice(0,-1).forEach(i=>{n=n.childNodes[i]||n});return[n,Math.min(P[P.length-1],n.nodeType===3?n.length:n.childNodes.length)]};if(p)put(rg(...f(p[0]),...f(p[1])));else caret(E.lastElementChild,true)};
  const snap=()=>{const h=E.cloneNode(true);h.querySelectorAll('.ybusy').forEach(n=>{n.classList.remove('ybusy');n.removeAttribute('aria-busy')});return h}; /* 처리 중 표시(busy.js)는 빼고 찍음 */
  const rec=t=>{const s={h:snap(),a:pos(),b:BC},now=Date.now();BC=null;if(t&&t===ht&&now-hm<1500&&hi&&hi===H.length-1){s.b=H[hi].b;H[hi]=s}else{H.length=hi+1;H.push(s);if(H.length>200)H.shift();hi=H.length-1}ht=t;hm=now};
  const say=()=>{mute=true;E.dispatchEvent(new Event('input',{bubbles:true}));mute=false}; /* 글자 수·임시 보관(write.js)에 알림 */
  /* 한글 조합이 끝나면 한 박자 뒤에 기록. 그 사이 되돌리기·단추를 누르면 먼저 기록함(나중에 기록하면 [다시 하기]할 것이 지워짐) */
  let ct=0;const done=()=>{ct=0;if(!comp&&document.contains(E)){after('t');say()}},settle=()=>{if(ct){clearTimeout(ct);done()}};
  const step=d=>{settle();if(toMark(H[hi].h)!==toMark(E))rec('');const j=hi+d;if(!H[j])return;const p=d<0?H[hi].b:H[j].a;hi=j;E.replaceChildren(...H[j].h.cloneNode(true).childNodes);E.focus();go(p);ht='';BC=null;pics();state();say()};
  const mark=()=>{if(!BC)BC=pos()},after=t=>{tidy();norm();rec(t);state()},op=f=>{settle();mark();hold=true;try{f()}finally{hold=false}after('');say()};

  /* ----- 고치기 ----- */
  /* 덩어리(사진·버튼·여러 줄 글)를 커서 자리에 놓음. mid=글 가운데를 갈라 그 사이에(붙여넣기), 아니면 그 줄 바로 위(줄 머리일 때)나 아래에 */
  const place=(L,mid)=>{const r=back();if(!r.collapsed)r.collapse(false);let n=r.startContainer,o=r.startOffset;const t=n===E?null:topOf(n);
    if(!t||isX(t)){const f=t?t.nextSibling:E.childNodes[o]||null;L.forEach(x=>E.insertBefore(x,f));return}
    if(!mid){const [a,z]=ends(lineOf(n),r);[n,o]=!String(rg(...a,n,o)).trim()&&String(rg(...a,...z)).trim()?a:z}
    const c=t.cloneNode(false);c.append(rg(n,o,t,t.childNodes.length).extractContents());t.after(...L,c);
    [[t,'lastChild'],[c,'firstChild']].forEach(([b,k])=>{const cut=()=>{while(b[k]&&b[k].nodeType===3&&!b[k].data)b[k].remove()};cut();if(b[k]&&(b[k].tagName==='BR'||(b.tagName==='UL'&&empty(b[k]))))b[k].remove();if(empty(b))b.remove()})};
  const insert=h=>op(()=>{const x=make(h).firstChild;place([x]);const p=line();x.after(p);caret(p);p.scrollIntoView({block:'nearest'})});
  /* 고른 줄들을 소제목(h)·목록(l)으로, 이미 그것이면 보통 글로. 문단 안의 줄바꿈도 한 줄로 셈 */
  const glue=u=>{const x=u.nextElementSibling;if(x&&x.tagName==='UL'){u.append(...x.children);x.remove()}}; /* 맞붙은 두 목록을 하나로 */
  const turn=w=>{let r=back();const S=[...E.children].filter(n=>!isX(n)&&r.intersectsNode(n)).map(n=>n.tagName==='UL'?[...n.children]:[n]);
    keep(()=>S.forEach(s=>{if(s[0].tagName==='LI')return;for(;;){const c=s[s.length-1],b=[...c.querySelectorAll('br')].find(b=>b!==c.lastChild&&(b.nextSibling||b.parentNode!==c));if(!b)return;const x=c.cloneNode(false);x.append(rg(b.parentNode,idx(b)+1,c,c.childNodes.length).extractContents());b.remove();if(!x.textContent&&!x.querySelector('br'))x.append(el('br'));c.after(x);s.push(x)}}));
    r=sel();const L=S.flatMap(s=>{const Q=s.filter(n=>r.intersectsNode(n));if(s[0].tagName!=='LI')s.reduce((p,n)=>{if(Q.includes(p)||Q.includes(n))return n;p.append(el('br'),...n.childNodes);n.remove();return p});return Q});
    if(L.length>1&&!String(rg(L[L.length-1],0,r.endContainer,r.endOffset)))L.pop(); /* 줄 끝까지 끌면 다음 줄 맨 앞에서 끝남 */
    const kind=n=>n.tagName==='LI'?'l':n.tagName==='H3'?'h':'p',to=L.every(n=>kind(n)===w)?'p':w;
    keep(()=>L.forEach(n=>{if(kind(n)===to)return;const m=el({l:'li',h:'h3',p:'p'}[to],...n.childNodes);
      if(n.tagName==='LI'){const u=n.parentNode,v=el('ul');while(n.nextSibling)v.append(n.nextSibling);n.remove();u.after(m);if(v.firstChild)m.after(v);if(!u.firstChild)u.remove()}else n.replaceWith(m);
      if(to==='l'){let u=m.previousElementSibling;if(!u||u.tagName!=='UL'){u=el('ul');m.before(u)}u.append(m);glue(u)}}))};
  /* 커서를 링크 바로 뒤에. 빈 글자를 하나 두어야 크롬에서 이어 치는 한글이 겹쳐 찍히지 않고 링크 밖에 쓰임(저장할 때 빠짐) */
  const past=a=>{const z=document.createTextNode(Z);a.after(z);put(rg(z,1))};
  const wipe=()=>{exec('delete');if(empty(E)){E.replaceChildren(line());caret(E.firstChild)}},clear=()=>{wipe();tidy();norm();const r=sel();if(r)put(r)}; /* clear = 지우고 바로 이어 쓸 수 있게 정리까지 */
  const link=(u,n)=>op(()=>{if(!back().collapsed)wipe();const a=el('a',n);a.setAttribute('href',u);sel().insertNode(a);past(a)});

  /* ----- 단추 줄 ----- */
  const state=()=>{const h=!!up('h3'),on={h,l:!!up('li'),b:!h&&document.queryCommandState('bold'),a:!!up('a')};T.querySelectorAll('button[data-w]').forEach(b=>b.setAttribute('aria-pressed',!!on[b.dataset.w]))};
  const form=(w,n)=>{const r=sel();if(r)R=r.cloneRange();ED=n||null;F.dataset.k=w;F.n.value=n?one(n.textContent):w==='a'&&R&&!R.collapsed?one(String(R)):'';F.u.value=n?n.getAttribute('href'):'';F.querySelector('.pri').textContent=n?'고치기':'넣기';F.querySelector('[data-l=rm]').hidden=!(n&&w==='a');F.hidden=false;const f=F.n.value?F.u:F.n;f.focus();f.select()};
  const close=()=>{F.hidden=true;ED=null},ask=()=>form('a',up('a'));
  T.addEventListener('mousedown',e=>{if(e.target.closest('button[data-w]'))e.preventDefault()}); /* 고른 글자가 풀리지 않게 */
  T.addEventListener('click',e=>{const b=e.target.closest('button[data-w]');if(!b)return;const w=b.dataset.w;
    if(w==='i')file.click();else if(w==='a')ask();else if(w==='k')form('k');else if(w==='b'){back();if(!up('h3')){exec('bold');state()}}else op(()=>turn(w))});
  F.onsubmit=e=>{e.preventDefault();const w=F.dataset.k,u=url(F.u.value),n=nm(F.n.value)||(w==='a'?u:''),t=ED;
    if(!u){toast('https:// 로 시작하는 주소를 적어 주세요',4000);F.u.focus();return}
    if(!n){toast('버튼에 보일 이름을 적어 주세요',4000);F.n.focus();return}
    close();
    if(t)op(()=>{back();t.textContent=n;t.setAttribute('href',u);const x=t.closest('.we-x');if(x)x.dataset.m=btnM(n,u);else past(t)});
    else if(w==='a')link(u,n);else insert(btn(n,u))};
  F.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();close();back()}};
  F.onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;const t=ED;close();back();if(b.dataset.l==='rm'&&t)op(()=>keep(()=>t.replaceWith(...t.childNodes)))};
  /* 사진 올리기(고르기·끌어다 놓기·붙여넣기) */
  const add=async L=>{for(const f of L){
    if(!/^image\//.test(f.type)){toast('사진 파일만 넣을 수 있어요',4000);continue}
    if(f.size>MAXF){toast('15MB를 넘는 사진은 넣을 수 없어요',4000);continue}
    try{const id=await api('apiGuideImgUp',{gen:gen(),name:f.name||'사진.png',mime:f.type},await toB64(f));if(!document.contains(E))return;GIMG[id]=Promise.resolve(URL.createObjectURL(f));insert(pic(id))}catch(x){toast(x.message,4000)}}};
  file.onchange=()=>{const L=[...file.files];file.value='';add(L)};

  /* ----- 본문 칸 ----- */
  /* 덩어리 단추(위로·아래로·고치기·빼기), 글 속 링크를 누르면 고치기 */
  E.addEventListener('click',e=>{const a=e.target.closest('a'),x=e.target.closest('.we-x'),b=e.target.closest('[data-t]');if(a)e.preventDefault();
    if(a&&!x){if(getSelection().isCollapsed)form('a',a);return}if(!b)return;
    const w=b.dataset.t;if(w==='e'){form('k',x.querySelector('a'));return}
    op(()=>{if(w==='x'){const n=x.nextElementSibling||x.previousElementSibling;x.remove();E.focus();caret(isX(n)?E:n)}
      else{const st=w==='u'?'previousElementSibling':'nextElementSibling';let n=x[st];while(n&&blank(n))n=n[st];if(n)w==='u'?n.before(x):n.after(x);getSelection().removeAllRanges()}});
    if(w!=='x'){x.scrollIntoView({block:'nearest'});b.focus()}});
  E.addEventListener('beforeinput',e=>{if(hold)return;const k=e.inputType;if(comp&&!e.isComposing&&!/omposition/.test(k)){comp=false;rec('t')}mark();const r=sel(),h=/^history(Un|Re)do$/.exec(k);
    if(h){e.preventDefault();step(h[1]==='Un'?-1:1);return}
    if(e.isComposing||comp||!r)return;
    if(!r.collapsed){if(/^delete/.test(k)&&k!=='deleteByCut'){e.preventDefault();op(wipe)}
      else if(/^insert(Text|Paragraph|LineBreak)$/.test(k)&&r.startContainer!==r.endContainer){e.preventDefault();op(()=>{clear();const l=lineOf(sel().startContainer);exec(k==='insertLineBreak'&&l&&l.tagName!=='P'?'insertParagraph':k,e.data)})} /* 여러 줄을 고르고 글자·엔터 */
      return}
    {const n=r.startContainer,o=r.startOffset;if(k==='deleteContentBackward'&&n.nodeType===3&&n.data[o-1]===Z)n.deleteData(o-1,1)} /* 링크 뒤에 둔 빈 글자에 지우개가 헛돌지 않게 */
    const l=lineOf(r.startContainer);if(!l||isX(l))return;const g=l.tagName,s=()=>String(rg(...ends(l,r)[0],r.startContainer,r.startOffset));
    if(k==='insertLineBreak'&&g!=='P'){e.preventDefault();exec('insertParagraph')} /* 소제목·목록 안에는 줄바꿈이 없음 */
    else if(k==='deleteContentBackward'&&g==='LI'&&!s()){e.preventDefault();op(()=>turn('l'))} /* 목록 줄 맨 앞에서 지우개 = 목록 풀기 */
    else if(k==='insertText'&&e.data===' '&&g==='P'&&/^([-·•]|##+)$/.test(s())){e.preventDefault();const w=s()[0]==='#'?'h':'l';op(()=>{rg(...ends(l,r)[0],r.startContainer,r.startOffset).deleteContents();turn(w)})}}); /* '- ' → 목록, '## ' → 소제목 */
  E.addEventListener('input',e=>{if(hold||mute||comp||e.isComposing)return;const k=e.inputType;if(/^delete/.test(k)){const u=up('ul');if(u)glue(u)}after(k==='insertText'?'t':/^deleteContent/.test(k)?'d':'');if(e.data===' ')ht=''});
  /* 한글을 조합하는 동안에는 손대지 않음. 여러 줄을 고른 채 치기 시작하면 크롬이 두 번 찍으므로 고른 것을 먼저 지우고 시작 */
  E.addEventListener('compositionstart',()=>{comp=true;mark();const r=sel();if(!r||r.startContainer===r.endContainer)return;hold=true;try{clear()}finally{hold=false}});
  E.addEventListener('compositionend',()=>{comp=false;clearTimeout(ct);ct=setTimeout(done,0)});
  E.addEventListener('keydown',e=>{if(e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){e.preventDefault();step(k==='y'||e.shiftKey?1:-1)}
    else if(e.target!==E)return;
    else if(k==='k'){e.preventDefault();ask()}
    else if(k==='i'||k==='u'||(k==='b'&&up('h3')))e.preventDefault()}); /* 저장되지 않는 꾸밈 */
  /* 붙여넣기는 글만(다른 문서의 글꼴·색은 버림). 이 칸에서 복사한 것은 소제목·목록·굵게·사진까지 그대로, 주소 하나만 붙이면 링크 */
  const MT='text/x-wrmark',copy=cut=>e=>{const r=sel();if(!r||r.collapsed)return;e.clipboardData.setData(MT,toMark(el('div',r.cloneContents())));e.clipboardData.setData('text/plain',String(getSelection()));e.preventDefault();if(cut)op(wipe)};
  E.addEventListener('copy',copy(false));E.addEventListener('cut',copy(true));
  const paste=(m,t,L)=>{const s=t.trim();if(!m&&!s){const P=L.filter(f=>/^image\//.test(f.type));if(P.length)add(P);return}
    let r=back();const lk=r.collapsed&&up('a');if(lk){const t=lk.textContent.length,h=String(rg(lk,0,r.startContainer,r.startOffset)).length;if(!h||h===t){const i=idx(lk);put(rg(lk.parentNode,h?i+1:i));r=sel()}}
    const u=!m&&/^https:\/\/\S+$/.test(s)&&url(s);if(u){link(u,r.collapsed||/\n/.test(String(r))?s:String(r));return}
    if(!m&&!/\n/.test(s)&&!(/^(##+|[-·•])\s/.test(s)&&empty(lineOf(r.startContainer)||E))){op(()=>exec('insertText',t.replace(/\n/g,'')));return}
    const L2=[...make(html(m||t)).childNodes],z=L2[L2.length-1];if(!z)return;
    op(()=>{if(!r.collapsed)wipe();
      if(L2.length===1&&z.tagName==='P'){const c=z.lastChild;const f=document.createDocumentFragment();f.append(...z.childNodes);sel().insertNode(f);put(rg(c.parentNode,idx(c)+1));return}
      const w=/^(P|H3|UL)$/.test(z.tagName)?z:line();if(w!==z)L2.push(w);place(L2,true);caret(w,true)})};
  E.addEventListener('paste',e=>{const d=e.clipboardData;if(!d)return;e.preventDefault();paste(d.getData(MT),d.getData('text/plain').replace(/\r/g,''),[...d.files])});
  E.addEventListener('dragstart',e=>e.preventDefault());E.addEventListener('dragover',e=>e.preventDefault());
  E.addEventListener('drop',e=>{e.preventDefault();const L=[...e.dataTransfer.files],t=e.dataTransfer.getData('text/plain').replace(/\r/g,''),r=document.caretRangeFromPoint&&document.caretRangeFromPoint(e.clientX,e.clientY);
    if(r&&E.contains(r.startContainer)&&!(r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentNode).closest('.we-x')){E.focus();put(r)}
    if(L.length)add(L);else if(t)paste('',t,[])});
  const watch=()=>{if(!document.contains(E)){document.removeEventListener('selectionchange',watch);return}const r=sel();if(r){R=r.cloneRange();state()}};document.addEventListener('selectionchange',watch);
  exec('defaultParagraphSeparator','p');exec('styleWithCSS','false');
  return {set:m=>{R=BC=null;E.innerHTML=html(m);norm();SRC=m;BASE=toMark(E);H=[{h:E.cloneNode(true)}];hi=0;ht=''},
    get:()=>{const g=toMark(E);return g===BASE?SRC:g}}; /* 본문을 안 고쳤으면 원래 표기 그대로 */
}
window.wrRich=rich;window.wrMark=toMark;

document.head.insertAdjacentHTML('beforeend',`<style>
.wr-e{cursor:text;overflow-wrap:anywhere}.wr-e>:first-child{margin-top:0}.wr-e img{max-height:460px;width:auto}.wr-e .btn{width:auto;min-width:200px}
.wr-lk{flex-basis:100%;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 0 2px}.wr-lk label{display:flex;gap:6px;align-items:center;font-weight:700;font-size:.9rem;white-space:nowrap;flex:1 1 220px}.wr-lk label+label{flex-grow:2}.wr .wr-lk .in{height:38px;font-weight:400;min-width:0}
.we-x{position:relative;margin:8px 0 12px;width:fit-content;max-width:100%;border-radius:10px;user-select:none}.wr-e .we-x>*{margin:0}.we-x:hover,.we-x:focus-within{outline:2px solid var(--acc);outline-offset:2px}
.we-t{position:absolute;top:6px;left:6px;display:flex;gap:4px;white-space:nowrap;opacity:0;pointer-events:none}.we-x:hover .we-t,.we-x:focus-within .we-t{opacity:1;pointer-events:auto}.we-t .b2{box-shadow:0 1px 5px rgba(0,0,0,.25)}.we-x a.btn+.we-t{top:auto;bottom:100%;left:0;padding-bottom:4px}
</style>`);
})();
