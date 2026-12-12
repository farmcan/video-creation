(()=>{
 const modal=$('#player'),video=$('#player video'),text=$('#player p'),action=$('#screenAction');
 const cloud=location.hostname==='farmcan.pages.dev';
 let active='';
 function stop(){
  active='';video.pause();video.removeAttribute('src');video.load();video.hidden=true;modal.close();
 }
 async function play(card){
  const id=card.id;
  if(active===id)return;
  stop();active=id;
  if(card.closest('details'))card.closest('details').open=true;
  modal.querySelector('h3').textContent=card.querySelector('h3').textContent;
  text.textContent='正在打开存档…';action.hidden=true;action.removeAttribute('download');
  modal.showModal();
  try{
   const endpoint='/api/creation/play/'+id.slice(5);
   const check=cloud?await fetch(endpoint,{method:'HEAD',cache:'no-store',redirect:'error'}):null;
   if(active!==id)return;
   if(!cloud||check.status===401){
    text.textContent='成片保存在私人放映厅。登录后自动回到这部作品。';
    action.href=cloud?'/__auth/login?next='+encodeURIComponent('/creation/#'+id):'https://farmcan.pages.dev/creation/#'+id;
    action.textContent=cloud?'登录观看 →':'打开线上放映厅 →';action.hidden=false;
    return;
   }
   if(!check.ok||!check.headers.get('Content-Type')?.includes('video/mp4'))throw Error();
   video.hidden=false;video.src=endpoint;video.preload='auto';
   text.textContent='点播放键观看，可拖动进度条。';action.textContent='保存 MP4';action.download=id+'.mp4';action.href=endpoint;action.hidden=false;
   video.onerror=()=>{if(active===id)text.textContent='播放中断，请重新打开或保存到设备观看。'};
   video.play().catch(()=>{});
  }catch{if(active===id)text.textContent='暂时无法打开成片，请稍后重试。'}
 }
 function show(){
  const card=document.getElementById(location.hash.slice(1));
  if(card?.matches('.previous'))card.open=true;
  if(card?.matches('.reel[id]'))play(card);
  else if(active)stop();
 }
 function close(){
  const card=document.getElementById(active);stop();
  if(card){history.replaceState(null,'','#screen');card.scrollIntoView({block:'center'})}
 }
 all('.ticket').forEach(b=>b.onclick=()=>{location.hash=b.closest('article').id;show()});
 $('#exitPlayer').onclick=close;modal.oncancel=e=>{e.preventDefault();close()};
 addEventListener('pagehide',stop);addEventListener('hashchange',show);show();
})();
