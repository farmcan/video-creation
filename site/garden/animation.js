;(()=>{
  const page=document.getElementById('animation');
  const get=id=>page.querySelector('#am-'+id);
  const beats=Array.from(page.querySelectorAll('[data-mark]'));
  const notes=[
    ['乌萨奇低头','先交代谁在发问。让小八的视线接住对方，再切到侧脸，观众就能跟上这次反打。'],
    ['小八抬头','先定视线，再做嘴型。侧脸转得太多，远侧眼睛就会挤到脸的边缘。'],
    ['伸手与回头','逐帧看手腕靠近脸的时刻。肘部先弯，手腕顺着弧线过去，小八的头先转，身体再跟上。'],
    ['吉伊插话','看后排吉伊抬手的位置。脚底和前景头顶之间留一点空隙，避免看起来踩在小八头上。']
  ];
  const frame=get('frame');
  function seek(i){
    const idx=beats.filter(b=>Number(b.dataset.mark)<=i).length-1;
    frame.value=i;
    const time=((i+523)/30).toFixed(2)+' s · 第 '+(524+i)+' 帧';
    frame.setAttribute('aria-valuetext',time);get('time').textContent=time;
    beats.forEach((b,n)=>b.setAttribute('aria-pressed',n===idx));
    const [who,note]=notes[idx];
    if(get('note-name').textContent!==who){
      get('note-name').textContent=who;
      get('note').textContent=note;
    }
  }
  beats.forEach(b=>b.addEventListener('click',()=>seek(Number(b.dataset.mark))));
  frame.addEventListener('input',()=>seek(frame.valueAsNumber));seek(28);
  const recipes={
    preview:['zsh 重新出片.command preview','从已保存的骨架取出第 524 到 663 帧。','先确认小八答话、转头和吉伊劝阻三个动作都接上，再改工程。','输出 4.67 秒 MP4，只显示对白字幕。'],
    batch:['python3 batch.py','第一次运行，先从绑定工程提取动作，再分别合成海边列车和夏夜集市。','只换空景，骨架和动作都没改时，第二次可用 python3 batch.py --reuse 复用缓存。','同一段动作输出两个场景版本。在 output 中并排看脚底和人物遮挡。'],
    custom:['python3 batch.py --reuse --background "车站.png" "花店.png"','先跑一次「换两个场景」。把不带人物的 1600 × 900 不透明 PNG 放在工程根目录，文件名不能相同。','把命令中的文件名改为自己的图片名。换景会替换同名结果，先另存想保留的版本。','适合开阔的平坦地面。若有桌子或门挡住前景，要重新标注遮挡。'],
    edit:['zsh 重新出片.command edit','先备份工程。打开 output 里的小八与邻居.blend，选角色骨架，进入姿态模式。','调整手臂、头或耳朵并插入关键帧。保存后先试近景，满意再跑整片。','读取保存后的角色网格与骨架，重新计算全片。'],
    compose:['LAYERS=captions/plain.txt zsh 重新出片.command compose','已有完整缓存时，用这行命令隐藏黄色主标题，保留对白。','要改字，先编辑 captions/frames.json，再按字幕说明用 Node 和 Sharp 重建文字图层。改说话时间还要更新口型。','复用全片网格重新合成。只有短段缓存时，先运行一次 edit。'],
    story:['zsh 重新出片.command story','在工程副本里换好混音和口型用的工作音频，校准说话人、字幕时间与表情。','先在 story.py 重排镜头和动作，再从母版生成新工程。改变总时长还要同步修改帧数与导出区间。','从 base.blend 重建，另存工程和全片。手动改过的姿势要先写回动作脚本。']
  };
  const buttons=Array.from(page.querySelectorAll('[data-mode]'));
  const copy=get('copy'),cmd=get('command');
  function show(mode){
    buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    const [command,a,b,result]=recipes[mode];
    get('steps').replaceChildren(...[a,b].map((text,i)=>{
      const p=document.createElement('p'),num=document.createElement('b');
      num.textContent='0'+(i+1);p.append(num,document.createTextNode(text));return p;
    }));
    copy.textContent='复制命令';cmd.textContent=command;get('result').textContent=result;
  }
  buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.mode)));show('batch');
  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(cmd.textContent);copy.textContent='已复制'}
    catch{const range=document.createRange();range.selectNodeContents(cmd);const sel=window.getSelection();
      sel.removeAllRanges();sel.addRange(range);copy.textContent='已选中，请复制'}
  });
  function toSection(){
    if(location.hash==='#anim-reuse')requestAnimationFrame(()=>document.getElementById('anim-reuse').scrollIntoView());
    if(location.hash==='#animation')requestAnimationFrame(()=>window.scrollTo(0,0));
  }
  window.addEventListener('hashchange',toSection);toSection();
})();
