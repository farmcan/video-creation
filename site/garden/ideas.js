(()=>{
 const topic=$('#topic'),phase=$('#phase'),terms=$('#ideaSearch'),editor=$('#editor'),form=$('#editForm');
 const api='/api/creation/ideas',cloud=location.hostname==='farmcan.pages.dev';
 const saved=$('#saved'),bank=$('#bank'),locked=$('#locked'),msg=$('#ideasMessage');
 const names=Object.fromEntries([...topic.options].map(op=>[op.value,op.textContent]));
 let mine=false,ready=false,request=0,editing=null;
 function refresh(){
   const extra=terms.value.trim().toLowerCase().split(/\s+/);
   const target=mine?saved:bank;
   const seeds=[...target.children];
   let count=0;
   for(const s of seeds){
    s.hidden=!!((topic.value&&s.dataset.bed!==topic.value)||(phase.value&&s.dataset.stage!==phase.value)||extra.some(w=>!s.textContent.toLowerCase().includes(w)));
    if(!s.hidden)count++;
   }
   msg.textContent=mine&&!ready?'':count?count+' 条 · '+(mine?'私密云端 · 只有登录后可见':'展开看下一步，点「接着写」可存入自己的灵感本。'):mine&&!seeds.length?'还没有私密灵感，点「记灵感」存下第一条。':'没有匹配的灵感，试试切换主题或阶段。';
 }
 [topic,phase,terms].forEach(x=>x.oninput=refresh);
 function reset(){topic.value='';phase.value='';terms.value=''}
 function clearPrivate(){
   request++;saved.replaceChildren();ready=false;editing=null;editor.close();form.reset();saved.hidden=true
 }
 function common(){
   clearPrivate();mine=false;locked.hidden=true;bank.hidden=false;
   $('#personal').setAttribute('aria-pressed','false');$('#commonIdeas').setAttribute('aria-pressed','true');
   if(location.hash==='#mine')history.replaceState(null,'','#seeds');
   reset();refresh()
 }
 function explain(login,origin){
   locked.hidden=false;
   $('#why').textContent=!cloud?'登录 Cloudflare 上的影像花园，即可保存和跨设备查看自己的点子。':login?'灵感本已上锁。登录后可以继续记录和整理。':'云端暂时没有响应。请稍后点「我的灵感」重试。';
   $('#login').hidden=cloud&&!login;
   const target='/creation/#'+origin;
   $('#login').href=cloud?'/__auth/login?next='+encodeURIComponent(target):'https://farmcan.pages.dev'+target;
   if(cloud)$('#login').textContent='登录后打开 →'
 }
 function draw(row){
  const card=document.createElement('article');card.dataset.bed=row.bed;card.dataset.stage=row.stage;
  const add=(tag,v)=>{const x=document.createElement(tag);x.textContent=v;card.append(x);return x};
  add('small',names[row.bed]+' · '+row.stage);add('h3',row.title);const match=row.hook.match(/^https:\/\/farmcan\.pages\.dev\/creation\/#((?:play|actor|art|entry)-[a-zA-Z0-9-]+)(?:\n|$)/);
  if(match&&document.getElementById(match[1])){add('a','打开原作 ↗').href='#'+match[1];add('p',row.hook.slice(match[0].length))}
  else add('p',row.hook);
  if(row.next)add('p','下一步　'+row.next);
  add('button','编辑 →').onclick=()=>edit(row);
  saved.append(card)
 }
 async function openMine(origin='mine'){
   if(typeof origin!=='string')origin='mine';
   if(origin.startsWith('write-')&&!location.hash.startsWith('#write-')&&location.hash!=='#mine')
    history.pushState(null,'','#mine');
   switchRoom('seeds');
   clearPrivate();mine=true;bank.hidden=true;locked.hidden=true;reset();
   $('#personal').setAttribute('aria-pressed','true');$('#commonIdeas').setAttribute('aria-pressed','false');
   if(location.hash!=='#mine')history.replaceState(null,'','#mine');
   $('#seeds').scrollIntoView();msg.textContent='正在核对登录状态…';
   const version=request;
   if(!cloud){msg.textContent='';explain(false,origin);return false}
   try{
    const r=await fetch(api,{cache:'no-store',redirect:'error'});
    if(version!==request)return false;
    if(r.status===401){msg.textContent='';explain(true,origin);return false}
    if(!r.ok)throw Error();
    const {rows}=await r.json();
    if(version!==request)return false;
    rows.forEach(draw);ready=true;saved.hidden=false;refresh();return true;
   }catch{if(version===request){msg.textContent='';explain(false,origin)}return false}
 }
 function edit(row){
   editing={id:row.id||crypto.randomUUID(),rev:row.rev||0};
   for(const k of ['title','bed','stage','hook','next'])form.elements[k].value=row[k]||'';
   $('#removeNote').hidden=!row.rev;
   $('#feedback').textContent='保存后仅登录本站的人可查看，公开目录保持不变。';
   editor.showModal()
 }
 async function write(action){
   const fields=Object.fromEntries(new FormData(form));
   if(!fields.title.trim()&&action==='save'){form.elements.title.focus();return}
   const version=request;
   const buttons=all('#editForm button');buttons.forEach(b=>b.disabled=true);
   try{
    const r=await fetch(api,{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','X-Creation':'notes-v1'},body:JSON.stringify({...editing,...fields,action})});
    if(version!==request)return;
    if(!r.ok){$('#feedback').textContent=r.status===409?'另一台设备更新过这条灵感，复制修改后重新打开。':r.status===401?'登录已过期，请复制草稿后重新登录。':'没有保存成功，请重试。';return}
    editor.close();await openMine()
   }catch{$('#feedback').textContent='网络异常，请保留草稿并检查保存结果。'}
   finally{buttons.forEach(b=>b.disabled=false)}
 }
 $('#commonIdeas').onclick=common;$('#personal').onclick=openMine;
 $('#closeEditor').onclick=()=>editor.close();
 $('#createNote').onclick=()=>start('new-'+(topic.value||'ip'));
 form.onsubmit=e=>{e.preventDefault();write('save')};
 $('#removeNote').onclick=()=>{if(confirm('删除这一条灵感？此操作无法撤销。'))write('delete')};
 all('[data-inspire]').forEach(b=>b.onclick=()=>{common();topic.value=b.dataset.inspire;refresh();location.hash='seeds';$('#seeds').scrollIntoView()});
 const drafts=new Map();
 const button=(parent,cls,name,click)=>{
  const b=document.createElement('button');b.className=cls;b.textContent=name;b.onclick=click;parent.append(b);return b
 };
 async function start(id){
   const factory=drafts.get(id);
   if(factory&&(ready||await openMine('write-'+id)))edit(factory());
 }
 for(const bed of Object.keys(names))if(bed)drafts.set('new-'+bed,()=>({stage:'灵感',bed}));
 all('.startFrom').forEach(b=>{
  const card=b.closest('article');
  drafts.set(card.id,()=>({bed:card.dataset.bed,stage:'灵感',title:card.querySelector('h3').textContent,hook:card.querySelector('p').textContent,next:card.querySelector('.todo').textContent}));
  b.onclick=()=>start(card.id);
  const copy=button(card,'copyIdea','复制点子',async()=>{
   const {title,hook,next}=drafts.get(card.id)(),v=[title,hook,next].join('\n');
   try{await navigator.clipboard.writeText(v);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制点子',1500)}
   catch{prompt('复制这条灵感',v)}
  });
 });
 all('.actor,.pack figure,.item:not([data-local]),.reel[id]').forEach(card=>{
  if(card.matches('figure[data-number]')){
   const img=card.querySelector('img'), save=document.createElement('a');
   save.download='Crabro-'+card.dataset.number+'-'+img.alt+'.png';
   save.href=img.src;
   save.setAttribute('aria-label','保存表情 · '+img.alt);
   img.replaceWith(save);save.append(img);
  }
  const target=card.matches('.actor')?card.querySelector(':scope > div'):card.querySelector('.links,.byline')||card;
  const name=card.querySelector('h4,h3,figcaption,summary b').textContent;
  drafts.set(card.id,()=>({bed:card.closest('.shelf')?.id||card.dataset.theme||'ip',stage:'灵感',title:'修改建议 · '+name,hook:'https://farmcan.pages.dev/creation/#'+card.id+'\n',next:''}));
  button(target,'suggest','提建议',()=>start(card.id));
 });
 let last;
 button($('#seeds .controls'),'pill','随机一条',()=>{
  const choices=[...(mine?saved:bank).children].filter(a=>!a.hidden);
  if(!choices.length)return;
  if(choices.length>1&&choices.includes(last))choices.splice(choices.indexOf(last),1);
  last=choices[Math.floor(Math.random()*choices.length)];
  const detail=last.querySelector('details');if(detail)detail.open=true;
  last.scrollIntoView({block:'center'});last.classList.remove('bf-arrived');requestAnimationFrame(()=>last.classList.add('bf-arrived'))
 });
 function lock(){if(mine){clearPrivate();msg.textContent='私密内容已收起。重新点击「我的灵感」查看。'}}
 window.addEventListener('pagehide',lock);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!editor.open)lock()});
 const selectGroup=g=>{all('.actor').forEach(a=>a.hidden=g!=='all'&&a.dataset.group!==g);all('#cast .tabs button[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(g===b.dataset.group)))};
 all('#cast .tabs button[data-group]').forEach(b=>b.onclick=()=>selectGroup(b.dataset.group));
 function deepLink(){
  const id=location.hash.slice(1);
  if(id==='mine'){openMine();return}
  if(id.startsWith('write-')){start(id.slice(6));return}
  if(mine)common();
  if(id==='stickers'){document.querySelector('.pack').open=true;requestAnimationFrame(()=>$('#stickers').scrollIntoView())}
  const card=document.getElementById(id);
  if(!card?.matches('.item,.actor,.pack figure,#bank article'))return;
  if(card.matches('.item'))selectBed(card.closest('.shelf').id);
  if(card.matches('.actor')){selectGroup('all');card.open=true}
  if(card.matches('figure'))card.closest('details').open=true;
  if(card.dataset.bed)common();
  const details=card.querySelector('details');if(details)details.open=true;
  requestAnimationFrame(()=>card.scrollIntoView({block:'center'}))
 }
 refresh();addEventListener('hashchange',deepLink);deepLink()
})();
