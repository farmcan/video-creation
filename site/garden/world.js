// Each room has a stable deep link. Only the active room participates in layout.
function switchRoom(id){
 const root=document.getElementById(id);
 const room=root?.closest('main > section')||document.getElementById(/^(mine|write-)/.test(id)?'seeds':'island');
 const previous=document.body.dataset.room;
 if(previous!==room.id){
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  document.querySelectorAll('main > section').forEach(s=>s.hidden=s!==room);
  document.body.dataset.room=room.id;
  document.body.classList.toggle('scene',room.classList.contains('world'));
  const section=room.id==='island'?'top':room.id==='cast'?'aquarium':room.id;
  for(const a of document.querySelectorAll('header nav a')){
    if(a.hash==='#'+section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
 }
}
(()=>{
 const wind=document.getElementById('wind'),garden=document.documentElement;
 function motion(stop){
  garden.classList.toggle('paused',stop);
  wind.setAttribute('aria-label',wind.title=stop?'开启动画':'暂停动画');
  wind.querySelector('path').setAttribute('d',stop?'M7 5L18 12 7 19Z':'M8 5V19M16 5V19');
 }
 const preference=matchMedia('(prefers-reduced-motion:reduce)');
 motion(preference.matches);
 preference.addEventListener('change',e=>motion(e.matches));
 wind.onclick=()=>motion(!garden.classList.contains('paused'));
 const change=()=>{
  const id=location.hash.slice(1);
  switchRoom(id.startsWith('bay-')?'aquarium':id);
 };
 const sea=document.getElementById('meadow');
 for(let i=0;i<15;i++){
  const star=document.createElement('i');
  star.className='glint';star.setAttribute('aria-hidden','true');
  star.style.left=38+(i*17%23)+'%';
  star.style.top=33+(i*7%11)*.93+'%';
  star.style.animationDelay=-i*.817+'s';
  sea.append(star);
 }
 window.addEventListener('hashchange',change);change();
 document.getElementById('wander').onclick=()=>{
  const options=document.querySelectorAll('#bank article,.actor,.reel[id]');
  location.hash=options[Math.floor(Math.random()*options.length)].id;
 };
})();
