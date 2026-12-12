const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
let category="all";
function filter(){
 const terms=$('#q').value.trim().toLowerCase().split(/\s+/);
 all('.item').forEach(el=>el.hidden=!terms.every(t=>(el.textContent+el.dataset.key).toLowerCase().includes(t)));
 all('.shelf').forEach(el=>el.hidden=(category!=='all'&&el.id!==category)||!el.querySelector('.item:not([hidden])'));
 $('#empty').hidden=!!$('.shelf:not([hidden])');
 all('#tabs button').forEach(b=>b.setAttribute('aria-pressed',category===b.dataset.id))
}
function selectBed(id){category=id;$('#q').value='';filter()}
all('#tabs button').forEach(b=>b.onclick=()=>selectBed(b.dataset.id));
$('#q').oninput=filter;
function route(){
 const id=location.hash.slice(1);
 if(all('.shelf').some(s=>s.id===id)){selectBed(id);$('#catalog').scrollIntoView()}
 else if(id==='catalog')selectBed('all')
}
all('.plot').forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);route()});
window.addEventListener('hashchange',route);route();
window.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
 e.preventDefault();const f=$('#files');if(f&&f.getBoundingClientRect().top<=130&&f.getBoundingClientRect().bottom>180)$('#fileq').focus();else{selectBed('all');$('#catalog').scrollIntoView();$('#q').focus()}}
});
function headerMode(){$('header').classList.toggle('scrolled',scrollY>35)}
window.addEventListener('scroll',headerMode,{passive:true});headerMode();
all('a[href="#catalog"]').forEach(a=>a.addEventListener('click',()=>selectBed('all')));
