'use strict';
document.body.classList.add('ready');
const menu = document.querySelector('.menu-button');
const nav = document.getElementById('nav');
const toggle = open => menu.setAttribute('aria-expanded', String(open));
menu.addEventListener('click', () => {
  const opening = menu.getAttribute('aria-expanded') !== 'true';
  toggle(opening);
  if (opening) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggle(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && event.target !== menu) toggle(false);
});
const storageKey = 'foresight-2027-lesson';
const choices = [...document.querySelectorAll('.choice')];
const selection = document.querySelector('#selection');
function selectLesson(choice, save) {
  let persisted = true;
  if (save) {
    try {
      if (choice) localStorage.setItem(storageKey, choice.dataset.lesson);
      else localStorage.removeItem(storageKey);
    } catch { persisted = false; }
  }
  for (const item of choices) item.setAttribute('aria-pressed', String(choice === item));
  if (choice) {
    const name = choice.querySelector('strong').textContent;
    const room = choice.querySelector('.room').textContent;
    selection.textContent = (persisted ? 'Сохранено в этом браузере' : 'Выбрано до закрытия страницы') + ' · ' + name + ' · ' + room;
  } else selection.textContent = save ? 'Отметка снята' : '';
}
for (const choice of choices) {
  choice.addEventListener('click', () => selectLesson(choice.getAttribute('aria-pressed') === 'true' ? null : choice, true));
}
try {
  const id = localStorage.getItem(storageKey);
  if (id) selectLesson(choices.find(item => item.dataset.lesson === id), false);
} catch { /* Выбор урока доступен и без локального хранилища. */ }
const $=s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const trailer=$('#trailer');
const cover=$('.cover'),screenEl=$('.screen');
const chapters=[...document.querySelectorAll('.chapter')];
const steps=[...document.querySelectorAll('.steps button')];
const reels=[...document.querySelectorAll('.reel')];
const motion=$('.motion'),freeze=$('.freeze');
const canvas=$('#aurora'),ctx=canvas.getContext('2d');
const W=1672,H=941;
let inHero=false,inShow=false,paused=reduced.matches,stopped=reduced.matches;
let active=0,advance=true,progress=0,frameId=0,previous=0,lightTime=0;
function label(button,hold,yes,no){
  button.classList.toggle('paused',hold);
  button.title=hold?yes:no;
  button.setAttribute('aria-label',button.title);
}
function playFrame(){
  const allowed=inShow&&!document.hidden&&!stopped;
  chapters[active].classList.toggle('running',allowed);
  label(freeze,stopped,'Продолжить показ','Приостановить показ');
  label(motion,paused,'Включить анимацию','Приостановить анимацию');
  for(const [i,v] of reels.entries()){
    if(!allowed||i!==active){v.pause();continue}
    if(!v.hasAttribute('src'))v.src=v.dataset.src;
    v.muted=true;
    if(v.paused)v.play().catch(e=>{if(i===active&&e.name==='NotAllowedError'){stopped=true;playFrame()}});
  }
  cancelAnimationFrame(frameId);
  previous=0;
  if((inHero&&!paused&&!document.documentElement.classList.contains('within-film')||allowed&&advance)&&!document.hidden)frameId=requestAnimationFrame(tick);
  if(paused)ctx.clearRect(0,0,W,H);
}
function activate(i,manual=false){
  if(manual){
    const bounds=screenEl.getBoundingClientRect();
    const outside=bounds.top < -8 || bounds.bottom > innerHeight + 8;
    if(outside){
      const offset=Math.min(32,Math.max(0,innerHeight-bounds.height)/2);
      window.scrollBy({top:bounds.top-offset,behavior:paused||reduced.matches?'instant':'smooth'});
    }
    advance=false;
    stopped=i===active && !outside && !stopped;
  }
  const old=active;active=i;progress=0;
  screenEl.classList.remove('changing');
  void screenEl.offsetWidth;
  for(let n=0;n<chapters.length;n++){
    steps[n].setAttribute('aria-current',String(i===n));
    chapters[n].classList.remove('running');
    chapters[n].setAttribute('aria-pressed',String(i===n));
    reels[n].classList.toggle('behind',i!==old&&n===old);
    reels[n].classList.toggle('active',n===i);
  }
  if(i!==old){
    $('#clip-name').textContent=chapters[i].dataset.label;
    if(!paused)screenEl.classList.add('changing');
  }
  screenEl.style.setProperty('--progress',advance&&!stopped?'0':'1');
  playFrame();
}
chapters.forEach((c,i)=>{
  c.onclick=()=>activate(i,true);
  steps[i].onclick=c.onclick;
});
freeze.onclick=()=>{
  stopped=!stopped;advance=true;
  if(stopped&&progress===0)screenEl.style.setProperty('--progress','1');
  playFrame();
};
motion.onclick=()=>{paused=!paused;stopped=paused;advance=true;playFrame()};
reduced.addEventListener('change',()=>{paused=stopped=reduced.matches;playFrame()});
new IntersectionObserver(([entry])=>{inHero=entry.isIntersecting;playFrame()}).observe(cover);
new IntersectionObserver(([entry])=>{inShow=entry.isIntersecting;playFrame()},{threshold:.1}).observe(screenEl);
const reveal=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
    if(!paused)e.target.classList.add('arrived');
    reveal.unobserve(e.target);
  }
},{rootMargin:'0px 0px -2% 0px'});
document.querySelectorAll('.reveal').forEach(el=>reveal.observe(el));
document.addEventListener('visibilitychange',playFrame);
/* Original film, with its own audio and native controls, in the programme. */
let inProgramme=false,autoStart=true;
function syncTrailer(){
  if(!inProgramme||document.hidden){
    if(!trailer.paused)trailer.pause();
    return;
  }
  if(!paused&&autoStart&&trailer.muted&&trailer.paused&&!trailer.ended){
    trailer.play().catch(()=>{}); // Native controls stay available in power-saving mode.
  }
}
trailer.addEventListener('pause',()=>{
  if(inProgramme&&!document.hidden&&!paused)autoStart=false;
});
trailer.addEventListener('ended',()=>{autoStart=false});
trailer.addEventListener('play',()=>{if(inProgramme&&!paused)autoStart=trailer.muted});
trailer.addEventListener('volumechange',()=>{if(!trailer.muted)autoStart=false});
new IntersectionObserver(([entry])=>{
  if(entry.intersectionRatio>=.38)inProgramme=true;
  else if(entry.intersectionRatio<.08)inProgramme=false;
  else return;
  syncTrailer();
},{threshold:[0,.08,.38]}).observe(trailer);
document.addEventListener('visibilitychange',syncTrailer);
motion.addEventListener('click',syncTrailer);
reduced.addEventListener('change',()=>{if(paused)trailer.pause();else syncTrailer()});
let jumping=false;
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',async e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
  const target=$(link.hash);
  if(!target)return;
  e.preventDefault();
  if(jumping)return;
  toggle(false);
  const move=()=>{
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:'instant',block:'start'});
  };
  if(paused||reduced.matches||!Element.prototype.animate){move();return}
  jumping=true;
  const curtain=$('.curtain');
  const sweep=curtain.animate([
    {transform:'translateX(-185%) scaleX(1.95)',offset:0},
    {transform:'translateX(0) scaleX(1.95)',offset:.48},
    {transform:'translateX(0) scaleX(1.95)',offset:.52},
    {transform:'translateX(185%) scaleX(1.95)',offset:1}
  ],{duration:680,easing:'cubic-bezier(.15,.83,.85,.18)'});
  await new Promise(resolve=>setTimeout(resolve,330));
  move();
  await sweep.finished.catch(()=>{});jumping=false;
}));
/* Light moves along the edges of the glass, in the coordinates of the cover. */
const paths=[
 [1247,742,1210,499,880,516,889,447,889,415,955,393,1041,369],
 [1247,742,1130,517,821,688,750,419],
 [1268,720,1360,613,1530,694,1676,706],
 [1239,743,1144,653,840,735,615,725],
 [1255,740,1305,538,1548,498,1660,381],
 [1460,220,1540,170,1580,150,1675,135]
];
const glows=['#ffaf3e','#20fff9','#66fcff','#61ffdf','#33edfd','#ffa338'].map(color=>{
  const c=document.createElement('canvas');c.width=c.height=124;
  const a=c.getContext('2d'),g=a.createRadialGradient(62,62,0,62,62,62);
  g.addColorStop(0,'#ffffff');g.addColorStop(.12,color+'b0');g.addColorStop(.35,color+'40');g.addColorStop(1,color+'00');
  a.fillStyle=g;a.fillRect(0,0,124,124);return c;
});
function coords(c,t){
  const n=c.length>8?(t>.64?6:0):0;
  if(c.length>8)t=n?(t-.64)/.36:t/.64;
  let m=1-t;
  const axis=k=>m*m*m*c[k]+3*m*m*t*c[k+2]+3*m*t*t*c[k+4]+t*t*t*c[k+6];
  return [axis(n),axis(n+1)];
}
const size=new ResizeObserver(()=>{
  const scale=Math.min(.91,Math.max(.5,canvas.offsetWidth*devicePixelRatio/W));
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
});
size.observe(canvas);
function light(t){
  ctx.clearRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.66+.25*Math.sin(t*2.35);
  ctx.drawImage(glows[0],1136,635,218,218);
  for(let j=0;j<90;j++){
    const f=(t*(.055+(j%5)*.009)+.618*j)%1;
    const x=1215+Math.sin(j*152.9)*476+21*Math.cos(j+t*.6);
    const y=644-f*598;
    const r=3+6*(j%4)/3;
    ctx.globalAlpha=(.44+.4*Math.sin(t*1.72+j))*Math.sin(f*Math.PI);
    ctx.drawImage(glows[j%6],x-r,y-r,r*2,r*2);
  }
  for(const [i,c] of paths.entries()){
    const s=(t*.21+i*.342)%1, p=Math.min(1,s*1.5);
    if(p>=1)continue;
    const [x,y]=coords(c,p);
    ctx.globalAlpha=Math.sin(p*Math.PI)*.9;
    ctx.drawImage(glows[i],x-40,y-40,80,80);
    ctx.drawImage(glows[i],x-64,y-4,128,8);
    ctx.lineWidth=2;ctx.strokeStyle=i===0||i===5?'#ffcd81':'#85ffff';
    ctx.beginPath();
    for(let n=0;n<=12;n++){const q=coords(c,Math.max(0,p-.078+n*.0065));ctx.lineTo(...q)}
    ctx.stroke();
  }
}
function tick(now){
  const dt=previous?Math.min(70,now-previous):0;previous=now;
  if(inHero&&!paused&&!document.documentElement.classList.contains('within-film')){
    const last=Math.floor(lightTime*30);
    lightTime+=dt/1000;
    if(Math.floor(lightTime*30)!==last)light(lightTime);
  }
  if(inShow&&!stopped&&advance){
    progress+=dt/7400;
    screenEl.style.setProperty('--progress',String(progress));
    if(progress>=1){activate((active+1)%chapters.length);return}
  }
  frameId=requestAnimationFrame(tick);
}
activate(0);
