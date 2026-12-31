(()=>{
 // Only published, same-site audio files go here, in playback order.
 const tracks=[];
 if(!tracks.length)return;
 const button=document.querySelector('#sound');
 const audio=new Audio();
 audio.volume=.22;
 const bars=[...button.querySelectorAll('i')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,failures=0,frame=0,last=0,ctx,analyser,data;
 function sync(){
  const playing=!audio.paused&&!audio.ended;
  const fa=document.documentElement.lang==='fa';
  const action=playing?(fa?'مکث موسیقی':'Pause music'):(fa?'پخش موسیقی':'Play music');
  button.classList.toggle('playing',playing);
  button.setAttribute('aria-label',action);
  button.title=action+' · '+tracks[index].credit;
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
   bars.forEach((bar,i)=>bar.style.transform='scaleY('+(.12+.88*data[1<<i]/255)+')');
  }
  frame=requestAnimationFrame(draw);
 }
 // Leave playback on the media element if the browser blocks Web Audio.
 async function meter(){
  stopMeter();
  if(reduced.matches||document.hidden||audio.paused||!window.AudioContext)return;
  try{
   ctx??=new AudioContext();
   if(ctx.state==='suspended')await ctx.resume();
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
  audio.src=tracks[index].file;
  sync();
  play();
 }
 function play(){
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  audio.play().catch(sync);
 }
 function advance(){
  index=(index+1)%tracks.length;
  load();
 }
 audio.onended=advance;
 audio.onerror=()=>{
  if(++failures<tracks.length)advance();
  else{stopMeter();button.hidden=true}
 };
 audio.onplaying=()=>{failures=0;sync();meter()};
 audio.onpause=()=>{stopMeter();sync()};
 audio.onwaiting=stopMeter;
 button.onclick=()=>{
  if(audio.paused)play();
  else audio.pause();
 };
 document.addEventListener('visibilitychange',meter);
 reduced.addEventListener('change',meter);
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 button.hidden=false;
 load();
})();
