const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
let category="all";
function filter(){
 const terms=$('#q').value.trim().toLowerCase().split(/\s+/);
 all('.item').forEach(el=>el.hidden=!terms.every(t=>(el.textContent+el.dataset.key).toLowerCase().includes(t)));
 all('.shelf').forEach(el=>el.hidden=(category!=='all'&&el.id!==category)||!el.querySelector('.item:not([hidden])'));
 const source=$('#matches');source.replaceChildren();
 if(terms[0])for(const card of all('#bank article,.actor,.pack figure')){
   if(category!=='all'&&(card.dataset.bed||'ip')!==category)continue;
   if(!terms.every(t=>card.textContent.toLowerCase().includes(t)))continue;
   const b=document.createElement('button'); b.className='pill';const actor=card.classList.contains('actor'),art=card.matches('figure');
   b.textContent=(actor?'角色 · ':art?'表情 · ':'灵感 · ')+card.querySelector(actor?'b':art?'figcaption':'h3').textContent;
   b.onclick=()=>{location.hash=card.id};source.append(b);
 }
 $('#empty').hidden=!!$('.shelf:not([hidden])')||source.children.length>0;
 all('#tabs button').forEach(b=>b.setAttribute('aria-pressed',category===b.dataset.id));renderBed(category);
 const overview=category==='all'&&!terms[0];
 $('#bouquets').hidden=!overview;
 if(overview)$('#bedFlowers').hidden=true;
 $('#cards').hidden=overview
}
function selectBed(id){category=id;$('#q').value='';filter()}
all('#tabs button').forEach(b=>b.onclick=()=>{selectBed(b.dataset.id);history.replaceState(null,"","#"+(category==="all"?"catalog":category))});
$('#q').oninput=filter;
function route(){
 const id=location.hash.slice(1);
 if(all('.shelf').some(s=>s.id===id)){selectBed(id);window.scrollTo(0,0)}
 else if(id==='catalog')selectBed('all')
}
all('.plot').forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);route()});
window.addEventListener('hashchange',route);filter();route();
window.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
 e.preventDefault();const f=$('#files');if(f&&f.getBoundingClientRect().top<=130&&f.getBoundingClientRect().bottom>180)$('#fileq').focus();else if(!document.querySelector('dialog[open]'))$('.searchBtn').click()}
});
function headerMode(){$('header').classList.toggle('scrolled',scrollY>35)}
window.addEventListener('scroll',headerMode,{passive:true});headerMode();
$('.searchBtn').onclick=()=>{
 if(location.hash!=='#catalog')history.pushState(null,'','#catalog');
 switchRoom('catalog');if($('#personal').getAttribute('aria-pressed')==='true')$('#commonIdeas').click();
 selectBed('all');window.scrollTo(0,0);$('#q').focus({preventScroll:true})
};
all('a[href="#catalog"]').forEach(a=>a.addEventListener('click',()=>selectBed('all')));
// The browser resolves a raw #basket link after parsing. Land on its flower bed.
window.addEventListener('load',()=>{
 if(all('.shelf').some(s=>'#'+s.id===location.hash))
   requestAnimationFrame(()=>$('#catalog').scrollIntoView());
},{once:true});
