const $ = s => document.querySelector(s);
const paths = {
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
 arrow:'<path d="M5 19 19 5M5 5h14v14"/>',
 up:'<path d="M12 21V3M4 11l8-8 8 8"/>',
 design:'<path d="m3 3 15 4 3 8-6 6-8-3zM3 3l7 7m2 10 8-8"/><circle cx="11.5" cy="11.5" r="2"/>',
 code:'<path d="m6 7-5 5 5 5m12-10 5 5-5 5m-4-14-4 18"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 send:'<path d="M2 11 22 3l-4 18-7-6-4 3v-5zm5 2 9-5-5 7"/>',
 chat:'<path d="M7 5a16 16 0 0 1 10 0l1-1q4 5 4 13l-5 3-2-2H9l-2 2-5-3Q2 9 6 4z"/><circle cx="8.5" cy="12" r="1"/><circle cx="15.5" cy="12" r="1"/>'
};
function icon(k){return '<svg class="i '+k+'" viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>'}
const params=new URLSearchParams(location.search);
function saved(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
let fa=(params.get('lang')||saved('mmk-lang')||'en')!=='en';
let view=saved('mmk-view')==='list'?'list':'grid', active='all', sub='all', shown=[], labels;
const tr=(a,b)=>fa?a:b;
const dialog=$('dialog'), content=$('article');
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const gallery=$('#gallery');
const otherSwitch=$('#include-other');
let includeOther=saved('mmk-include-other')==='1';
otherSwitch.onclick=()=>{
 includeOther=!includeOther;
 save('mmk-include-other',includeOther?'1':'0');
 render();
};
// Observe only incoming cards. A card already in view never needs to fade out.
const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue;
  target.classList.remove('incoming');
  observer.unobserve(target);
 }
}) : null;
function observeCards(){
 observer?.disconnect();
 if(!observer || reduceMotion.matches)return;
 const cards=[...gallery.children];
 const below=cards.filter(card=>card.getBoundingClientRect().top>=innerHeight);
 for(const card of below){
  card.classList.add('incoming');
  observer.observe(card);
 }
}
reduceMotion.addEventListener('change',()=>{
 gallery.querySelectorAll('.incoming').forEach(card=>card.classList.remove('incoming'));
 observeCards();
});
function display(){
 const lang=tr('fa','en');
 document.documentElement.lang=lang;
 document.documentElement.dir=tr('rtl','ltr');
 $('#include-other span').textContent=tr('نمایش نمونه‌کارهای انگلیسی','Include Persian work');
 labels={design:tr('دیزاین','Design'),code:tr('وایب کد','Vibe Code'),plugin:tr('پلاگین ماینکرفت','Minecraft plugins'),web:tr('وب‌سایت','Websites'),all:tr('همه آثار','All work'),card:tr('کارت ویزیت','Business cards'),thumb:tr('تامبنیل یوتیوب','Thumbnails'),poster:tr('پوستر','Posters'),logo:tr('لوگو','Logos')};
 $('.ig').innerHTML=tr('اینستاگرام','Instagram')+icon('arrow');
 document.title=tr('نمونه‌کارها','Selected Work')+' | MMK Craft';
 $('.skip').textContent=tr('رفتن به آثار','Skip to projects');
 $('nav a').textContent=tr('نمونه‌کارها','Work');
 $('#about').textContent=tr('درباره من','About me');
 $('#lang').innerHTML=icon('globe')+'<span lang="'+tr('en','fa')+'">'+tr('English','فارسی')+'</span>';
 document.querySelectorAll('.contact').forEach(el=>el.innerHTML=tr('تماس با من','Let’s talk')+icon('arrow'));
 $('#bio').textContent=$('#about').textContent;
 $('footer a').innerHTML=tr('بازگشت به بالا','Back to top')+icon('up');
 $('h1').innerHTML=tr('نمونه‌<br><em>کارها</em>','Selected<br><em>Work</em>');
 $('.hero p').textContent=tr('طراح گرافیک و وایب‌کُدر','Graphic Designer & Vibe Coder');
 const areas=tr(['طراحی بصری','وب‌سایت','پلاگین ماینکرفت'],['Visual Design','Websites','Minecraft Plugins']);
 $('.specialties').textContent=areas.join(' • ');
 $('meta[name=description]').content=document.title+' — '+$('.hero p').textContent+' — '+areas.join(' • ');
 for(const k of ['grid','list','close']){
  const el=k==='close'?$('.close'):$('#'+k);
  el.innerHTML=icon(k);
  el.title={grid:tr('نمای شبکه‌ای','Grid view'),list:tr('نمای فهرستی','List view'),close:tr('بستن','Close')}[k];
  el.setAttribute('aria-label',el.title);
 }
 render();
}
function galleryProjects(){
 const primary=tr('fa','en'), secondary=tr('en','fa');
 const items=projects[primary].map(p=>({...p,lang:primary}));
 if(!includeOther)return items;
 // Shared artwork can have different covers and slide order in each language.
 const key=p=>[...(p.slides || [p.id])].sort().join('|');
 const existing=new Set(items.map(key));
 for(const p of projects[secondary]){
  if(existing.has(key(p)))continue;
  items.push({...p,lang:secondary});
  existing.add(key(p));
 }
 return items;
}
function category(p){
 return labels[p.type]+(p.lang===document.documentElement.lang?'':' · '+tr('انگلیسی','Persian'));
}
function render(){
 otherSwitch.setAttribute('aria-checked',includeOther);
 const data=galleryProjects();
 const group=p=>['plugin','web'].includes(p.type)?'code':'design';
 const current=data.filter(p=>active==='all'||group(p)===active);
 const types=active==='all'?[]:['all',...new Set(current.map(p=>p.type))];
 if(!types.includes(sub))sub='all';
 shown=current.filter(p=>sub==='all'||p.type===sub);
 function filters(keys,value,secondary=false){
  return keys.map(k=>'<button data-filter="'+k+'" aria-pressed="'+(value===k)+'">'+(secondary&&k==='all'?tr('همه','All'):labels[k])+'</button>').join('');
 }
 $('.bar .filters').innerHTML=filters(['all','design','code'],active);
 $('.subfilters').innerHTML=filters(types,sub,true);
 for(const k of ['grid','list'])$('#'+k).setAttribute('aria-pressed',view===k);
 $('#gallery').className=view;
 $('#gallery').innerHTML=shown.map((p,i)=>'<button class="project" data-index="'+i+'"><span class="cover '+p.type+'">'+art(p,i)+'</span><span class="caption"><span><strong lang="'+p.lang+'" dir="auto">'+p.title+'</strong><small>'+category(p)+'</small></span>'+icon('arrow')+'</span></button>').join('');
 observeCards();
 $('.sr').textContent=new Intl.NumberFormat(tr('fa','en')).format(shown.length)+tr(' پروژه',' projects');
}
function art(p,i){
 return '<img class="pic '+p.id+'" src="images/'+p.id+'.webp" loading="'+(i<3?'eager':'lazy')+'" alt="">'
}
function openModal(markup){
 content.innerHTML=markup;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function detail(i){
 const p=shown[i];
 const url=p.modrinth||(p.post?'https://www.instagram.com/p/'+p.post+'/':'');
 const linkLabel=p.modrinth?tr('مشاهده در مادرینث','View on Modrinth'):tr('مشاهده در اینستاگرام','View on Instagram');
 const options=p.slides?'<div class="slides">'+p.slides.map((id,j)=>'<button aria-pressed="'+(j===0)+'" aria-label="'+tr('تصویر ','Image ')+(j+1)+'">'+art({id},0)+'</button>').join('')+'</div>':'';
 openModal('<div class="detail"><a class="visual" href="images/'+p.id+'.webp" target="_blank" rel="noopener" aria-label="'+tr('نمایش تصویر کامل','Open full image')+'">'+art(p,0)+'</a><div class="info"><small>'+category(p)+'</small><h2 id="heading" lang="'+p.lang+'" dir="auto">'+p.title+'</h2><p lang="'+p.lang+'" dir="auto">'+p.text+'</p>'+options+
 (url?'<a class="post" target="_blank" rel="noopener noreferrer" href="'+url+'">'+linkLabel+icon('arrow')+'</a>':'')+
 (shown.length>1?'<button id="next">'+tr('پروژه بعدی','Next project')+icon('next')+'</button>':'')+'</div></div>');
 const slides=document.querySelectorAll('.slides button');
 slides.forEach((el,j)=>el.onclick=()=>{
  slides.forEach(b=>b.setAttribute('aria-pressed',b===el));
  $('.visual').href='images/'+p.slides[j]+'.webp';
  $('.visual').innerHTML=art({id:p.slides[j]},0);
 });
 if($('#next'))$('#next').onclick=()=>{detail((i+1)%shown.length);$('.close').focus()};
}
function contact(){
 openModal('<div class="info"><h2 id="heading">'+tr('تماس با من','Let’s talk')+'</h2><p>'+tr('برای سفارش طراحی یا همکاری، در تلگرام یا دیسکورد پیام بده.','Message me on Telegram or Discord about your project.')+'</p>'+
 '<a class="method" href="https://t.me/mmk_craft1386" target="_blank" rel="noopener noreferrer">'+icon('send')+'<span>'+tr('تلگرام','Telegram')+'<bdi dir="ltr">@mmk_craft1386</bdi></span>'+icon('arrow')+'</a>'+
 '<button class="method" id="copy">'+icon('chat')+'<span>'+tr('دیسکورد','Discord')+'<bdi dir="ltr">mmk1386</bdi></span>'+icon('copy')+'</button><div id="feedback" role="status">'+tr('برای کپی آیدی دیسکورد روی آن بزن.','Click the Discord ID to copy it.')+'</div></div>');
 $('#copy').onclick=async()=>{
  let ok=false;
  try{await navigator.clipboard.writeText('mmk1386');ok=true}
  catch{const r=document.createRange();r.selectNodeContents($('#copy bdi'));const s=getSelection();s.removeAllRanges();s.addRange(r);ok=document.execCommand('copy')}
  if($('#feedback'))$('#feedback').textContent=ok?tr('آیدی دیسکورد کپی شد.','Discord ID copied.'):tr('آیدی را انتخاب و کپی کن.','Select the ID and copy it.');
 };
}
$('#bio').onclick=$('#about').onclick=()=>{
 openModal('<div class="info"><h2 id="heading">'+tr('درباره من','About me')+'</h2><p>'+tr('من MMK هستم. برای برندها لوگو و کارت ویزیت طراحی می‌کنم، برای یوتیوب تامبنیل می‌سازم و با کدنویسی روی وب‌سایت‌ها و پلاگین‌های ماینکرفت کار می‌کنم.','I’m MMK. I design logos and business cards for brands, make YouTube thumbnails, and build websites and Minecraft plugins.')+'</p><button class="dark">'+$('.contact').innerHTML+'</button></div>');
 $('article button').onclick=contact;
};
function switchLanguage(){
 fa=!fa;
 const lang=tr('fa','en');save('mmk-lang',lang);
 const url=new URL(location.href);url.searchParams.set('lang',lang);
 try{history.replaceState(null,'',url)}catch{}
 display();
}
$('#lang').onclick=()=>{
 if(reduceMotion.matches || !document.startViewTransition){
  switchLanguage();
  return;
 }
 document.startViewTransition(switchLanguage);
};
document.querySelectorAll('.contact').forEach(el=>el.onclick=contact);
for(const row of document.querySelectorAll('.filters')){
 row.onclick=e=>{
  const key=e.target.dataset.filter;
  if(!key)return;
  if(row.classList.contains('subfilters'))sub=key;
  else {active=key;sub='all'}
  render();
  row.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
}
for(const k of ['grid','list'])$('#'+k).onclick=()=>{view=k;save('mmk-view',k);render()};
$('#gallery').onclick=e=>{const item=e.target.closest('.project');if(item)detail(Number(item.dataset.index))};
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
display();
