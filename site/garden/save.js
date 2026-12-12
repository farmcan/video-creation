(()=>{
 const cards=document.querySelectorAll('.actor>div,.pack figure');
 if(!cards.length)return;
 const style=document.createElement('style');
 style.textContent=`
 .saveArt{display:inline-flex;align-items:center;justify-content:center;gap:5px;margin:8px 0 0;padding:7px 12px;min-height:38px;border-radius:24px;background:#e8f6ec;color:var(--accent);font-size:13px;font-weight:600}
 .actor .saveArt{display:flex}
 .saveArt:hover,.saveArt:focus-visible{background:#d5efde}
 #saveArtDialog{width:min(92vw,388px);max-width:none;max-height:92vh;max-height:92dvh;padding:16px;color:var(--ink);box-shadow:0 18px 64px #0c302f33;overscroll-behavior:contain}
 #saveArtDialog::backdrop{background:#0a302e9c}
 #saveArtDialog .saveHead{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:19px}
 #saveArtDialog button{width:40px;height:40px;flex:none;border-radius:50%;background:#eff5ed;font-size:24px;line-height:1}
 #saveArtDialog img{display:block;width:100%;height:min(52vh,100vw,352px);height:min(52dvh,92vw - 34px,352px);margin:12px 0;object-fit:contain;border-radius:14px;background:repeating-conic-gradient(#ebf2eb 0 25%,#fff 0 50%) 0 0/22px 22px;-webkit-touch-callout:default}
 #saveArtDialog p{font-size:13px;color:var(--dim);margin:12px 0;text-align:center}
 #saveArtDialog .saveLinks{display:flex;gap:8px}
 #saveArtDialog a{display:grid;place-items:center;flex:1;min-height:44px;border-radius:24px;background:#e8f6ec;color:var(--accent);font-weight:600;font-size:14px}
 #saveArtDialog a[hidden]{display:none}
 #saveArtDialog .png{background:var(--accent);color:white}
 #saveArtDialog a:hover,#saveArtDialog button:hover{filter:brightness(.93)}
 `;
 document.head.append(style);
 const dialog=document.createElement('dialog');
 dialog.id='saveArtDialog';
 dialog.setAttribute('aria-labelledby','saveArtTitle');
 dialog.innerHTML=`<div class="saveHead"><b id="saveArtTitle"></b><button type="button" aria-label="关闭" autofocus>×</button></div>
 <img hidden><p role="status"></p>
 <div class="saveLinks"><a class="png" hidden>下载 PNG</a><a class="svg">SVG 原稿</a></div>`;
 document.body.append(dialog);
 const preview=dialog.querySelector('img'),status=dialog.querySelector('p');
 const png=dialog.querySelector('.png'),svg=dialog.querySelector('.svg');
 dialog.querySelector('button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 function clearPreview(){
   preview.hidden=png.hidden=true;
   preview.removeAttribute('src');
   png.removeAttribute('href');
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)clearPreview()});
 async function show(image){
   const src=image.getAttribute('src'),name=image.alt;
   clearPreview();
   dialog.querySelector('b').textContent=preview.alt=name;
   const readyPNG=src.startsWith('data:image/png;base64,');
   svg.hidden=readyPNG;
   if(readyPNG)svg.removeAttribute('href');
   else svg.href=src;
   svg.download='Crabro-'+name+'.svg';
   png.download='Crabro-'+name+'.png';
   status.textContent='正在生成透明图…';
   dialog.showModal();
   if(readyPNG){
     preview.src=png.href=src;
     preview.hidden=png.hidden=false;
     status.textContent='透明 PNG · 240 × 240。长按图片保存到相册，方格不会存进图片。';
     return;
   }
   try{
     // A lazy thumbnail may not be decoded yet. Keep the SVG download byte-for-byte intact.
     const original=new Image();
     original.src=src;
     await original.decode();
     if(!dialog.open||svg.href!==src)return;
     const box=atob(src.split(',')[1]).match(/viewBox="([^"]+)"/)[1];
     const [,,w,h]=box.trim().split(/[\s,]+/).map(Number);
     const canvas=document.createElement('canvas'),scale=1024/Math.max(w,h);
     canvas.width=Math.round(w*scale);
     canvas.height=Math.round(h*scale);
     canvas.getContext('2d').drawImage(original,0,0,canvas.width,canvas.height);
     preview.src=png.href=canvas.toDataURL('image/png');
     preview.hidden=png.hidden=false;
     status.textContent='长按图片保存到相册，方格不会存进图片。';
   }catch{
     if(dialog.open&&svg.href===src)status.textContent='透明图生成失败，可以下载 SVG 原稿。';
   }
 }
 for(const card of cards){
   const image=card.closest('.actor,figure').querySelector('img');
   const button=document.createElement('button');
   button.type='button';
   button.className='saveArt';
   button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-label','存透明图 · '+image.alt);
   button.innerHTML=`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v10m-4-4 4 4 4-4M3 13v3q0 1 1 1h12q1 0 1-1v-3"/></svg>存透明图`;
   button.addEventListener('click',()=>show(image));
   card.append(button);
 }
})();
