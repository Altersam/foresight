/* This sequence follows the native document scroll. No wheel or touch capture. */
(()=>{
'use strict';
const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const story=one('.journey'),pin=one('.pinboard'),deck=one('.passage'),spacer=one('.distance');
const scenes=all('.scene'),buttons=all('.track button'),bar=one('.scene-ui'),next=one('.forward');
const band=one('.lesson-film'),windowEl=one('.lesson-window'),studio=one('.studio');
const flight=one('.flight'),crossing=one('.crossing'),hint=one('.dive');
const sat=x=>Math.min(1,Math.max(0,x));
const ramp=(x,a,b)=>sat((x-a)/(b-a));
const smooth=x=>x*x*(3-2*x);
const fade=(x,a,b)=>smooth(ramp(x,a,b));
const mix=(a,b,t)=>a+(b-a)*t;
const set=(el,key,val)=>{if(el.style[key]!==val)el.style[key]=val};
const opacity=(el,x)=>set(el,'opacity',String(Math.round(x*1000)/1000));
const move=(el,x,y,z=1)=>set(el,'transform','translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+z.toFixed(4)+')');
let running=false,queued=0,dirty=true,parked=false,step=-1;
let W,H,viewHeight,start,run,ox,oy,lastState=-2;
const palette=['#42f4d5','#ffc16d','#c5b2ff'];
const points=[.75,1.75,2.77];
const clips=all('.footage');
const groups=[deck,windowEl,studio];
const controls=groups.map(g=>g.querySelector('.hold'));
const holds=[false,false,false];
const blocked=new Set();
let featured=-1,visible=[false,false,false];
const figures=scenes.map(el=>({
 el, caption:el.querySelector('.caption'),
 lines:[...el.querySelectorAll('.scene-label,h2 span,h2 em,p')],
 media:el.querySelector('.footage-layer')
}));
/* Keep the same poster over the decoder until it has a frame to show.
   Remove it after the first dissolve so subsequent visits resume in place. */
function loadClip(v){
 const still=new Image();
 still.alt='';still.className='film-still';still.src=v.poster;
 v.after(still);
 const reveal=()=>{
   still.style.opacity='0';
   setTimeout(()=>still.remove(),520);
 };
 v.addEventListener('playing',()=>{
   if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(reveal);
   else requestAnimationFrame(reveal);
 },{once:true});
 v.muted=true;v.defaultMuted=true;v.src=v.dataset.src;
}
function syncClips(){
 const visiblePage=!document.hidden&&running;
 const selected=[featured,3,4];
 const current=selected.filter((n,j)=>n>=0&&visible[j]&&!holds[j]&&!blocked.has(n));
 controls.forEach((b,j)=>label(b,holds[j]||blocked.has(selected[j]),'Воспроизвести видео','Приостановить видео'));
 clips.forEach((v,n)=>{
   if(!visiblePage||!current.includes(n)){if(!v.paused)v.pause();return}
   if(!v.hasAttribute('src'))loadClip(v);
   if(v.paused)v.play().catch(err=>{
     if(err.name==='NotAllowedError'){blocked.add(n);syncClips()}
   });
 });
}
controls.forEach((b,j)=>b.addEventListener('click',()=>{
 const index=[featured,3,4][j];
 if(blocked.has(index)){blocked.delete(index);holds[j]=false}
 else holds[j]=!holds[j];
 syncClips();
}));
document.addEventListener('visibilitychange',syncClips);
function scrollToPart(i){
 window.scrollTo({top:start+run*points[i]/3,behavior:reduced.matches?'instant':'smooth'});
}
hint.onclick=()=>scrollToPart(0);
buttons.forEach((b,i)=>b.onclick=()=>scrollToPart(i));
next.onclick=()=>{if(step<2)scrollToPart(step+1);else one('.jump-program').click()};

/* A folded paper plane model. Banking and lighting follow the tangent of the flight path. */
const pi=Math.PI;
function bezier(path,t){
 const a=1-t;
 const d=k=>a*a*a*path[k]+3*a*a*t*path[k+2]+3*a*t*t*path[k+4]+t*t*t*path[k+6];
 return [d(0),d(1)];
}
const touch=matchMedia("(pointer:coarse)");
function resizeBuffer(canvas,buffer){
 const w=canvas.offsetWidth,h=canvas.offsetHeight;
 if(!w||!h)return;
 if(buffer&&buffer.w===w&&buffer.h===h)return buffer;
 const scale=Math.min(touch.matches?1.18:1.55,devicePixelRatio,(touch.matches?1120:1680)/Math.max(w,h));
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 const ctx=canvas.getContext('2d');
 ctx.setTransform(scale,0,0,scale,0,0);
 return {ctx,w,h};
}
let sky,lower;
function glow(ctx,x,y,r,color,level){
 const light=ctx.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,'#ffffff');light.addColorStop(.09,color+'c2');
 light.addColorStop(.35,color+'43');light.addColorStop(1,color+'00');
 ctx.save();ctx.globalAlpha*=level;ctx.fillStyle=light;
 ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}
function plane(ctx,x,y,len,angle,roll,yaw){
 const sin=Math.sin(roll),cos=Math.cos(roll);
 const verts=[[.62,0,0],[-.49,-.43,.045],[-.49,.43,.045],[-.27,-.052,0],[-.27,.052,0],[-.36,0,-.21],[-.22,0,-.02],[-.37,-.245,.03],[-.37,.245,.03]];
 const v=verts.map(([a,b,c])=>{
   const z=b*sin+c*cos,depth=z*Math.cos(yaw)-a*Math.sin(yaw);
   const perspective=len/(1-depth*.48);
   return [(a*Math.cos(yaw)+z*Math.sin(yaw))*perspective,(b*cos-c*sin)*perspective,depth];
 });
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const face=(ids,gradient,alpha=1,edged=true)=>{
   const p=v[ids[0]],q=v[ids[1]];
   ctx.beginPath();ctx.moveTo(p[0],p[1]);
   for(const i of ids.slice(1))ctx.lineTo(v[i][0],v[i][1]);
   ctx.closePath();
   const g=ctx.createLinearGradient(p[0],p[1],q[0],q[1]);
   gradient.forEach((color,i)=>g.addColorStop(i/(gradient.length-1),color));
   ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=g;ctx.fill();
   if(edged){ctx.lineJoin='round';ctx.lineWidth=Math.max(.85,len*.0065);ctx.strokeStyle='#cfffff';ctx.shadowBlur=len*.042;ctx.shadowColor='#04ffff';ctx.stroke()}
   ctx.restore();
 };
 const faces=[
  [[0,3,5],['#dbfff9','#76ddec','#0356ae','#00305b']],
  [[0,5,4],['#fbe7a7','#ffab52','#a55014','#038896']],
  [[0,3,4],['#ffffff','#67f6f7','#007ebd','#8affff']],
  [[0,1,3],['#ecffff','#74fff5','#12bcc6','#0c78a9','#68ede5']],
  [[0,2,4],['#ffffff','#24fffa','#00a6be','#005695','#06ded2']]
 ];
 const depth=f=>f[0].reduce((sum,i)=>sum+v[i][2],0);
 faces.sort((a,b)=>depth(a)-depth(b));
 for(const [ids,colors] of faces){
   face(ids,colors);
   if(ids[1]===1||ids[1]===2){
     const u=ids[1]===1?7:8;
     face([0,u,ids[2]],['#ffffff','#1feeff','#003d7a80'],.64,false);
     face([ids[1],u,ids[2]],['#e1fff3','#02e0ef33'],.66,false);
   }
 }
 glow(ctx,v[0][0],v[0][1],len*.27,'#30fcef',.96);
 ctx.restore();
}
function fly(box,track,t,scale,bank){
 if(t<=0||t>=1)return;
 const {ctx,w,h}=box;
 const peak=Math.sin(t*pi);
 const [x,y]=bezier(track,t),[x2,y2]=bezier(track,t+.002);
 const heading=Math.atan2(y2-y,x2-x);
 ctx.save();
 ctx.globalAlpha=Math.min(1,peak*6);
 ctx.globalCompositeOperation='lighter';
 const colors=['#08dafe','#bfffff','#1ffed6','#ffab46','#09a0ff'];
 for(let n=0;n<colors.length;n++){
   const off=n-2,from=Math.max(0,t-.38+.025*n);
   const [u,v]=bezier(track,from);
   const g=ctx.createLinearGradient(u,v,x,y);
   g.addColorStop(0,colors[n]+'00');g.addColorStop(.68,colors[n]+'a8');g.addColorStop(1,colors[n]);
   ctx.strokeStyle=g;ctx.lineWidth=off===0?2.3:1.15;
   ctx.shadowBlur=touch.matches?3:7;ctx.shadowColor=colors[n];
   ctx.beginPath();
   for(let j=0;j<=32;j++){
     const s=j/32,[a,b]=bezier(track,mix(from,t,s));
     ctx.lineTo(a+off*scale*.04*(1-s),b+off*scale*.088*(1-s));
   }ctx.stroke();
 }
 ctx.shadowBlur=0;glow(ctx,x,y,scale*.86,'#20cee6',.4);
 ctx.globalCompositeOperation='source-over';
 plane(ctx,x,y,scale*(.18+peak*.84),heading,bank+.44*Math.sin(2*pi*t-.7),-.48+.79*t);
 ctx.restore();
}
/* The first window grows from the bright point on the spine of the book. */
function portal(box,p){
 const {ctx,w,h}=box;
 ctx.clearRect(0,0,w,h);
 const r=fade(p,.105,.62)*Math.hypot(Math.max(ox,w-ox),Math.max(oy,h-oy));
 if(p>0&&p<.62){
   ctx.save();ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=Math.sin(pi*sat(p/.62));
   glow(ctx,ox,oy,Math.min(w,h)*.42,'#ffb446',.85);
   for(let j=0;j<7;j++){
     const a=j*1.092+p*3;
     ctx.lineWidth=j===0?2.5:1.1;
     ctx.strokeStyle=['#a8fff7','#fbdd93','#36efef','#42cbfa'][j%4];
     ctx.shadowBlur=touch.matches?0:10;ctx.shadowColor=ctx.strokeStyle;
     ctx.beginPath();ctx.arc(ox,oy,Math.max(1,r+(j%2?-1:1)*j*4),a,a+(j===0?pi*2:1.43+j*.084));
     ctx.stroke();
   }
   ctx.restore();
   fly(box,[ox,oy,ox-w*.03,oy-h*.34,w*.3,h*.04,-w*.22,h*.3],ramp(p,.008,.61),Math.min(w*.37,h*.33),.62);
 }
 return r;
}
function seam(box,t,opening){
 if(t<=0||t>=1)return;
 const {ctx,w,h}=box;
 ctx.save();ctx.globalAlpha=Math.sin(pi*t)*.95;ctx.globalCompositeOperation='lighter';
 const edge=(x,y,x2,y2,color,width=2)=>{
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=touch.matches?0:10;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
 };
 if(opening){
   for(const side of [-1,1]){
     const y=h*(.5+side*t*.5);
     edge(0,y,w,y,'#b3a5ff',2.4);
     edge(0,y+side*7,w,y+side*7,'#78efef',1);
     glow(ctx,w*(side>0?t:1-t),y,85,'#d7c8ff',1);
   }
 }else{
   const a=w*(1-t*1.24),b=a+.24*w;
   edge(a,0,b,h,'#ffbe53',3);
   edge(a-6,0,b-6,h,'#ffeecc',1);
   edge(a-28,0,b-28,h,'#ff9249',1);
   glow(ctx,a+(b-a)*t,t*h,Math.min(w,h)*.22,'#ffae43',.92);
 }
 ctx.restore();
}

function drawChapter(p){
 const radius=portal(sky,p);
 const swipe=fade(p,1,1.49),split=fade(p,2,2.49);
 const shown=p>.105;
 if(p>=1&&p<=1.5)seam(sky,swipe,false);
 if(p>=2&&p<=2.5)seam(sky,split,true);
 set(deck,'visibility',shown?'visible':'hidden');
 opacity(cover,1-fade(p,.115,.61));
 move(cover,0,-fade(p,0,.57)*viewHeight*.045);
 const scene=p>=2.25?2:p>=1.245?1:0;
 const interacting=p>=.39;
 if(deck.inert===interacting){
   deck.inert=!interacting;cover.inert=interacting;
   deck.classList.toggle('engaged',interacting);
   if(interacting)toggle(false);
 }
 opacity(bar,fade(p,.35,.59));
 if(step!==scene){
   step=scene;
   deck.style.setProperty('--accent',palette[scene]);
   one('.index b').textContent='0'+(scene+1);
   next.setAttribute('aria-label',scene<2?'Следующий анонс':'К программе');
   buttons.forEach((b,j)=>b.setAttribute('aria-current',String(j===step)));
 }
 for(let i=0;i<3;i++){
   const {el,caption,lines,media}=figures[i];
   const draw=p>[.105,1,2][i]&&p<[1.49,2.49,4][i];
   set(el,'visibility',draw?'visible':'hidden');
   const hidden=!interacting||i!==scene;
   if(el.getAttribute('aria-hidden')!==String(hidden))el.setAttribute('aria-hidden',String(hidden));
   if(!draw)continue;
   if(i===0)set(el,'clipPath',p>=.62?'none':'circle('+radius.toFixed(2)+'px at '+ox.toFixed(1)+'px '+oy.toFixed(1)+'px)');
   if(i===1){
     const x=100-swipe*124;
     set(el,'clipPath',swipe===1?'none':'polygon('+x+'% 0,100% 0,100% 100%,'+(x+24)+'% 100%)');
   }
   if(i===2)set(el,'clipPath',split===1?'none':'inset('+(50-split*50)+'% 0%)');
   const total=ramp(p,i,i+1.32);
   move(media,0,H*(.032-.062*total),1.115-.055*total);
   const exit=i===2?0:fade(p,i+.96,i+1.29);
   opacity(caption,1-exit);
   const dir=i===0?1:-1;
   move(caption,dir*exit*W*.055,-exit*H*.046);
   for(const [j,line] of lines.entries()){
     const seed=i===0?.285:i+.125;
     const entrance=fade(p,seed+j*.042,seed+.236+j*.042);
     opacity(line,entrance);
     move(line,(1-entrance)*W*.051*dir,(1-entrance)*H*(.048+j*.009),.94+.06*entrance);
   }
 }
 buttons.forEach((b,i)=>b.style.setProperty('--fill',String(ramp(p,i+.26,i+1.23))));
 const clip=p<=.055?-1:scene;
 if(featured!==clip){featured=clip;syncClips()}
}
const program=one('.program-top'),opening=one('.opening');
const slots=all('.chapters li'),windowFrame=one('.cinema');
const teachers=all('.lesson-list li'),planes=one('.planes');
const response=one('.response'),mapView=one('.building-window'),address=one('.address');
const count=one('.band-copy strong'),choicesTitle=one('.band-copy span');
const floating=[program,opening,...slots,windowFrame,...teachers,planes,response,studio,mapView,address];
const basePosition=new Map();
function measure(){
 if(!running)return;
 dirty=false;dirtyBelow=true;
 set(cover,'transform','none');
 H=deck.offsetHeight;W=deck.offsetWidth;
 viewHeight=bar.offsetHeight;
 placeControls();
 const top=Math.max(0,pin.offsetHeight-H);
 pin.style.setProperty('--offset',-top+'px');
 start=story.getBoundingClientRect().top+scrollY+top;
 run=spacer.offsetHeight;
 const image=one('.city').getBoundingClientRect(),frame=deck.getBoundingClientRect();
 ox=image.left-frame.left+image.width*1247/1672;
 oy=image.top-frame.top+image.height*742/941;
 sky=resizeBuffer(flight,sky);
 lower=resizeBuffer(crossing,lower);
 /* Measure untransformed positions so the movement plays back symmetrically. */
 const measured=[...floating,band,windowEl];
 for(const el of measured)set(el,'transform','none');
 for(const el of measured){
   const b=el.getBoundingClientRect();
   basePosition.set(el,{y:b.top+scrollY,h:b.height,w:b.width});
 }
}
/* The phone's URL bar can change size in the middle of a swipe. Only
   the foreground controls follow it. Geometry and timing remain stable. */
function placeControls(){
 if(!running||!viewHeight)return;
 const extra=Math.max(0,Math.min(innerHeight,H)-viewHeight);
 const px=extra+'px';
 if(deck.style.getPropertyValue('--expanded')!==px)deck.style.setProperty('--expanded',px);
}
function below(y){
 const h=viewHeight;
 const visibleRect=(el,f=.05)=>{
   const {y:top,h:size}=basePosition.get(el);
   return top<y+h-size*f&&top+size>y+size*f;
 };
 const enter=(el,len=.38,delay=0)=>fade((y+h-basePosition.get(el).y)/h,delay,delay+len);
 const floatUp=(el,distance,depth)=>{
   const t=enter(el,depth);
   opacity(el,.23+.77*t);move(el,0,(1-t)*distance);
 };
 floatUp(program,38,.36);
 const o=enter(opening,.37);
 move(opening,-(1-o)*Math.min(74,W*.08),0);opacity(opening,.25+.75*o);
 const panel=enter(windowFrame,.5);
 set(windowFrame,'transform','perspective(1400px) rotateY('+((1-panel)*-24)+'deg) translate3d('+((1-panel)*2)+'%,0,0)');
 set(windowFrame,'clipPath',panel===1?'none':'inset(0 0 0 '+(24*(1-panel))+'% round 23px)');
 opacity(windowFrame,.45+.55*panel);
 for(const [i,el] of slots.entries()){
   const t=enter(el,.34,i*.009);
   move(el,-(1-t)*Math.min(84,W*.104),0);opacity(el,.24+.76*t);
 }
 const edge=basePosition.get(band),u=(y+h-edge.y)/(h+edge.h);
 const open=fade(u,.045,.49),angle=(1-open)*8;
 set(windowEl,'clipPath','inset(0 '+(1-open)*31+'% 0 '+(1-open)*31+'% round '+(1-open)*55+'px)');
 set(windowEl,'transform','perspective(1000px) rotateX('+angle+'deg)');
 const t=fade(u,.18,.44);
 move(count,0,(1-t)*100,.25+.75*t);opacity(count,t);
 const r=fade(u,.27,.54);
 move(choicesTitle,(1-r)*W*.12,0);opacity(choicesTitle,r);
 if(u>=0&&u<=1){
   const {w,h:bh,ctx}=lower;
   ctx.clearRect(0,0,w,bh);
   fly(lower,[-w*.23,bh*.87,w*.23,bh*.03,w*.72,bh*.5,w*1.25,bh*.045],ramp(u,.02,.57),Math.min(w*.32,bh*.5),.52);
 }
 const p=enter(planes,.58);
 move(planes,-(1-p)*W*.23,(1-p)*42,.76+.24*p);
 opacity(planes,.18+.82*p);
 for(const [i,el] of teachers.entries()){
   const t=enter(el,.34,i*.005);
   set(el,'transform','rotateX('+((1-t)*-17)+'deg) translate3d('+(1-t)*Math.min(98,W*.128)+'px,0,0)');
   opacity(el,.27+.73*t);
 }
 const v=enter(studio,.41);
 set(studio,'clipPath',v===1?'none':'inset('+(1-v)*42+'% 0 round 18px)');
 move(studio,0,(1-v)*26,.85+v*.15);
 floatUp(response,36,.38);
 floatUp(address,34,.38);
 const shutter=enter(mapView,.47);
 set(mapView,'clipPath',shutter===1?'none':'inset('+(100-shutter*100)+'% 0 0 round 22px)');
 mapView.style.setProperty('--shutter',shutter*100+'%');
 mapView.style.setProperty('--edge',String(Math.sin(pi*shutter)));
 const v1=visibleRect(windowEl,.18),v2=visibleRect(studio,.2);
 if(v1!==visible[1]||v2!==visible[2]){visible[1]=v1;visible[2]=v2;syncClips()}
}
/* Keep the document's native momentum. The timeline follows it as a
   critically damped spring, including at the first and last frame. */
const cuts=[[0,.66,.16],[.955,1.51,1.215],[1.955,2.51,2.215]];
let lastRaw=-1,previousTime=0,latch=null,settleTimer=0;
let movingDown=true,finger=false,velocity=0,lowerY=null,dirtyBelow=true;
function settle(){
 clearTimeout(settleTimer);
 const cut=cuts.find(([a,b])=>lastRaw>a&&lastRaw<b);
 if(!cut||finger)return;
 const [a,b,threshold]=cut;
 const end=lastRaw>threshold+(movingDown?-.04:.04)?b:a;
 settleTimer=setTimeout(()=>{
   if(!running||finger)return;
   latch={cut,at:lastRaw,end};
   request();
 },290);
}
function playhead(raw,dt,instant){
 if(raw!==lastRaw){
   movingDown=raw>lastRaw;
   if(latch&&(raw<=latch.cut[0]||raw>=latch.cut[1]))latch=null;
   lastRaw=raw;
   settle();
 }
 let goal=raw;
 if(latch){
   const {cut:[a,b],at,end}=latch;
   goal=end===b?mix(a,b,ramp(raw,a,at)):mix(a,b,ramp(raw,at,b));
 }
 if(instant||lastState<0){velocity=0;return goal}
 const gap=lastState-goal;
 if(Math.abs(gap)<.0008&&Math.abs(velocity)<.02){velocity=0;return goal}
 const speed=touch.matches?18:21;
 const decay=Math.exp(-speed*dt);
 const impulse=(velocity+speed*gap)*dt;
 const target=goal+(gap+impulse)*decay;
 const cap=dt*(1.9+1.9*fade(Math.abs(gap),.55,1.85));
 const shift=Math.max(-cap,Math.min(cap,target-lastState));
 velocity=Math.abs(shift)>=cap?shift/dt:(velocity-speed*impulse)*decay;
 request();
 return 3*sat((lastState+shift)/3);
}
function frame(){
 queued=0;
 if(!running)return;
 const resized=dirty;
 if(resized)measure();
 if(!run||!sky||!lower)return;
 const now=performance.now(),dt=Math.max(.001,Math.min(.035,(now-previousTime)/1000));
 previousTime=now;
 const y=scrollY,ratio=(y-start)/run;
 const raw=3*sat(ratio);
 const p=playhead(raw,dt,jumping||y>start+run+H);
 const watch=(ratio>0||p>.055)&&y<start+run+H*.87;
 if(watch!==visible[0]){visible[0]=watch;syncClips()}
 if(parked!==(p>=.55)){
   parked=p>=.55;
   root.classList.toggle('within-film',parked);
   playFrame();
 }
 if(resized||p!==lastState){drawChapter(p);lastState=p}
 if(raw>=2.7||dirtyBelow){
   // Smooth just the entrances, never the reader's actual scroll position.
   const delta=y-lowerY;
   if(lowerY===null||jumping||Math.abs(delta)>viewHeight*.72||Math.abs(delta)<.6)lowerY=y;
   else{lowerY+=delta*(1-Math.exp(-dt*17));request()}
   below(lowerY);dirtyBelow=false;
 }else if(lowerY!==null&&lowerY>start+run){
   lowerY=start+run;
   below(lowerY);
 }
}
function request(){if(running&&!queued)queued=requestAnimationFrame(frame)}
function resize(){dirty=true;request()}
function enable(){
 running=!paused;
 root.classList.toggle('travelling',running);
 if(running){
   holds.fill(false);
   dirty=true;frame();
 }else{
   floating.concat([cover,windowEl]).forEach(el=>{
     for(const k of ['transform','opacity','clip-path'])el.style.removeProperty(k);
   });
   for(const el of [count,choicesTitle])for(const k of ['transform','opacity'])el.style.removeProperty(k);
   clearTimeout(settleTimer);
   latch=null;lastRaw=-1;lastState=-2;velocity=0;lowerY=null;
   deck.classList.remove('engaged');
   deck.inert=true;cover.inert=false;
   root.classList.remove('within-film');
   parked=false;featured=-1;visible.fill(false);syncClips();
 }
}
motion.addEventListener('click',enable);
reduced.addEventListener('change',enable);
window.addEventListener('scroll',request,{passive:true});
window.addEventListener('touchstart',()=>{finger=true;clearTimeout(settleTimer)},{passive:true});
function release(e){
 finger=e.touches.length>0;
 if(!finger&&running)settle();
}
window.addEventListener('touchend',release,{passive:true});
window.addEventListener('touchcancel',release,{passive:true});
window.addEventListener('resize',placeControls,{passive:true});
window.addEventListener('pageshow',resize);
const layout=new ResizeObserver(resize);
for(const el of [document.body,deck,pin,spacer,band,bar])layout.observe(el);
document.fonts.ready.then(resize);
enable();
})();
