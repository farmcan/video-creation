;(() => {
  const root = document.getElementById('bedFlowers');
  if (!root) return;
  const find = (q, node = document) => node.querySelector(q);
  const many = (q, node = document) => Array.from(node.querySelectorAll(q));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stages = ['灵感', '试稿', '作品', '研究'];
  // Each variety has a shadow, middle, highlight and a contrasting pollen colour.
  const varieties = {
    ip:     ['#bf3845', '#ff756b', '#ffada0', '#ffc544'],
    film:   ['#e1831c', '#ffbe36', '#ffe583', '#a75336'],
    basket: ['#7443b0', '#ac81eb', '#dcc6ff', '#ffd465'],
    game:   ['#bb437f', '#f585b6', '#ffcae5', '#faba35'],
    study:  ['#14689a', '#36bce7', '#9cefff', '#ffcf52'],
    guide:  ['#699734', '#badb53', '#f2fa99', '#f7a125']
  };
  const repeat = (n, paint) => Array.from({length:n}, (_,i)=>paint(i)).join('');
  const path = (fill,d) => '<path fill="'+fill+'" d="'+d+'"/>';
  const dot = (fill,x,y,r) => '<circle fill="'+fill+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const group = (tr,shape) => '<g transform="'+tr+'">'+shape+'</g>';
  const svg = (box,s) => '<svg aria-hidden="true" focusable="false" viewBox="'+box+'">'+s+'</svg>';
  const rotate = (angle,shape) => group('rotate('+angle+')',shape);
  const move = (x,y,shape) => group('translate('+x+' '+y+')',shape);
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(cls, text, label) {
    const b = node('button',cls,text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label',label);
    return b;
  }
  function bud(type, colors, small=false) {
    const [shade,mid,light,gold] = colors;
    if (type===0) return path(shade,'M0 28C-32 22-31 -12-26 -24L-11 -14L0 -32L12 -16L25 -26Q36 17 0 28')
      +path(light,'M-21 -20L-10 -12L1 -30Q24 -9 8 20Q-14 21 -21 -20')
      +path(mid,'M-27 -23Q1 -7 10 17Q18 -3 25 -25Q35 16 0 27Q-32 19 -27 -23')
      +path(shade,'M0 27C10 6 12 -4 25 -24Q30 16 0 27')
      +path('#3b8351','M0 31Q-16 26 -21 16L-4 24L0 13L4 24L21 17Q12 29 0 31');
    if (type===3) return path('#388759','M-1 30L-2 -30H2L1 30')
      +repeat(6,i=>group('translate(0 '+(24-i*9)+') scale('+(i%2?-1:1)+' 1) scale('+(1-i*.07)+')',
        path(shade,'M0 4Q-28 5 -28 -21Q-2 -22 0 4')+path(i%2?mid:light,'M0 3Q-20 -2 -28 -21Q-4 -21 0 3')))
      +path(mid,'M0 -19Q-15 -25 0 -41Q15 -25 0 -19')+dot(gold,0,-33,3);
    const count = type===1 ? 5 : 12;
    const petals = repeat(count,i=>rotate(i*360/count, type===1
      ? path(i%2?mid:light,'M0 4C-34 -10 -18 -42 0 -30C16 -42 32 -12 0 4')+path(mid,'M0 4Q-4 -18 0 -30C16 -42 32 -12 0 4')
      : path(i%2?mid:light,'M0 4Q-23 -26 0 -37Q20 -24 0 4')+path(shade,'M0 0Q-8 -13 0 -24Q9 -12 0 0')));
    return move(0,3,rotate(4,petals).replaceAll(light,shade).replaceAll(mid,shade))+petals
      +dot(gold,0,0,type===1?10:15)
      +(small ? dot('#fff3bc',-2,-3,4) : repeat(7,i=>rotate(i*360/7,dot('#fff4c6',0,-(type===1?7:11),1.8)))+dot('#ffedab',-2,-2,3));
  }
  const leaf = path('#40935a','M0 0Q-8 -25 -39 -22Q-30 5 0 0')+path('#8bc862','M0 0Q-7 -24 -39 -22Q-19 -15 0 0');
  function flower(type,i,palette,small=false) {
    const arch = [6,-9,8,3,-8,-5,10][i%7];
    const height = [81,96,75,90,69,92,78][i%7] + (type===3?-5:0);
    const bend = i%2?1:-1;
    const stem = '<path d="M0 0 Q'+(-arch*1.85)+' -38 '+arch+' '+(-height)+'" stroke="#387955" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    const leaves = group('translate('+(-arch*.4)+' -24) scale('+bend+',1) rotate(-9)',leaf)
      +group('translate(0 '+(-height*.49)+') scale('+(-bend*.84)+',.86) rotate(13)',leaf);
    const pollen = small ? '' : repeat(8,j=>rotate(j*45+10,
      '<g class="bf-dust">'+dot(j%2?palette[1]:palette[3],0,-38,j%2?3:2.3)+'</g>'));
    const head = move(arch,-height,rotate(arch*1.55,'<g class="bf-floret">'+bud(type,palette,small)+'</g>'+pollen));
    const grass = path('#85ba5b','M-17 0Q-31 -16 -26 -20Q-9 -12 -4 0M6 0Q11 -24 26 -25Q23 -10 17 0');
    return '<g class="bf-sprout" style="--bf-wait:'+Math.min(i*32,360)+'ms">'+stem+leaves+head+grass+'</g>';
  }
  function stage(card) {
    const state = card.dataset.stage;
    if (stages.includes(state)) return stages.indexOf(state);
    const kind = find('.kind',card)?.textContent || '';
    if (/研究|方法|规则|索引|参考/.test(kind)) return 3;
    if (/静态|发布记录|作品|成片|演示片|上线/.test(kind)) return 2;
    if (/灵感|选题|段子/.test(kind)) return 0;
    return 1;
  }
  function collect(section, terms) {
    const id = section.id;
    const ideas = many('#bank article[data-bed]').filter(a=>a.dataset.bed===id);
    const entries = [...many('article.item',section),...ideas]
      .filter(a=>terms.every(term=>(a.textContent+' '+(a.dataset.key||'')).toLowerCase().includes(term)))
      .map(card=>({
        card, title:find('h4,h3',card).textContent, message:find('p',card)?.textContent,
        seed:card.hasAttribute('data-bed'), type:stage(card)
      }));
    const tab = many('#tabs button').find(b=>b.dataset.id===id);
    return {id,entries,tab,name:tab?.textContent||id,colors:varieties[id]||varieties.ip};
  }
  function overview(beds) {
    const row = node('div','bf-index');
    for (const bed of beds) {
      const {name,colors,entries,tab} = bed;
      const b = button('bf-plot','',name+'花圃，'+entries.length+' 条，点开浏览');
      // A small bouquet represents the theme. The detailed bed contains every individual entry.
      const coords = [[35,127,.53,-16],[149,126,.54,14],[87,131,.85,0],[59,137,.62,-7],[121,138,.66,7]];
      const art = coords.slice(0,Math.min(5,entries.length)).map(([x,y,k,r],i)=>
        move(x,y,rotate(r,group('scale('+k+')',flower(entries[i].type,i+1,colors,true))))).join('');
      b.innerHTML = svg('0 0 180 148','<ellipse cx="90" cy="134" rx="84" ry="11" fill="#558a4333"/>'+art);
      b.append(node('strong','',name),node('small','',entries.length+' 条　↗'));
      b.addEventListener('click',()=>{
        const search = find('#q');
        const term = search?.value;
        tab?.click();
        if (term && search.value!==term) {
          search.value=term;
          search.dispatchEvent(new Event('input',{bubbles:true}));
        }
        const first = find('.bf-pick',root);
        if (first) first.focus({preventScroll:true});
        if (root.getBoundingClientRect().top < 55) root.scrollIntoView({block:'start'});
      });
      row.append(b);
    }
    root.append(row);
  }
  function openCard(entry) {
    const {card,seed} = entry;
    if (seed) find('#commonIdeas')?.click();
    const details = find('details',card);
    if (details) details.open=true;
    card.tabIndex=-1;
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'center'});
    card.classList.remove('bf-arrived');
    requestAnimationFrame(()=>card.classList.add('bf-arrived'));
  }
  function detail(bed) {
    const {name,entries,colors} = bed;
    const top = node('div','bf-top');
    top.append(node('strong','',name+'花圃'),node('small','bf-counter'));
    const legend = node('div','bf-legend');
    stages.forEach((label,i)=>{
      if (!entries.some(entry=>entry.type===i)) return;
      const icon = node('span','');
      icon.innerHTML = svg('-42 -44 84 88',bud(i,colors,true));
      icon.append(label);
      legend.append(icon);
    });
    top.append(legend);
    const strip = node('div','bf-strip');
    const prev = button('bf-arrow','←','上一朵');
    const next = button('bf-arrow','→','下一朵');
    const preview = node('div','bf-preview');
    const content = node('div','bf-copy');
    const jump = button('bf-jump');
    content.setAttribute('aria-live','polite');
    preview.append(content,jump);
    const controls = node('div','bf-arrows');
    controls.append(prev,next);
    top.append(controls);
    let selected = 0;
    const picks = entries.map(({title,type,card,seed},i)=>{
      const source = seed?'灵感本':'创作目录';
      const b = button('bf-pick','',source+' · '+stages[type]+' · '+title);
      b.title = title;
      if (card.id) b.dataset.target=card.id;
      b.innerHTML = svg('-59 -148 118 154',flower(type,i,colors));
      b.append(node('span','bf-caption',title));
      if (entries.some(other=>other.title===title && other.card!==card))
        b.append(node('small','bf-origin',source));
      b.addEventListener('click',()=>choose(i,true));
      strip.append(b);
      return b;
    });
    function choose(index,reveal) {
      selected = (index+picks.length)%picks.length;
      const b = picks[selected];
      const {title,type,message,card,seed} = entries[selected];
      picks.forEach(p=>p.setAttribute('aria-pressed',String(p===b)));
      find('.bf-counter',top).textContent = (selected+1)+' / '+picks.length;
      const state = seed?'灵感本':find('.kind',card)?.textContent||'创作目录';
      content.replaceChildren(node('small','',stages[type]+' · '+state),node('strong','',title),node('p','',message));
      jump.textContent=seed?'展开灵感 ↓':find('.watch',card)?'播放成片 ▶':'查看条目 ↓';
      jump.setAttribute('aria-label',jump.textContent+' '+title);
      if (reveal) {
        const x = b.getBoundingClientRect().left - strip.getBoundingClientRect().left;
        const target = x + (b.clientWidth-strip.clientWidth)/2;
        strip.scrollBy({left:target,behavior:reduced.matches?'instant':'smooth'});
        if (!reduced.matches && b.animate) {
          find('.bf-floret',b).animate([
            {transform:'scale(.64,.93) rotate(-8deg)'},{transform:'scale(1.19) rotate(7deg)',offset:.58},{transform:'scale(1)'}
          ],{duration:510,easing:'ease-out'});
          many('.bf-dust',b).forEach((grain,j)=>grain.animate([
            {opacity:0,transform:'translateY(12px)'},
            {opacity:1,offset:.42},
            {opacity:0,transform:'translateY(-'+(14+j%3*7)+'px)'}
          ],{delay:90+j*9,duration:510,easing:'ease-out'}));
        }
      }
    }
    jump.addEventListener('click',()=>{const link=find('.watch',entries[selected].card);if(link)link.click();else openCard(entries[selected])});
    prev.addEventListener('click',()=>choose(selected-1,true));
    next.addEventListener('click',()=>choose(selected+1,true));
    strip.addEventListener('keydown',e=>{
      if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const i = picks.indexOf(e.target);
      choose({ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:picks.length-1}[e.key],true);
      picks[selected].focus({preventScroll:true});
    });
    controls.hidden = picks.length<2;
    root.append(top,strip,preview);
    choose(0,false);
  }
  root.setAttribute('aria-label','主题花圃');
  window.renderBed = (id='all')=>{
    const terms=(find('#q')?.value||'').trim().toLowerCase().split(/\s+/);
    const beds=many('.shelf').filter(s=>id==='all'||s.id===id).map(s=>collect(s,terms)).filter(b=>b.entries.length);
    root.replaceChildren();
    root.hidden=!beds.length;
    if (root.hidden) return;
    if (id==='all') overview(beds);
    else detail(beds[0]);
  };
})();
