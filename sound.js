
const $=id=>document.getElementById(id);
const freq=$('freq'),vol=$('vol'),canvas=$('wave'),ctx=canvas.getContext('2d');
const format=(v,n=2)=>v.toLocaleString('de-DE',{maximumFractionDigits:n});
const values=()=>({f:Number(freq.value),a:Number(vol.value)/100});
let audio,osc,gain,timer,playing=false,quiz=false,shown=false,pair=[],stageTimers=[],generation=0;
function line(x,y,x2,y2,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function label(s,x,y,col,align='center',bold=false){
 ctx.font=(bold?'bold ':'')+(canvas.clientWidth<500?12:14)+'px system-ui';
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,x,y);
}
function marker(x,y,u,v,col){
 line(x,y,u,v,col,2);
 const dx=y===v?0:4,dy=x===u?0:4;
 for(const [a,b] of [[x,y],[u,v]])line(a-dx,b-dy,a+dx,b+dy,col,2)
}
function draw(){
 if($('scope').hidden || $('soundLab').hidden)return;
 const {f,a}=quiz?pair[1]:values();
 const W=canvas.clientWidth,H=canvas.clientHeight,scale=Math.min(devicePixelRatio||1,3);
 canvas.width=W*scale;canvas.height=H*scale;ctx.scale(scale,scale);
 const left=W<500?35:53,width=W-left-24,mid=H/2+3,r=mid-45;
 const x=t=>left+width*t/4,y=v=>mid-r*v;
 const purple='#c3a7ff',orange='#ffb375',soft='#acbed8';
 for(let i=0;i<=16;i++){
   let t=i/4;
   line(x(t),y(1.13),x(t),y(-1.13),i%4?'#24354c':'#394c65');
   if(i%(W<540?4:2)===0)label(format(t),x(t),H-22,soft);
 }
 label('Zeit in ms',x(4),17,soft,'right');
 for(let i=-4;i<=4;i++){
   line(left,y(i/4),x(4),y(i/4),i===0?'#889ab4':'#2b3c55',i===0?1.5:1);
   if(i%2===0)label(format(i/4),left-9,y(i/4),soft,'right');
 }
 function trace(tone,color,ghost=false){
  ctx.beginPath();
  for(let k=0;k<=800;k++){
   let ms=k/200,py=y(tone.a*Math.sin(2*Math.PI*ms*tone.f/1000));
   ctx.lineTo(x(ms),py);
  }
  ctx.strokeStyle=color;ctx.lineWidth=ghost?2:3;
  ctx.setLineDash(ghost?[6,5]:[]);ctx.stroke();ctx.setLineDash([]);
  if(ghost)return;
  ctx.lineTo(x(4),mid);ctx.lineTo(left,mid);ctx.closePath();
  ctx.fillStyle='rgba(97,241,202,.065)';ctx.fill();
 }
 if(quiz)trace(pair[0],'#9daabd',true);
 trace({f,a},'#61f1ca');
 const T=1000/f,peak=x(T/4);
 if(a>0){
  const end=x(T),top=32;
  ctx.setLineDash([4,5]);
  for(let pos of [left,end])line(pos,top,pos,mid,purple);
  ctx.setLineDash([]);marker(left,top,end,top,purple);
  label('T',left+(end-left)/2,15,purple,'center',true);
  marker(peak,mid,peak,y(a),orange);
  label('A',peak+7,Math.min(mid-15,y(a)-11),orange,'left',true);
 }
 $('period').textContent=a?(1000%f?'≈ ':'')+format(T,3)+' ms':'–';
 $('count').textContent=a?format(f*.004)+(f===250?' Periode':' Perioden'):'0 Perioden';
 $('amplitude').textContent=format(a);
 canvas.setAttribute('aria-label','Sinuskurve über 4 Millisekunden. '+format(f)+' Hertz, Amplitude '+format(a));
}
function update(){
 const {f,a}=values();
 for(let el of [freq,vol])el.style.setProperty('--progress',100*(el.value-el.min)/(el.max-el.min)+'%');
 $('hz').textContent=format(f)+' Hz';$('percent').textContent=vol.value+' %';
 freq.setAttribute('aria-valuetext',format(f)+' Hertz');vol.setAttribute('aria-valuetext',vol.value+' Prozent');
 const isA=f===500&&a===1,isB=f===1000&&a===.5;
 $('a').setAttribute('aria-pressed',isA);$('b').setAttribute('aria-pressed',isB);
 $('lesson').innerHTML=!a?'Die Linie ist flach. Erhöhe die Amplitude, um wieder einen Ton zu hören.':
 isA||isB?'<strong>'+ (isA?'Ton A':'Ton B')+'</strong> · '+(isA?'Zwei volle Schwingungen in 4 ms. A ist lauter und tiefer als B.':'Vier volle Schwingungen in 4 ms. B ist höher und leiser als A.') :
 '<strong>'+format(f)+' Hz</strong> bedeutet '+format(f)+' Schwingungen pro Sekunde. Eine dauert '+(1000%f?'etwa ':'')+format(1000/f,3)+' ms.';
 draw();
 if(playing&&!quiz){sound({f,a});countdown()}
}
function sound(tone){
 const t=audio.currentTime;
 osc.frequency.setTargetAtTime(tone.f,t,.009);
 gain.gain.setTargetAtTime(tone.a*.095,t,.012)
}
function stop(){
 generation++;clearTimeout(timer);stageTimers.forEach(clearTimeout);stageTimers=[];
 if(gain){osc.frequency.cancelScheduledValues(audio.currentTime);gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(0,audio.currentTime,.009)}
 playing=false;
 $('play').classList.remove('on');$('play').lastElementChild.textContent='Ton starten';
 $('listen').classList.remove('on');$('listen').lastElementChild.textContent='Beide anhören';$('stage').textContent='';
}
function countdown(){clearTimeout(timer);timer=setTimeout(stop,12000)}
async function start(){
 if(playing){stop();return}
 let token=++generation;
 $('message').textContent='';
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   osc=audio.createOscillator();gain=audio.createGain();gain.gain.value=0;
   osc.connect(gain);gain.connect(audio.destination);osc.start()
  }
  await audio.resume();
  if(token!==generation)return;
  playing=true;
  const btn=quiz?$('listen'):$('play');btn.classList.add('on');btn.lastElementChild.textContent='Ton stoppen';
  if(!quiz){osc.frequency.setValueAtTime(values().f,audio.currentTime);sound(values());countdown();return}
  const when=audio.currentTime+.04;
  pair.forEach((tone,i)=>{
   const t=when+1.35*i;
   osc.frequency.setValueAtTime(tone.f,t);
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(.095*tone.a,t+.035);
   gain.gain.setValueAtTime(.095*tone.a,t+.92);
   gain.gain.linearRampToValueAtTime(0,t+.96);
   stageTimers.push(setTimeout(()=>$('stage').textContent='Ton '+(i+1),i*1350+40));
  });
  timer=setTimeout(stop,2400);
 }catch(e){stop();$('message').textContent='Öffne die Seite in Safari oder Chrome und tippe erneut auf Start.'}
}
function setTone(f,a){freq.value=f;vol.value=a;update()}
freq.oninput=vol.oninput=update;
$('play').onclick=$('listen').onclick=start;
$('a').onclick=()=>setTone(500,100);$('b').onclick=()=>setTone(1000,50);
$('reset').onclick=()=>{stop();setTone(500,50)};
let correct=-1;
function newPair(){
 stop();shown=false;
 const old=correct;
 correct=old<0?Math.floor(Math.random()*4):(old+1+Math.floor(Math.random()*3))%4;
 const base=[330,440,500,550][Math.floor(Math.random()*4)];
 pair=correct<2?[{f:base,a:.55},{f:base*2,a:.55}]:[{f:base,a:.2},{f:base,a:.85}];
 if(correct%2)pair.reverse();
 $('scope').hidden=true;$('next').hidden=true;$('feedback').textContent='';
 for(let b of $('answers').children)b.disabled=false;
}
function mode(test){
 stop();quiz=test;
 $('lab').setAttribute('aria-pressed',!test);$('ear').setAttribute('aria-pressed',test);
 $('panel').hidden=$('intro').hidden=test;$('quiz').hidden=!test;
 if(test)newPair();else{$('scope').hidden=false;update()}
}
$('next').onclick=newPair;
Array.from($('answers').children).forEach((el,k)=>el.onclick=()=>{
 if(shown)return;
 shown=true;stop();
 const [one,two]=pair;
 const why=correct<2?'Die Frequenz ändert sich von '+one.f+' auf '+two.f+' Hz. Die Amplitude bleibt gleich.':'Die Amplitude ändert sich von '+format(one.a)+' auf '+format(two.a)+'. Die Frequenz bleibt bei '+one.f+' Hz.';
 $('feedback').textContent=(k===correct?'Richtig! ':'Hör noch einmal hin. ')+'Ton 2 klingt '+['höher','tiefer','lauter','leiser'][correct]+'. '+why+' Die gestrichelte Kurve zeigt Ton 1, die grüne Ton 2.';
 $('scope').hidden=false;$('next').hidden=false;draw();
 for(let b of $('answers').children)b.disabled=true;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
window.addEventListener('resize',draw);
update();
