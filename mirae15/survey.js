/* (12.22) 주간 설문: 설문 시스템(연수 사후설문)이 토요일마다 만든 '[미래인재 성장과정 N기] ○주차 주간 설문' 중 진행 중인 것을
   첫 화면·[과제]에 보여 주고, 안 열어 본 설문은 [과제] 숫자·앱 아이콘 숫자에 더한다 */
(()=>{
const SVY_API='https://script.google.com/macros/s/AKfycbyUUAH8jsoHkZlngyhJ6pab1aRJy3X7qi1H0665IOJNG7RxVgA21-v33suYtOqjMyGo3Q/exec';
const SVY_PAGE='https://ttorwai-stack.github.io/yeonsu-survey/?s=';
const COURSE='미래인재 성장과정';
let SV=null,SVAT=0,SVGEN='';
const seen=id=>{try{return !!localStorage.getItem('svy_seen_'+id)}catch(e){return false}};
const markSeen=id=>{try{localStorage.setItem('svy_seen_'+id,'1')}catch(e){}};
const gen=()=>(typeof HOME!=='undefined'&&HOME&&HOME.gen)||'';
async function loadSv(force){
  const g=gen();if(!g)return [];
  if(SV&&SVGEN===g&&!force&&Date.now()-SVAT<300000)return SV;
  try{const r=await fetch(SVY_API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action:'listOpenSurveys',args:[]}),ybg:true}).then(x=>x.json());
    if(!r.ok)throw new Error(r.error);SV=(r.data||[]).filter(s=>s.course===COURSE&&s.cohort===g);SVAT=Date.now();SVGEN=g}catch(e){SV=SV||[]}
  return SV;
}
const card=s=>`<div class="card fl svy"><div><b>${esc(s.title.replace(/^\[[^\]]*\]\s*/,''))}</b>${seen(s.id)?'':'<span class="tag new">새 설문</span>'}<br><span class="small muted">무기명 · 약 1분</span></div><a class="b2" href="${SVY_PAGE+encodeURIComponent(s.id)}" target="_blank" rel="noopener" data-svy="${esc(s.id)}">응답하기</a></div>`;
function paintHome(){
  if(!SV||!SV.length||TAB!=='home')return;const col=document.querySelectorAll('#pg .hgrid .hcol')[1];if(!col||col.querySelector('.svybx'))return;
  col.insertAdjacentHTML('afterbegin',`<section class="bx svybx"><h2>🗳️ 설문</h2>${SV.map(card).join('')}</section>`);
}
function paintHw(){
  if(!SV||!SV.length||TAB!=='hw')return;const h=$('#pg h1');if(!h||$('#pg .svybx'))return;
  h.insertAdjacentHTML('afterend',`<section class="svybx"><h2>🗳️ 진행 중인 설문</h2>${SV.map(card).join('')}</section>`);
}
const unseen=()=>(SV||[]).filter(s=>!seen(s.id)).length;
const baseBadges=window.stuBadges;
window.stuBadges=function(){
  baseBadges&&baseBadges();
  const n=unseen();if(!n||!(ME&&ME.st&&HOME))return;
  const hw=(HOME.hwTodo||[]).length,nt=(HOME.notices||[]).filter(x=>x.read===false).length;
  document.querySelectorAll('#tbm [data-t=hw]').forEach(b=>{let s=b.querySelector('.nb');if(!s){s=document.createElement('span');s.className='nb';(b.querySelector('i')||b).appendChild(s)}s.textContent=hw+n});
  if(navigator.setAppBadge){try{navigator.setAppBadge(nt+hw+n)}catch(e){}}
};
document.addEventListener('click',e=>{const a=e.target.closest('[data-svy]');if(!a)return;markSeen(a.dataset.svy);const t=a.closest('.svy');if(t){const n=t.querySelector('.tag.new');if(n)n.remove()}stuBadges()});
const wrap=(n,after)=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(...a){const r=f.apply(this,a);if(r&&r.then)return r.then(v=>{after();return v});after();return r}};
const refresh=()=>loadSv().then(()=>{paintHome();paintHw();stuBadges()});
wrap('renderHome',()=>{paintHome();refresh()});
wrap('renderHw',()=>{paintHw();refresh()});
document.head.insertAdjacentHTML('beforeend',`<style>.svybx .tag.new{margin-left:6px}.svybx a.b2{text-decoration:none;display:inline-flex;align-items:center}.svybx>h2{margin:14px 0 8px}#pg>.svybx{margin-bottom:6px}</style>`);
if(typeof HOME!=='undefined'&&HOME&&!$('#stu').hidden)refresh();
})();
