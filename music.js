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
 const button=document.querySelector('#sound');
 const audio=new Audio();
 audio.preload='metadata';
 audio.volume=.22;
 const bars=[...button.querySelectorAll('i')];
 const ring=button.querySelector('.progress');
 const caption=button.querySelector('.sound-caption');
 const bins=[1,2,3,5,8,14,25,48,90];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let retryOnInteraction=true;
 let index=0,failures=0,frame=0,last=0,ctx,analyser,data;
 function sync(){
  const playing=!audio.paused&&!audio.ended;
  const fa=document.documentElement.lang==='fa';
  const action=playing?(fa?'مکث موسیقی':'Pause music'):(fa?'پخش موسیقی':'Play music');
  button.classList.toggle('playing',playing);
  button.setAttribute('aria-label',action);
  button.setAttribute('aria-description',tracks[index].credit);
  caption.firstElementChild.textContent=action;
  caption.lastElementChild.textContent=tracks[index].credit;
 }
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
  if(reduced.matches||document.hidden||audio.paused||!window.AudioContext||location.protocol==='file:')return;
  try{
   ctx??=new AudioContext();
   if(ctx.state==='suspended')await ctx.resume();
   if(document.hidden||reduced.matches)return;
   if(ctx.state!=='running'||audio.paused)return;
   if(!analyser){
    analyser=ctx.createAnalyser();
    analyser.fftSize=512;
    data=new Uint8Array(analyser.frequencyBinCount);
    ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination);
   }
   stopMeter();
   draw(performance.now());
  }catch{stopMeter()}
 }
 function load(){
  ring.style.strokeDashoffset=100;
  audio.src=tracks[index].file;
  sync();
  play();
 }
 function play(){
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  const source=audio.src;
  audio.play().catch(error=>{
   if(source!==audio.src||error.name==='AbortError')return;
   if(error.name==='NotAllowedError'&&retryOnInteraction)button.classList.add('waiting');
   sync();
  });
 }
 function advance(){
  index=(index+1)%tracks.length;
  load();
 }
 audio.ontimeupdate=()=>{
  if(Number.isFinite(audio.duration)&&audio.duration>0)
   ring.style.strokeDashoffset=100*(1-audio.currentTime/audio.duration);
 };
 audio.onended=advance;
 audio.onerror=()=>{
  if(++failures<tracks.length)advance();
  else{disarm();stopMeter();button.hidden=true}
 };
 audio.onplaying=()=>{disarm();failures=0;sync();meter()};
 audio.onpause=()=>{stopMeter();sync()};
 audio.onwaiting=stopMeter;
 // Only retry a blocked start during a real activation, never after a manual pause.
 function disarm(){
  retryOnInteraction=false;
  button.classList.remove('waiting');
  document.removeEventListener('click',activate,true);
  document.removeEventListener('keydown',activate,true);
 }
 function activate(e){
  if(!retryOnInteraction||!e.isTrusted||button.contains(e.target)||!audio.paused)return;
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
  play();
 }
 document.addEventListener('click',activate,true);
 document.addEventListener('keydown',activate,true);
 button.onclick=()=>{
  if(audio.paused)play();
  else{disarm();audio.pause();sync()}
 };
 document.addEventListener('visibilitychange',meter);
 reduced.addEventListener('change',meter);
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 button.hidden=false;
 load();
})();
