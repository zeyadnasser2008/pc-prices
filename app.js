const $=s=>document.querySelector(s);
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const fmt=n=>Number(n).toLocaleString('en-US');
const CATS={all:'الكل',gpu:'كروت الشاشة',cpu:'المعالجات',mb:'الماذربورد',ram:'الرامات',ssd:'التخزين',psu:'الباور',case:'الكيسات',cool:'التبريد'};
let data={items:[],updated:null},cat='all';
let mine=LS('mine',[]),build=LS('build',[]);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const when=iso=>new Date(iso).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'});
const days=iso=>(Date.now()-new Date(iso))/864e5;

document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
 ['a','b','c'].forEach(t=>$('#'+t).classList.toggle('hide',t!==b.dataset.t));
});

$('#chips').innerHTML=Object.entries(CATS).map(([k,v])=>`<button data-c="${k}" class="${k==='all'?'on':''}">${v}</button>`).join('');
$('#chips').onclick=e=>{const k=e.target.dataset.c;if(!k)return;cat=k;document.querySelectorAll('#chips button').forEach(x=>x.classList.toggle('on',x.dataset.c===k));renderA()};
$('#q').oninput=renderA;$('#showodd').onchange=renderA;

function renderA(){
 const q=$('#q').value.trim().toLowerCase(),odd=$('#showodd').checked;
 let L=data.items.filter(i=>(cat==='all'||i.cat===cat)&&(odd||!i.odd)&&(!q||i.name.toLowerCase().includes(q)));
 L.sort((a,b)=>a.price-b.price);
 const hidden=data.items.filter(i=>i.odd).length;
 $('#list').innerHTML=(L.slice(0,150).map(i=>`<div class="card item ${i.odd?'odd':''}"><div class="nm"><a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.name)}</a>
 <div class="meta">${i.odd?'<span class="flag">سعر غريب</span>':''}${i.inStock?'<span class="flag ok">متوفر</span>':'<span class="flag">مش متوفر</span>'} PC TECH · تحديث ${data.updated?when(data.updated):'-'}</div></div>
 <div><div class="pr">${fmt(i.price)} ج</div><button class="sm add" data-add="${esc(i.url)}">+ تجميعة</button></div></div>`).join(''))||'<div class="card upd">مفيش نتائج</div>';
 if(L.length>150)$('#list').insertAdjacentHTML('beforeend','<div class="note">بيظهر أرخص 150 بس، استخدم البحث.</div>');
 if(hidden&&!odd)$('#list').insertAdjacentHTML('afterbegin',`<div class="note">${hidden} قطعة مخفية لأن سعرها خارج المعقول.</div>`);
}
$('#list').onclick=e=>{const u=e.target.dataset.add;if(!u)return;const i=data.items.find(x=>x.url===u);
 if(i&&!build.find(b=>b.url===u)){build.push({name:i.name,price:i.price,url:u,src:'PC TECH',at:data.updated});save('build',build);renderC();e.target.textContent='اتضافت ✓'}};

function median(a){const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}
function renderB(){
 const g={};mine.forEach((e,i)=>{(g[e.name.trim().toLowerCase()]=g[e.name.trim().toLowerCase()]||{name:e.name,rows:[]}).rows.push({...e,i})});
 $('#names').innerHTML=Object.values(g).map(x=>`<option value="${esc(x.name)}">`).join('');
 const out=Object.values(g).map(gr=>{
  const med=gr.rows.length>=3?median(gr.rows.map(r=>r.price)):null;
  gr.rows.forEach(r=>r.odd=r.price<=0||(med&&(r.price<med*.5||r.price>med*2)));
  const ok=gr.rows.filter(r=>!r.odd);const best=ok.length?Math.min(...ok.map(r=>r.price)):null;
  return `<div class="card"><b>${esc(gr.name)}</b>`+gr.rows.sort((a,b)=>a.price-b.price).map(r=>`<div class="card item ${r.price===best&&!r.odd?'best':''} ${r.odd?'odd':''}" style="margin:8px 0 0"><div class="nm">${esc(r.shop||'-')}${r.odd?' <span class="flag">سعر غريب</span>':''}${r.price===best&&!r.odd?' <span class="flag ok">الأرخص</span>':''}<div class="meta">اتسجل ${when(r.at)}${days(r.at)>7?' · <span class="warn">قديم</span>':''}</div></div><div><div class="pr">${fmt(r.price)} ج</div><button class="sm add" data-b="${r.i}">+</button> <button class="sm del" data-d="${r.i}">حذف</button></div></div>`).join('')+'</div>';
 });
 $('#mlist').innerHTML=out.join('')||'<div class="card upd">لسه مفيش أسعار. اكتب أول سعر فوق.</div>';
}
$('#madd').onclick=()=>{const n=$('#mn').value.trim(),s=$('#ms').value.trim(),p=Number($('#mp').value);
 if(!n||!s||!(p>0)){alert('اكتب الاسم والمحل وسعر أكبر من صفر');return}
 mine.push({name:n,shop:s,price:p,at:new Date().toISOString()});save('mine',mine);$('#mp').value='';renderB()};
$('#mlist').onclick=e=>{const d=e.target.dataset.d,b=e.target.dataset.b;
 if(d!==undefined&&confirm('تمسح السعر ده؟')){mine.splice(+d,1);save('mine',mine);renderB()}
 if(b!==undefined){const r=mine[+b];build.push({name:r.name,price:r.price,src:r.shop,at:r.at});save('build',build);renderC();e.target.textContent='✓'}};

function renderC(){
 $('#cc').textContent=build.length?`(${build.length})`:'';
 const tot=build.reduce((s,x)=>s+x.price,0),bud=Number($('#budget').value)||0;
 $('#blist').innerHTML=build.map((x,i)=>`<div class="card item"><div class="nm">${esc(x.name)}<div class="meta">${esc(x.src)} · سعر من ${when(x.at)}</div></div><div><div class="pr">${fmt(x.price)} ج</div><button class="sm del" data-r="${i}">شيل</button></div></div>`).join('')||'<div class="card upd">ضيف قطع من التابات التانية بزرار +</div>';
 $('#sum').innerHTML=`الإجمالي: <b class="pr">${fmt(tot)} ج</b>`+(bud?`<br>${tot<=bud?`فاضل <b>${fmt(bud-tot)} ج</b> من الميزانية`:`<span class="warn">زيادة ${fmt(tot-bud)} ج عن الميزانية</span>`}`:'');
}
$('#budget').value=LS('budget','')||'';$('#budget').oninput=()=>{save('budget',$('#budget').value);renderC()};
$('#blist').onclick=e=>{const r=e.target.dataset.r;if(r!==undefined){build.splice(+r,1);save('build',build);renderC()}};

fetch('data/pctech.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{d.items=d.items.filter(i=>!i.url.includes('/ar/'));d.count=d.items.length;data=d;
 const old=d.updated&&days(d.updated)>3;
 $('#upd').innerHTML=d.updated?`أسعار PC TECH · ${d.items.length} قطعة<br>آخر تحديث: <b>${when(d.updated)}</b>${old?'<br><span class="warn">البيانات أقدم من 3 أيام، السعر الحقيقي ممكن يكون اتغير</span>':''}<div class="meta">بتتحدث تلقائي مرة كل يوم. السعر النهائي دايما على موقع المحل.</div>`:'لسه مفيش بيانات. التحديث الأول لسه ماحصلش.';
 renderA()}).catch(()=>{$('#upd').textContent='مقدرتش أحمل الأسعار. جرب تاني.';});
renderA();renderB();renderC();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
