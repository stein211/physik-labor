'use strict';
const teal='#61f1ca', peach='#ffb375', lilac='#c3a7ff', faint='#354761', light='#c3d2e7';
const active=(button,state)=>button.setAttribute('aria-pressed',String(state));
const setText=(id,text)=>$(id).textContent=text;
const seconds=(v,n=3)=>format(v,n)+' s';
const rounded=(v,digits)=>Number(v.toFixed(digits));
function progress(el){
 el.style.setProperty('--progress',100*(el.value-el.min)/(el.max-el.min)+'%');
}
function surface(id){
 const element=$(id), w=element.clientWidth, h=element.clientHeight;
 const g=element.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
 if(element.width!==Math.round(w*dpr)||element.height!==Math.round(h*dpr)){
  element.width=Math.round(w*dpr);
  element.height=Math.round(h*dpr);
 }
 g.setTransform(dpr,0,0,dpr,0,0);
 g.clearRect(0,0,w,h);
 function stroke(points,color=faint,size=1,dash=[]){
  g.beginPath();
  points.forEach(([x,y])=>g.lineTo(x,y));
  g.lineWidth=size;g.strokeStyle=color;g.setLineDash(dash);g.stroke();g.setLineDash([]);
 }
 function dot(x,y,r=5,color=peach){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
 }
 function caption(x,y,s,color=light,align='center'){
  g.font=(w<395?'12':'14')+'px system-ui';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);
 }
 return {w,h,g,stroke,dot,caption};
}
let section='',elapsed=0,running=false,slowed=false,frameId,lastFrame;
const cm=()=>Number($('length').value);
const swingTime=()=>2*Math.PI*Math.sqrt(cm()/981);
const startAngle=()=>Number($('angle').value)*Math.PI/180;
function pauseSwing(){
 running=false;cancelAnimationFrame(frameId);
 setText('run',elapsed?'Weiter':'Loslassen');
}
function swingFrame(now){
 if(!running)return;
 elapsed+=(now-lastFrame)/1000*(slowed ? 0.25 : 1);
 lastFrame=now;
 drawSwing();
 frameId=requestAnimationFrame(swingFrame);
}
function drawSwing(){
 if(section!=='pendel')return;
 const T=swingTime(),cycles=elapsed/T,angle=startAngle();
 const displacement=moment=>-angle*Math.cos(2*Math.PI*moment/T);
 const theta=displacement(elapsed);
 const {w,h,stroke,dot,caption,g}=surface('bob');
 const radius=7+Math.sqrt(+$('mass').value/500)*8;
 const cx=w/2,cy=20,len=(h-74)*cm()/100;
 const pos=a=>[cx+len*Math.sin(a),cy+len*Math.cos(a)];
 stroke([[cx-52,cy],[cx+52,cy]],light,5);
 stroke([[cx,cy],[cx,h-31]],faint,2,[4,4]);
 stroke(Array.from({length:61},(_,i)=>pos(angle*(i/30-1))),lilac,2);
 for(const a of [-angle,angle])stroke([[cx,cy],pos(a)],'#8b83b9',1,[4,4]);
 stroke([[cx,cy],pos(theta)],light,2);
 dot(cx,cy,5,teal);
 const [x,y]=pos(theta);
 const shade=g.createRadialGradient(x-radius*.3,y-radius*.5,0,x,y,radius);
 shade.addColorStop(0,'#ffecbe');shade.addColorStop(.7,peach);shade.addColorStop(1,'#c86234');
 dot(x,y,radius,shade);
 caption(18,h-17,'links −',light,'left');caption(cx,h-17,'Mitte');caption(w-18,h-17,'+ rechts',light,'right');
 const plot=surface('motion');
 const left=41,right=plot.w-20,mid=plot.h/2-3;
 const end=Math.max(4,elapsed),begin=end-4,amplitude=angle*cm();
 const scale=(mid-37)/22;
 const point=t=>[left+(right-left)*(t-begin)/4,mid-displacement(t)*cm()*scale];
 for(let k=-20;k<=20;k+=10){
  const level=mid-k*scale;
  plot.stroke([[left,level],[right,level]],k?faint:light);
  plot.caption(left-6,level,k,light,'right');
 }
 for(let k=Math.ceil(begin);k<=end;k++){
  const px=point(k)[0];
  plot.stroke([[px,26],[px,plot.h-35]]);
  plot.caption(px,plot.h-20,k);
 }
 plot.caption(right,13,'Zeit in s',light,'right');
 plot.caption(left,13,'A = '+format(amplitude,1)+' cm',peach,'left');
 const path=(a,b)=>Array.from({length:481},(_,i)=>point(a+(b-a)*i/480));
 plot.stroke(path(begin,end),'#6b7b99',1.5,[4,5]);
 plot.stroke(path(begin,elapsed),teal,3);
 plot.dot(...point(elapsed),6);
 setText('clock',seconds(elapsed,2));
 setText('swingPeriod',seconds(T,3));
 setText('swingFreq',format(1/T,3)+' Hz');
 const phase=Math.round(cycles*4);
 const exact=Math.abs(cycles*4-phase)<.02;
 const description=exact?['Links','Mitte, nach rechts','Rechts','Mitte, nach links'][phase%4]:Math.sin(cycles*2*Math.PI)>0?'Nach rechts':'Nach links';
 const count=Math.floor(cycles+1e-8);
 setText('phase',description+' · '+count+(count===1?' volle Periode':' volle Perioden'));
 $('motion').setAttribute('aria-label','Momentane Auslenkung '+format(theta*cm())+' cm. '+description);
}
$('run').onclick=()=>{
 if(running){pauseSwing();return}
 running=true;lastFrame=performance.now();setText('run','Pause');
 frameId=requestAnimationFrame(swingFrame);
};
$('step').onclick=()=>{
 elapsed=(Math.floor(elapsed/swingTime()*4+1e-8)+1)*swingTime()/4;
 pauseSwing();drawSwing();
};
$('slow').onclick=()=>{slowed=!slowed;active($('slow'),slowed)};
$('rewind').onclick=()=>{elapsed=0;pauseSwing();drawSwing()};
const hints={
 length:'Je länger der Faden, desto länger dauert eine Periode. Vergleiche 25 und 100 cm. Bei vierfacher Länge verdoppelt sich T.',
 mass:'Die Masse verändert T im Modell nicht. Eine schwere Kugel wird stärker angezogen und ist zugleich träger. Beide Effekte gleichen sich aus.',
 angle:'Ein größerer Startwinkel vergrößert die Amplitude. Bei kleinen Winkeln bleibt T fast gleich. Im Modell ist T dafür konstant.'
};
for(const [id,unit] of [['length',' cm'],['angle','°'],['mass',' g']]){
 const el=$(id);
 const refresh=()=>{progress(el);setText(id+'Value',el.value+unit)};
 refresh();
 el.oninput=()=>{
  refresh();elapsed=0;pauseSwing();drawSwing();
  setText('finding',hints[id]);setText('savedPoint','');
  samples=[];example=false;
 };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSwing()});
$('measureThis').onclick=()=>navigate('messung');
let samples=[],N=10,example=false;
function renderMeter(){
 const T=swingTime(),err=Number($('error').value)/100;
 const total=N*T+err;
 progress($('error'));
 Array.from($('periods').children).forEach(b=>active(b,+b.textContent===N));
 setText('measurementSource','Dein Pendel mit '+cm()+' cm braucht etwa '+seconds(T,3)+' pro Periode. Verschiebe den Stoppzeitpunkt.');
 setText('delay',(err>0?'+':'')+seconds(err,2));
 setText('total',seconds(total,3));setText('reading',seconds(total/N,4));
 setText('perError',(err>0?'+':'')+seconds(err/N,4));
 setText('calculation','Teile die gestoppte Gesamtzeit durch '+N+'. Auch der Stoppfehler verteilt sich auf '+N+(N===1?' Periode.':' Perioden.'));
 setText('seriesTitle',example?'Beispiel aus der Probe':cm()+' cm · '+N+' × T');
 $('record').disabled=samples.length>=8;
 setText('record',example?'Eigene Reihe starten':samples.length>=8?'8 Werte erfasst':'Wert eintragen');
 $('points').replaceChildren(...samples.map(v=>{
  const span=document.createElement('span');span.textContent=seconds(v,4);return span;
 }));
 $('numberline').hidden=!samples.length;
 if(!samples.length){
  setText('stats','Trage deinen ersten Wert ein oder lade die drei Beispielwerte.');return;
 }
 const mean=arr=>arr.reduce((sum,n)=>sum+n,0)/arr.length;
 const average=mean(samples),distances=samples.map(v=>Math.abs(v-average));
 const largest=Math.max(...distances),mad=mean(distances);
 const {w,stroke,caption,dot}=surface('numberline');
 const span=Math.max(.02,largest*1.35);
 const scale=v=>w/2+(v-average)*(w-100)/(2*span);
 stroke([[45,80],[w-45,80]],light,2);
 stroke([[scale(average-mad),80],[scale(average+mad),80]],teal,7);
 stroke([[w/2,22],[w/2,91]],lilac,2,[4,3]);
 caption(w/2,12,'Mittelwert',lilac);
 for(let i=-1;i<=1;i++)caption(scale(average+i*span),105,seconds(average+i*span,4));
 const dots=[];
 for(const v of samples){
  const x=scale(v);let y=73;
  while(dots.some(p=>Math.abs(p.x-x)<9&&p.y===y))y-=8;
  dots.push({x,y});dot(x,y,3.8,peach);
 }
 $('stats').innerHTML='<b>Mittelwert</b> · ('+samples.map(v=>format(v,4)).join(' + ')+') s ÷ '+samples.length+' ≈ '+seconds(average,4)+
 '<p>Abstände zum Mittelwert · '+distances.map(v=>seconds(v,4)).join(' / ')+'</p>'+
 '<p>Größter Abstand · '+seconds(largest,4)+'</p><p>Mittlerer Abstand · Summe der Abstände ÷ '+samples.length+' ≈ '+seconds(mad,4)+'</p>'+
 '<p><b>T ≈ ('+format(average,example?2:4)+' ± '+format(mad,example?2:4)+') s</b> · Grün zeigt den typischen Bereich. Die äußersten Werte dürfen außerhalb liegen.</p>';
}
$('error').oninput=renderMeter;
for(const button of $('periods').children)button.onclick=()=>{
 const next=+button.textContent;
 if(next!==N||example){samples=[];example=false}
 N=next;renderMeter();
};
$('example').onclick=()=>{samples=[1.52,1.58,1.58];example=true;renderMeter()};
$('clear').onclick=()=>{samples=[];example=false;renderMeter()};
$('record').onclick=()=>{
 if(example){samples=[];example=false}
 if(samples.length<8)samples.push(rounded(swingTime()+Number($('error').value)/100/N,4));
 renderMeter();
};
const own=new Map(),table=[[15,.78],[25,1],[40,1.27],[50,1.42],[65,1.62]];
let horizontal=true,revealed=false,displayOwn=true;
$('savePoint').onclick=()=>{
 own.set(cm(),swingTime());displayOwn=true;
 setText('savedPoint',cm()+' cm · '+seconds(swingTime())+' gespeichert');
};
$('dataTable').innerHTML='<table>'+['Länge in cm','T in s'].map((title,i)=>'<tr><th>'+title+'</th>'+table.map(point=>'<td>'+format(point[i])+'</td>').join('')+'</tr>').join('')+'</table>';
const probe=$('probe');
function renderGraph(){
 progress(probe);
 const {w,h,stroke,dot,caption}=surface('plot');
 const width=w-72,base=h-46;
 const X=l=>50+width*l/100,Y=t=>base-(base-40)*t/2.2;
 for(let l=0;l<=100;l+=5){
  stroke([[X(l),Y(0)],[X(l),Y(2.2)]],l===0?light:faint);
  if(l%10===0)caption(X(l),base+14,l);
 }
 for(let i=0;i<=11;i++){
  stroke([[X(0),Y(i/5)],[X(100),Y(i/5)]],i===0?light:faint);
  caption(40,Y(i/5),format(i/5),light,'right');
 }
 caption(15,18,'Periodendauer T in s',light,'left');caption(w-10,h-9,'Fadenlänge in cm',light,'right');
 const model=l=>.201*Math.sqrt(l);
 stroke(Array.from({length:201},(_,i)=>[X(15+i/4),Y(model(15+i/4))]),teal,3);
 for(const [l,t] of table){
  const x=X(l),y=Y(t);stroke([[x-4,y-4],[x+4,y+4]],light,2);stroke([[x-4,y+4],[x+4,y-4]],light,2);
 }
 if(displayOwn)for(const [l,t] of own)dot(X(l),Y(t),5,lilac);
 const value=+probe.value,l=horizontal?value:(value/.201)**2,t=horizontal?model(l):value;
 const start=horizontal?[X(l),base]:[X(0),Y(t)];
 dot(...start);
 if(revealed){
  stroke([[X(l),base],[X(l),Y(t)],[X(0),Y(t)]],peach,2,[5,3]);
  dot(X(l),Y(t));dot(X(0),Y(t));
 }
 setText('given',horizontal?'Fadenlänge':'Periodendauer');
 setText('probeValue',format(value)+(horizontal?' cm':' s'));
 setText('result',revealed?(horizontal?'T ≈ '+seconds(t,2):'Länge ≈ '+format(l,1)+' cm'):'');
 setText('reveal',revealed?'Leseweg ausblenden':'Leseweg zeigen');
 setText('readGuide',(horizontal?'Starte unten beim orangefarbenen Punkt. Gehe nach oben zur grünen Kurve und dann nach links.':'Starte links beim orangefarbenen Punkt. Gehe nach rechts zur grünen Kurve und dann nach unten.')+' Schätze zuerst selbst. Die grüne Kurve gleicht die Messwerte näherungsweise aus.');
 setText('customPoints',own.size?'Eigene Punkte in Lila · '+Array.from(own).sort((a,b)=>a[0]-b[0]).map(([l,t])=>l+' cm / '+seconds(t)).join(' · '):'Speichere im Pendelversuch eigene Punkte zum Vergleichen.');
 active($('showPoints'),displayOwn);
 $('deletePoints').disabled=$('showPoints').disabled=!own.size;
}
function direction(first){
 horizontal=first;revealed=false;
 const [min,max,step,value]=first?[15,65,1,35]:[.78,1.62,.01,1.5];
 Object.assign(probe,{min,max,step,value});
 Array.from($('directions').children).forEach((el,i)=>active(el,first===(i===0)));
 renderGraph();
}
Array.from($('directions').children).forEach((b,i)=>b.onclick=()=>direction(i===0));
probe.oninput=renderGraph;
$('reveal').onclick=()=>{revealed=!revealed;renderGraph()};
$('showPoints').onclick=()=>{displayOwn=!displayOwn;renderGraph()};
$('deletePoints').onclick=()=>{own.clear();setText('savedPoint','');renderGraph()};
const tasks=[
 ['Zwei Gipfel liegen bei 0,5 ms und 2,5 ms. Wie groß ist T?',['2,5 ms','2 ms','3 ms'],1,'Die Zeit zwischen benachbarten Gipfeln zählt. 2,5 ms − 0,5 ms = 2 ms.'],
 ['Wie viele Sekunden sind 0,68 ms?',['0,00068 s','0,0068 s','0,068 s'],0,'Eine Millisekunde ist ein Tausendstel einer Sekunde. Teile 0,68 durch 1 000.'],
 ['Welche Periodendauer gehört zu 800 Hz?',['0,125 ms','8 ms','1,25 ms'],2,'T = 1 ÷ (800 Hz) = 0,00125 s. Multipliziere den Zahlenwert mit 1 000 für Millisekunden.'],
 ['Ton B schwingt in 4 ms viermal, A zweimal. B hat die halbe Amplitude. Wie klingt B im Modell?',['Höher und leiser','Tiefer und leiser','Höher und lauter'],0,'B schwingt öfter pro Sekunde. Die kleinere Amplitude bedeutet bei diesem Vergleich einen leiseren Ton.'],
 ['Was bedeutet 440 Hz?',['Eine Periode dauert 440 s.','440 Schwingungen pro Sekunde.','440 Schwingungen pro Minute.'],1,'Die Frequenz zählt vollständige Schwingungen je Sekunde. 880 in 2 s ergeben 440 Hz.'],
 ['Welcher Wert passt bei 35 cm zwischen 25 cm mit 1,00 s und 40 cm mit 1,27 s auf einer steigenden Kurve?',['0,90 s','1,50 s','1,19 s'],2,'Bei einer steigenden Kurve liegt T hier zwischen 1,00 s und 1,27 s. Prüfe deinen Wert immer an den Nachbarpunkten.'],
 ['Das Pendel soll in zehn Sekunden öfter schwingen. Was hilft?',['Den Faden kürzen','Eine schwerere Kugel wählen','Den Faden verlängern'],0,'Ein kürzerer Faden verkürzt T. Dadurch steigt die Frequenz. Die Masse fällt im Modell heraus.'],
 ['Wieso bleiben beim Versuch zur Fadenlänge Masse und Startwinkel gleich?',['Damit T immer gleich bleibt.','Damit nur der Einfluss der Länge untersucht wird.','Damit die Stoppuhr schneller läuft.'],1,'Ändere nur eine Größe. Dann kannst du die beobachtete Änderung dieser Größe zuordnen.'],
 ['Du stoppst nach zehn Perioden 0,20 s zu spät. Wie groß ist der Fehler pro Periode?',['0,20 s','2 s','0,02 s'],2,'Der Fehler entsteht einmal für die gesamte Reihe. Teile 0,20 s durch 10.'],
 ['Die Abstände sind 0,04 s, 0,02 s und 0,02 s. Wie groß ist der mittlere Abstand, gerundet auf Hundertstel?',['0,04 s','0,03 s','0,08 s'],1,'0,08 s ÷ 3 ergibt etwa 0,027 s. Der größte Abstand ist 0,04 s.'],
 ['Welches Merkmal zeigt einen zusammengesetzten Klang?',['Ein komplexes Muster wiederholt sich.','Eine einfache Sinuskurve.','Die Kurve verläuft völlig unregelmäßig.'],0,'Ein Klang enthält mehrere Teiltöne. Auch ein reiner Ton ist regelmäßig, hat aber eine einfache Sinuskurve.'],
 ['Eine Gitarrensaite schwingt, eine Lampe leuchtet. Welche Wege stimmen?',['Schall zum Auge, Licht zum Ohr','Licht und Schall direkt ins Gehirn','Schall zum Ohr, Licht zum Auge'],2,'Schwingungen versetzen die Luft in Bewegung. Das Ohr nimmt Schall auf, das Auge Licht. Das Gehirn verarbeitet beide Signale.']
];
let task=0,score=0,answered=false,missed=[];
function renderTask(){
 answered=false;
 const [prompt,answers,index,reason]=tasks[task];
 setText('progress','Frage '+(task+1)+' von '+tasks.length);setText('score',score+' richtig');
 setText('question',prompt);
 $('why').hidden=$('more').hidden=true;
 $('options').replaceChildren(...answers.map((answer,i)=>{
  const button=document.createElement('button');button.textContent=answer;
  button.onclick=()=>{
   if(answered)return;
   answered=true;
   const hit=i===index;
   if(hit)score++;else missed.push(task+1);
   for(const option of $('options').children)option.disabled=true;
   $('options').children[index].classList.add('right');
   if(!hit)button.classList.add('wrong');
   setText('score',score+' richtig');
   const end=task+1===tasks.length;
   let review='';
   if(end)review=missed.length?' Wiederhole die Fragen '+missed.join(', ')+'.':' Alle Aufgaben gelöst!';
   setText('why',(hit?'Richtig! ':'Schau dir die grüne Antwort an. ')+reason+review);
   setText('more',end?'Neue Runde':'Weiter');
   $('why').hidden=$('more').hidden=false;
  };
  return button;
 }));
}
$('more').onclick=()=>{
 if(++task===tasks.length){task=0;score=0;missed=[]}
 renderTask();
};
const views={pendel:'swing',messung:'meter',diagramm:'graph',lab:'soundLab',ear:'soundLab',check:'questions'};
function changeView(id){
 if(!Object.hasOwn(views,id))id='pendel';
 if(id===section)return;
 pauseSwing();stop();
 section=id;
 for(const [name,target] of Object.entries(views)){
  active($(name),id===name);
  $(target).hidden=target!==views[id];
 }
 if(id==='pendel')drawSwing();
 if(id==='messung')renderMeter();
 if(id==='diagramm')direction(horizontal);
 if(id==='lab'||id==='ear')mode(id==='ear');
}
function navigate(id){
 location.hash=id;
 changeView(id);
 window.scrollTo(0,0);
}
for(const id of Object.keys(views))$(id).onclick=()=>navigate(id);
window.addEventListener('hashchange',()=>changeView(location.hash.slice(1)));
window.addEventListener('resize',()=>{
 if(section==='pendel')drawSwing();
 if(section==='messung')renderMeter();
 if(section==='diagramm')renderGraph();
});
renderTask();
changeView(location.hash.slice(1));
