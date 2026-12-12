;(()=>{
 const tank=$('#habitat'),guide=$('#specimen'),spot=$('#fieldNote');
 const places=[
  ['双钳湾','bro1','bro2'],
  ['沙滩派对','marble','ghost','paddle'],
  ['珊瑚剧场','pom','sponge','box'],
  ['海草迷宫','arrow','leafy','vamp','fuzz'],
  ['搬家小巷','purple','garden','electric'],
  ['虾虾舞厅','cleaner','harlequin','dancer']
 ];
 const actors=Object.fromEntries(all('.actor').map(card=>[card.id.slice(6),card]));
 const bays=['aquarium','bay-sand','bay-coral','bay-kelp','bay-hermits','bay-shrimp'];
 let page=0;
 function nameOf(card){return card.querySelector('summary b').textContent}
 function show(card){
   const summary=card.querySelector('summary'),profile=card.querySelector('div');
   spot.replaceChildren();
   const art=summary.querySelector('img').cloneNode();
   const copy=document.createElement('div'),name=document.createElement('h2');
   name.textContent=nameOf(card);
   copy.append(summary.querySelector('small').cloneNode(true),name);
   for(const el of profile.children)if(!el.matches('button'))copy.append(el.cloneNode(true));
   const actions=document.createElement('div');actions.className='actions';
   for(const btn of profile.querySelectorAll('button')){
    const action=btn.cloneNode(true);
    action.onclick=()=>{if(btn.matches('.suggest'))guide.close();btn.click()};
    actions.append(action);
   }
   copy.append(actions);spot.append(art,copy);guide.showModal();
 }
 const dots=places.map(([name],i)=>{
   const b=document.createElement('button');
   b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>enter(i);
   $('#depth').append(b);return b;
 });
 function enter(index,navigate=true){
  page=(index+places.length)%places.length;
  reef.dataset.area=page;
  if(navigate)history.replaceState(null,'','#'+bays[page]);
  const [area,...ids]=places[page];
  dots.forEach((d,i)=>d.setAttribute('aria-pressed',i===page));
  $('#areaName').textContent=area+'　0'+(page+1)+' / 06';
  tank.replaceChildren();tank.dataset.size=ids.length;
  for(const [i,id] of ids.entries()){
   const card=actors[id],b=document.createElement('button');
   b.className='resident '+card.dataset.group;b.dataset.id=id;
   b.style.setProperty('--i',i);
   const text=document.createElement('span');
   text.textContent=card.querySelector('summary span').textContent.slice(1,-1);
   const label=document.createElement('strong');label.textContent=nameOf(card);
   const art=document.createElement('div');art.className='residentArt';
   // Only original SVGs checked by scripts/check_creation.py are used here.
   const svg=new DOMParser().parseFromString(atob(card.querySelector('img').src.split(',')[1]),'image/svg+xml').documentElement;
   svg.setAttribute('aria-hidden','true');art.append(document.importNode(svg,true));
   b.append(text,art,label);b.onclick=()=>show(card);tank.append(b);
  }
 }
 $('#shallower').onclick=()=>enter(page-1);$('#deeper').onclick=()=>enter(page+1);
 $('.closeReef').onclick=()=>guide.close();guide.onclick=e=>{if(e.target===guide)guide.close()};
 let down=null;
 const reef=$('#aquarium');
 reef.addEventListener('touchstart',e=>{down=e.target.closest('dialog')?null:e.touches[0]},{passive:true});
 reef.addEventListener('touchend',e=>{
  if(!down || guide.open)return;
  const x=e.changedTouches[0].clientX-down.clientX,y=e.changedTouches[0].clientY-down.clientY;
  if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.6)enter(page+(x<0?1:-1));down=null
 },{passive:true});
 addEventListener('keydown',e=>{
   if(reef.hidden||document.querySelector('dialog[open]'))return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft')enter(page+(e.key==='ArrowRight'?1:-1))
 });
 function routeBay(){
   const i=bays.indexOf(location.hash.slice(1));
   if(i>=0)enter(i,false);
 }
 addEventListener('hashchange',routeBay);
 enter(Math.max(0,bays.indexOf(location.hash.slice(1))),false);
})();
