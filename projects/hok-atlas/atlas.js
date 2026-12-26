const $=s=>document.querySelector(s), dlg=$('dialog'), base=catalog.filter(d=>!d[7]).length;
const cover=$('#cover'), picks=['109','142','135','577','106','112','105'];
let tab=0,role='全部定位',list=[],idx=0;
$('#count').textContent=base+' 个角色条目　·　'+(catalog.length-base)+' 款热门皮肤';
const lead=catalog.find(d=>d[0]==='577')||catalog[0];
cover.innerHTML='<img src="'+lead[0]+'.jpg" alt="'+lead[1]+'"><strong>'+lead[1]+'　 /　'+lead[2]+'　↗</strong>';
cover.onclick=()=>{list=catalog;show(list.indexOf(lead))};
function choice(target,names,active,fn){
 const box=$(target);box.replaceChildren();
 names.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',active===i);b.onclick=()=>{fn(i);draw()};box.append(b)
 })
}
function draw(){
 choice('#tabs',['全部','英雄原皮','热门皮肤','限时角色'],tab,i=>tab=i);
 const roles=['全部定位','战士','法师','射手','刺客','坦克','辅助'];
 choice('#roles',roles,roles.indexOf(role),i=>role=roles[i]);
 const q=$('input').value.trim().toLowerCase();
 list=catalog.filter(d=>(!tab||[true,!d[7],!!d[7],d[5]][tab])&&(role===roles[0]||role===d[3])&&[d[1],d[2],d[6],d[0]].join(' ').toLowerCase().includes(q));
 const order=d=>picks.includes(d[0])?picks.indexOf(d[0]):99;
 list.sort((a,b)=>order(a)-order(b));
 $('#grid').innerHTML=list.map(([id,n,s,r,u,l,p,e])=>`<button class="card"><img loading="lazy" src="${id}.jpg" alt="${n}三视图"><div><b>${n}</b><span>${s}</span><em>${l?'限时 · ':e?'热门 · ':''}${r}</em></div></button>`).join('')||'<p>没有匹配的造型。<button id="reset">重置筛选</button></p>';
 if($('#reset'))$('#reset').onclick=()=>{role=roles[0];tab=0;$('input').value='';draw()};
 document.querySelectorAll('.card').forEach((b,i)=>b.onclick=()=>show(i));
}
function show(i){
 idx=(i+list.length)%list.length;
 const [id,n,s,r,u,l,p,e]=list[idx],f=id+'.jpg';
 $('h2').textContent=n+' · '+s;
 $('#desc').textContent=r+'　/　'+(l?'限时 · 依据头像推测全身':'AI 手办推演 · 非官方设定');
 $('#big img').src=$('#big').href=$('#download').href=f;$('#download').download=n+'-'+s+'-三视图.jpg';
 $('#sources').innerHTML='<a target="_blank" rel="noopener noreferrer" href="'+u+'">'+(l?'头像':'原画')+' ↗</a>'+(e?`<a target="_blank" rel="noopener noreferrer" href="${e[3]}">${e[0].slice(0,4)} ${e[1]}${e[2]?' 第'+e[2]+'名':''} ↗</a>`:'');
 const related=$('#related');related.replaceChildren();
 (otherViews[n]||[]).forEach(([title,url])=>{
 const a=document.createElement('a');a.href=url;a.textContent=title+' ↗';a.target='_blank';a.rel='noopener noreferrer';related.append(a)
 });
 related.hidden=!related.childElementCount;
 $('#pos').textContent=(idx+1)+' / '+list.length;
 history.replaceState(null,'','#'+id);if(!dlg.open)dlg.showModal()
}
$('#close').onclick=()=>dlg.close();dlg.onclose=()=>{history.replaceState(null,'',location.pathname);if(list===catalog)draw()};
$('#prev').onclick=()=>show(idx-1);$('#next').onclick=()=>show(idx+1);
dlg.onkeydown=e=>{if(e.key==='ArrowRight')show(idx+1);if(e.key==='ArrowLeft')show(idx-1)};
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
$('input').oninput=draw;draw();
const direct=list.findIndex(d=>d[0]===location.hash.slice(1));if(direct>=0)show(direct);
