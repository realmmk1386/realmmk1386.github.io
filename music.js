(()=>{
 // Only published, same-site audio files go here, in playback order.
 const tracks=[
  {file:'audio/01.mp3',credit:'High Forever Edgerunners Lo-Fi (Sped Up) — Draszem'},
  {file:'audio/02.mp3',credit:'I Really Want to Stay at Your House — Rosa Walton, Hallie Coggins'},
  {file:'audio/03.mp3',credit:'Worth It — Corbin'},
  {file:'audio/04.mp3',credit:'In Love With Myself — Petite Meller, Kalman Chodakiewitz, Eli Shiffman'},
  {file:'audio/05.mp3',credit:'Daj Mi Jeszcze Jedna Szanse — Piernikowski'}
 ];
 if(!tracks.length)return;
 const player=document.querySelector('#music-player');
 const button=player.querySelector('#sound');
 const more=player.querySelector('#sound-more');
 const panel=player.querySelector('#sound-panel');
 const previous=panel.querySelector('#sound-prev');
 const next=panel.querySelector('#sound-next');
 const mute=panel.querySelector('#sound-mute');
 const volume=panel.querySelector('#sound-volume');
 const percent=panel.querySelector('.volume-value');
 const caption=panel.querySelector('.track-credit');
 const audio=new Audio();
 audio.preload='metadata';
 // Some mobile browsers leave media volume fixed at 1. Use a gain node there.
 try{audio.volume=.22}catch{}
 const nativeVolume=audio.volume!==1;
 let gain,lastVolume=22,closeTimer;
 volume.value=saved('music-volume')??22;
 const bars=[...button.querySelectorAll('i')];
 const ring=button.querySelector('.progress');

 const bins=[1,2,3,5,8,14,25,48,90];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let retryOnInteraction=true;
 let index=0,failures=0,frame=0,last=0,ctx,analyser,data;
 // Keep reloads in this tab independent of any other open portfolio tabs.
 const playbackKey='music-playback';
 let manuallyPaused=false,resumeAt=0,lastSave=0;
 function restorePlayback(){
  try{
   const state=JSON.parse(sessionStorage.getItem(playbackKey));
   const match=tracks.findIndex(track=>track.file===state?.file);
   if(match<0||!Number.isFinite(state.time)||state.time<0)return;
   index=match;
   resumeAt=state.time;
   manuallyPaused=state.paused===true;
  }catch{} // Storage may be disabled or contain an invalid entry.
 }
 function savePlayback(){
  lastSave=performance.now();
  const time=resumeAt||audio.currentTime;
  try{
   sessionStorage.setItem(playbackKey,JSON.stringify({file:tracks[index].file,time,paused:manuallyPaused}));
  }catch{}
 }
 function sync(){
  const playing=!audio.paused&&!audio.ended;
  const fa=document.documentElement.lang==='fa';
  const action=playing?(fa?'مکث موسیقی':'Pause music'):(fa?'پخش موسیقی':'Play music');
  button.classList.toggle('playing',playing);
  button.setAttribute('aria-label',action);
  button.setAttribute('aria-description',tracks[index].credit);
  const [title,artist]=tracks[index].credit.split(' — ');
  if(caption.firstElementChild.textContent!==title){
   caption.firstElementChild.textContent=title;
   caption.lastElementChild.textContent=artist;
  }
  const controls=fa?'کنترل‌های موسیقی':'Music controls';
  more.setAttribute('aria-label',controls);
  panel.setAttribute('aria-label',controls);
  previous.setAttribute('aria-label',fa?'آهنگ قبلی':'Previous track');
  next.setAttribute('aria-label',fa?'آهنگ بعدی':'Next track');
  volume.setAttribute('aria-label',fa?'بلندی صدا':'Music volume');
  syncVolume();
 }
 function syncVolume(){
  const value=volume.valueAsNumber;
  const fa=document.documentElement.lang==='fa';
  if(value)lastVolume=value;
  if(nativeVolume)audio.volume=value/100;
  else if(gain)gain.gain.setTargetAtTime(value/100,ctx.currentTime,.01);
  audio.muted=!value;
  mute.classList.toggle('muted',!value);
  mute.setAttribute('aria-label',value?(fa?'قطع صدا':'Mute'):(fa?'وصل صدا':'Unmute'));
  percent.textContent=value+'%';
  volume.setAttribute('aria-valuetext',fa?value+' درصد':percent.textContent);
  volume.style.setProperty('--rail','linear-gradient(to right,var(--cyan) '+value+'%,#3a485a '+value+'%)');
 }
 volume.oninput=syncVolume;
 volume.onchange=()=>save('music-volume',volume.value);
 mute.onclick=()=>{
  volume.value=volume.valueAsNumber?0:lastVolume;
  syncVolume();
  save('music-volume',volume.value);
 };
 function showPanel(open){
  clearTimeout(closeTimer);
  player.classList.toggle('open',open);
  panel.inert=!open;
  more.setAttribute('aria-expanded',String(open));
 }
 showPanel(false);
 more.onclick=()=>showPanel(panel.inert);
 player.onpointerenter=e=>{if(e.pointerType==='mouse')showPanel(true)};
 player.onpointerleave=e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&!player.querySelector(':focus-visible')){
   // Allow a diagonal path from the disc to the top row of controls.
   closeTimer=setTimeout(()=>showPanel(false),140);
  }
 };
 document.addEventListener('pointerup',e=>{
  if(e.pointerType==='mouse'&&!player.matches(':hover')&&!panel.inert)showPanel(false);
 });
 player.addEventListener('focusin',e=>{
  if(e.target===button&&button.matches(':focus-visible')&&!more.offsetWidth)showPanel(true);
 });
 player.addEventListener('focusout',e=>{
  if(!player.contains(e.relatedTarget)&&(e.relatedTarget||!player.matches(':hover')))showPanel(false);
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.inert){
   if(panel.contains(e.target))(more.offsetWidth?more:button).focus({preventScroll:true});
   showPanel(false);
  }
 });
 document.addEventListener('pointerdown',e=>{
  if(!player.contains(e.target))showPanel(false);
 });
 function stopMeter(){
  cancelAnimationFrame(frame);
  bars.forEach(bar=>bar.style.removeProperty('transform'));
 }
 function draw(now){
  if(audio.paused||document.hidden||reduced.matches||!analyser)return;
  if(now-last>42){
   last=now;
   analyser.getByteFrequencyData(data);
   bars.forEach((bar,i)=>bar.style.transform='scaleY('+(.12+.88*data[bins[i]]/255)+')');
  }
  frame=requestAnimationFrame(draw);
 }
 // Leave playback on the media element if the browser blocks Web Audio.
 async function meter(){
  stopMeter();
  if((reduced.matches&&nativeVolume)||document.hidden||audio.paused||!window.AudioContext||location.protocol==='file:')return;
  try{
   ctx??=new AudioContext();
   if(ctx.state==='suspended')await ctx.resume();
   if(document.hidden||(reduced.matches&&nativeVolume))return;
   if(ctx.state!=='running'||audio.paused)return;
   if(!analyser){
    analyser=ctx.createAnalyser();
    analyser.fftSize=512;
    data=new Uint8Array(analyser.frequencyBinCount);
    let output=ctx.destination;
    if(!nativeVolume){
     gain=ctx.createGain();
     gain.gain.value=volume.valueAsNumber/100;
     gain.connect(output);
     output=gain;
    }
    ctx.createMediaElementSource(audio).connect(analyser).connect(output);
   }
   stopMeter();
   draw(performance.now());
  }catch{stopMeter()}
 }
 function load(){
  ring.style.strokeDashoffset=100;
  audio.src=tracks[index].file;
  // Set the starting position before play(), including when autoplay is blocked.
  if(resumeAt)audio.currentTime=resumeAt;
  sync();
  if(!manuallyPaused)play();
 }
 audio.onloadedmetadata=()=>{
  if(!resumeAt)return;
  const target=resumeAt<audio.duration?resumeAt:0;
  resumeAt=0;
  if(Math.abs(audio.currentTime-target)>.25)audio.currentTime=target;
 };
 function play(){
  if(!nativeVolume&&!ctx&&window.AudioContext&&location.protocol!=='file:'){
   try{ctx=new AudioContext()}catch{}
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  const source=audio.src;
  audio.play().catch(error=>{
   if(source!==audio.src||error.name==='AbortError')return;
   if(error.name==='NotAllowedError'&&retryOnInteraction)button.classList.add('waiting');
   sync();
  });
 }
 function advance(step=1){
  resumeAt=0;
  index=(index+step+tracks.length)%tracks.length;
  load();
  savePlayback();
 }
 previous.onclick=()=>{manuallyPaused=false;advance(-1)};
 next.onclick=()=>{manuallyPaused=false;advance()};
 audio.ontimeupdate=()=>{
  if(Number.isFinite(audio.duration)&&audio.duration>0)
   ring.style.strokeDashoffset=100*(1-audio.currentTime/audio.duration);
  if(!audio.paused&&performance.now()-lastSave>=4000)savePlayback();
 };
 audio.onended=()=>advance();
 audio.onerror=()=>{
  if(++failures<tracks.length)advance();
  else{disarm();stopMeter();player.hidden=true}
 };
 audio.onplaying=()=>{disarm();failures=0;sync();meter()};
 audio.onpause=()=>{stopMeter();sync()};
 audio.onwaiting=stopMeter;
 // A wheel gesture is not always an activation. Try once, keeping the tap fallback.
 const retries=new AbortController();
 const listen=(type,handler)=>document.addEventListener(type,handler,{
  passive:true,capture:true,signal:retries.signal
 });
 function disarm(){
  retryOnInteraction=false;
  button.classList.remove('waiting');
  retries.abort();
 }
 function activate(e){
  if(!retryOnInteraction||!e.isTrusted||player.contains(e.target)||!audio.paused)return;
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  play();
 }
 listen('click',activate);
 listen('keydown',e=>{
  if(['Enter',' ','PageDown','PageUp','ArrowDown','ArrowUp','Home','End'].includes(e.key))activate(e);
 });
 let triedWheel=false,touchY;
 listen('wheel',e=>{
  if(!triedWheel&&e.deltaY&&!e.ctrlKey&&!player.contains(e.target)){
   triedWheel=true;
   activate(e);
  }
 });
 listen('touchstart',e=>{touchY=e.touches.length===1?e.touches[0].clientY:null});
 listen('touchend',e=>{
  if(touchY!=null&&!e.touches.length&&Math.abs(touchY-e.changedTouches[0].clientY)>8){
   activate(e);
  }
  touchY=null;
 });
 button.onclick=()=>{
  manuallyPaused=!audio.paused;
  if(!manuallyPaused)play();
  else{disarm();audio.pause();sync()}
  savePlayback();
 };
 window.addEventListener('pagehide',savePlayback);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)savePlayback();
  meter();
 });
 reduced.addEventListener('change',meter);
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 player.hidden=false;
 restorePlayback();
 if(manuallyPaused)disarm();
 load();
})();
