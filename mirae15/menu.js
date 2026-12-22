/* (12.22) 밤골식당 주간 식단: [식사] 끼니마다 메뉴를 붙여 보여 줌. 메뉴를 누르면 크게(식판 그림 있으면 같이) */
(()=>{
const EN={'조식':'breakfast','중식':'lunch','석식':'dinner'};
let MN=null,MNAT=0;
async function loadMenu(){if(MN&&Date.now()-MNAT<600000)return MN;try{MN=await api('apiMenu');MNAT=Date.now()}catch(e){MN=MN||{days:{}}}return MN}
const items=(d,m)=>((MN&&MN.days[d]||{})[m]||[]);
const btn=(d,m,cls)=>{const L=items(d,m);return L.length?`<button type="button" class="${cls}" data-menu="${d}|${m}" title="${esc(m)} 메뉴 크게 보기">${L.map(esc).join('<br>')}</button>`:''};
function paint(){
  if(TAB!=='meal'||!MN||!MN.days)return;
  document.querySelectorAll('.mtbl tbody tr').forEach(tr=>{tr.querySelectorAll('td.mc').forEach((td,i)=>{if(td.querySelector('.mmn'))return;const k=(td.querySelector('[data-mk]')||{}).dataset;const d=k&&k.mk?k.mk.split('|')[0]:'';if(!d)return;td.insertAdjacentHTML('beforeend',btn(d,MEALS[i],'mmn'))})});
  document.querySelectorAll('.mday').forEach(day=>{if(day.querySelector('.mmenus'))return;const c=day.querySelector('.mchips [data-mk]');if(!c)return;const d=c.dataset.mk.split('|')[0];
    if(!MEALS.some(m=>items(d,m).length))return;day.querySelector('.mchips').insertAdjacentHTML('afterend',`<div class="mmenus">${MEALS.map(m=>`<div>${btn(d,m,'mmn')}</div>`).join('')}</div>`)});
  const h=$('#pg h1');if(h&&MN.label&&!$('#pg .mnsrc'))h.insertAdjacentHTML('afterend',`<p class="small muted mnsrc">메뉴: 밤골식당 · ${esc(MN.label)}</p>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-menu]');if(!b)return;e.preventDefault();e.stopPropagation();const[d,m]=b.dataset.menu.split('|');
  const s=sheet(`<p class="org">밤골식당</p><h1>${fmtD(d)} ${esc(m)}</h1><img class="mnimg" alt="" src="${esc((MN.img||'')+d+'-'+EN[m]+'.png')}" onerror="this.remove()"><ul class="mnl">${items(d,m).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${MN.notice?`<p class="small muted">${esc(MN.notice)}</p>`:''}<button class="btn ghost" id="close">닫기</button>`);
  s.querySelector('#close').onclick=closeSheet},true);
const f=window.drawMeal;if(typeof f==='function')window.drawMeal=function(...a){const r=f.apply(this,a);paint();loadMenu().then(paint);return r};
document.head.insertAdjacentHTML('beforeend',`<style>
.mmn{display:block;width:100%;margin-top:6px;padding:0;border:0;background:none;color:var(--muted,#5b6475);font:400 .78rem/1.45 Pretendard,sans-serif;text-align:center;cursor:pointer}
.mmn:hover{color:var(--ink,#1b2333)}.mmn:focus-visible{outline:2px solid #c9a45c;outline-offset:2px}
.mtbl td.mc{width:150px;vertical-align:top}.mmenus{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mmenus .mmn{margin-top:4px;font-size:.74rem}
.mnimg{display:block;width:100%;max-width:520px;margin:8px auto 12px;border-radius:10px}.mnl{margin:0 0 14px;padding-left:20px;font-size:1.05rem;line-height:1.8}.mnsrc{margin:-6px 0 10px}
</style>`);
})();
