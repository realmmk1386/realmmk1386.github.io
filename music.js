// The Spotify entries are outbound links. Only files selected on this device enter the player.
(()=>{
 const tracks=[
  ['6GVsxu61HR6tLvXYBWoyS5','High Forever Edgerunners Lo-Fi - Sped Up','Draszem','1:51'],
  ['7mykoq6R3BArsSpNDjFQTm','I Really Want to Stay at Your House','Rosa Walton, Hallie Coggins','4:07'],
  ['3wWEo3XUr7mlzjVdUndGjY','Worth It','Corbin','2:42'],
  ['2iyaHQlYrR8Eyr4wOmOT5D','In Love With Myself','Petite Meller, Kalman Chodakiewitz, Eli Shiffman','2:53'],
  ['2HQXZNYEluMRvHCNvYxnVC','Daj Mi Jeszcze Jedna Szanse','Piernikowski','4:15']
 ];
 const trigger=$('#sound'), panel=$('#sound-panel'), deck=$('#deck');
 const play=$('#playback'), next=$('#skip-track'), close=$('#stop-player'), picker=$('#audio-files');
 const status=$('#audio-status');
 const glyph=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
 $('#dismiss').innerHTML=close.innerHTML=icon('close');
 next.innerHTML=glyph('M3 4v16l13-8zM17 4h4v16h-4z');
 $('#mini-meter').append(trigger.firstElementChild.cloneNode(true));
 $('#tracks').innerHTML=tracks.map(([id,title,artist,time],i)=>
  '<a href="https://open.spotify.com/track/'+id+'" dir="ltr" lang="en" target="_blank" rel="noopener noreferrer">'+
  '<span aria-hidden="true">0'+(i+1)+'</span><div><strong>'+title+'</strong><small>'+artist+'</small></div><time>'+time+'</time>'+icon('arrow')+'</a>').join('');
 const audio=new Audio();
 let files=[],index=0,objectURL='',ctx,analyser,data,frame,last=0;
 const bars=[...document.querySelectorAll('.meter i')];
 function label(el,name){el.setAttribute('aria-label',name);el.title=name}
 function sync(){
  const stopped=audio.paused;
  label(play,stopped?tr('پخش','Play'):tr('مکث','Pause'));
  play.innerHTML=glyph(stopped?'M5 3v18l15-9z':'M4 3h6v18H4zM14 3h6v18h-6z');
  if(stopped)resetMeter();
 }
 function translate(){
  label(trigger,tr('موسیقی','Music'));
  label($('#dismiss'),tr('بستن','Close'));
  label(close,tr('توقف و بستن پخش‌کننده','Stop and close player'));
  label(next,tr('آهنگ بعدی','Next track'));
  $('#music-title').textContent=tr('انتخاب‌های من در اسپاتیفای','My Spotify picks');
  $('#select-audio span').textContent=tr('پخش فایل از دستگاه من','Play files from this device');
  $('#file-note').textContent=tr('لینک‌ها در اسپاتیفای باز می‌شن. فایل‌های شخصی فقط روی دستگاهت پخش می‌شن.','Links open in Spotify. Your own files play locally and stay on this device.');
  sync();
 }
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function toggle(open,focus=false){
  panel.hidden=!open;
  trigger.setAttribute('aria-expanded',open);
  if(focus)trigger.focus({preventScroll:true});
 }
 trigger.onclick=()=>toggle(panel.hidden);
 $('#dismiss').onclick=()=>toggle(false,true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)toggle(false,true)});
 function outside(e){if(!panel.hidden&&!trigger.contains(e.target)&&!panel.contains(e.target))toggle(false)}
 document.addEventListener('pointerdown',outside);
 document.addEventListener('focusin',outside);
 $('#tracks').onclick=e=>{
  if(e.target.closest('a')){audio.pause();toggle(false,true)}
 };
 function connect(){
  if(!ctx && window.AudioContext){
   ctx=new AudioContext();
   analyser=ctx.createAnalyser();
   analyser.fftSize=512;
   analyser.smoothingTimeConstant=.74;
   data=new Uint8Array(analyser.frequencyBinCount);
   ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination);
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
 }
 function resetMeter(){
  cancelAnimationFrame(frame);
  bars.forEach(el=>el.style.removeProperty('transform'));
 }
 function meter(now){
  if(audio.paused||document.hidden||reduceMotion.matches||!analyser)return;
  if(now-last>42){
   last=now;
   analyser.getByteFrequencyData(data);
   const bins=[1,3,6,12,24,48,96];
   bars.forEach((bar,i)=>bar.style.transform='scaleY('+(.12+.88*data[bins[i%7]]/255)+')');
  }
  frame=requestAnimationFrame(meter);
 }
 function refreshMeter(){resetMeter();meter(performance.now())}
 audio.onplaying=()=>{sync();refreshMeter()};
 audio.onpause=sync;
 audio.onwaiting=resetMeter;
 document.addEventListener('visibilitychange',refreshMeter);
 reduceMotion.addEventListener('change',refreshMeter);
 function release(){
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL='';
 }
 async function start(){
  const url=objectURL;
  try{connect()}catch{resetMeter()}
  try{await audio.play()}
  catch(e){
   if(url!==objectURL||e.name==='AbortError')return;
   $('#playing').textContent=status.textContent=tr('پخش نشد. فایل دیگری انتخاب کن.','Cannot play this file. Choose another.');
   sync();
  }
 }
 function select(i){
  release();
  index=i;
  objectURL=URL.createObjectURL(files[i]);
  audio.src=objectURL;
  $('#playing').textContent=status.textContent=files[i].name;
  next.hidden=files.length===1;
  deck.hidden=false;
  start();
 }
 picker.onchange=()=>{
  if(!picker.files.length)return;
  files=Array.from(picker.files);
  picker.value='';
  toggle(false);
  select(0);
  play.focus({preventScroll:true});
 };
 play.onclick=()=>audio.paused?start():audio.pause();
 next.onclick=()=>select((index+1)%files.length);
 audio.onended=()=>{if(index+1<files.length)select(index+1);else sync()};
 close.onclick=()=>{
  release();
  files=[];
  deck.hidden=true;
  status.textContent=$('#playing').textContent='';
  resetMeter();
  if(ctx?.state==='running')ctx.suspend().catch(()=>{})
  trigger.focus({preventScroll:true});
 };
 translate();
})();
