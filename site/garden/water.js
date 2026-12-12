;(() => {
  const pool = document.querySelector('#aquarium');
  const canvas = pool?.querySelector('canvas.current');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const {sin, cos, PI, min, max} = Math;
  const tau = 2 * PI;
  const clamp = (v, low, high) => min(high, max(low, v));
  const mod = (v, n) => ((v % n) + n) % n;
  const slow = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  const rate = slow ? 24 : 30;
  let w=0, h=0, unit=1, time=0, last=0, frame=0, visible=false, running=false;
  const hand = {x:0, y:0, until:-1};
  const bubbles = [];
  const dust = Array.from({length:65}, (_,i)=>({
    x:mod(i*.61803,1), y:mod(i*.45731,1), size:.4+mod(i*.353,1)*1.35,
    speed:4+i%11, phase:i*2.399
  }));
  // Direction, lane, initial position, spacing and scale are shared within each school.
  const schools = [
    {dir:1, lane:.225, start:.72, scale:.48, speed:22, count:6, kind:'reef'},
    {dir:-1, lane:.328, start:.25, scale:.97, speed:34, count:3, kind:'sun'},
    {dir:1, lane:.431, start:.69, scale:.69, speed:41, count:4, kind:'reef'}
  ];
  for (const [number,s] of schools.entries()) {
    s.swimmers = Array.from({length:s.count}, (_,i)=>({
      phase:i*2.35+number*1.16, size:1-mod(i*1.61,1)*.26,
      x:0, y:0, dx:0, dy:0
    }));
  }
  function fill(path, color) { ctx.fillStyle=color; ctx.fill(path); }
  function disk(x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
  }
  // Solid vector parts are cached. The tail rotates at its base and foreshortens
  // with each stroke while the smaller pectoral fin moves on the opposite beat.
  const shapes = {
    fork:'M-16 -1Q-27 -7 -35 -8L-31 0L-35 8Q-25 7 -16 1Z',
    tail:'M-13 0Q-23 -8 -30 -8Q-34 0 -30 8Q-22 8 -13 0Z',
    sun:'M-20 0C-13 -21 10 -21 19 -3L24 0L19 3C10 19 -12 21 -20 0Z',
    brow:'M-16 -6Q-11 -21 -29 -22Q-2 -27 6 -13L-9 -9Z',
    saddle:'M-12 -10Q-4 -3 -9 11L-3 13Q4 0 -4 -15Z',
    mask:'M8 -13Q14 -9 17 -5Q13 4 12 10L7 13Q12 2 8 -13Z',
    belly:'M-12 9Q1 4 16 7Q4 20 -12 9Z',
    reef:'M-22 0Q-1 -23 22 0Q3 19 -22 0Z',
    dorsal:'M-12 -5Q-14 -15 -1 -14L9 -7Z',
    streak:'M-19 0Q0 -11 15 -4Q3 -7 -19 0Z',
    chin:'M-17 2Q2 5 19 2Q3 16 -17 2Z',
    fin:'M0 0Q-6 -2 -13 5Q-4 10 0 0Z'
  };
  for (const key in shapes) shapes[key] = new Path2D(shapes[key]);
  function fish(x,y,scale,direction,angle,phase,golden,alpha) {
    const beat = sin(phase);
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(x,y);
    ctx.scale(direction*scale,scale);
    ctx.rotate(angle + beat*.035);
    ctx.save();
    ctx.translate(-17,0);
    ctx.rotate(.36*beat);
    ctx.scale(.63+.37*Math.abs(cos(phase)),1);
    ctx.translate(17,0);
    fill(golden?shapes.tail:shapes.fork,golden?'#ff963c':'#ffe38c');
    ctx.restore();
    if (golden) {
      fill(shapes.brow,'#ffad37');
      fill(shapes.sun,'#ffce4d');
      fill(shapes.belly,'#fff2bb');
      fill(shapes.saddle,'#f78b44');
      fill(shapes.mask,'#215365');
      disk(12,-2,3.25,'#fff8dc');
      disk(13,-2,1.9,'#132e44');
    } else {
      fill(shapes.dorsal,'#1879a8');
      fill(shapes.reef,'#167fa4');
      fill(shapes.streak,'#65fae6');
      fill(shapes.chin,'#74e4da');
      disk(12,-2,2.65,'#edfff4');
      disk(13,-2,1.65,'#123650');
    }
    ctx.translate(5,0);
    ctx.rotate(.34*cos(phase+.6));
    fill(shapes.fin,golden?'#fff0a0':'#32c4c8');
    ctx.restore();
  }
  function swim(dt) {
    for (const s of schools) {
      const count = w<560 ? s.count-1 : s.count;
      const size = unit*s.scale;
      const gap = size*61;
      const run = w + count*gap + 50;
      const progress = s.dir*s.speed*unit*time;
      const lead = s.start*w;
      const ripple = 12*unit*sin(.69*time + s.lane*24);
      for (let i=0; i<count; i++) {
        const f = s.swimmers[i];
        // Wrap outside the viewport so a tail never disappears mid-stroke.
        const x = mod(lead + progress - s.dir*i*gap + 46, run)-46;
        const y = s.lane*h + ripple + size*(sin(f.phase)*23+sin(f.phase+time*1.12)*7);
        let ax=0, ay=0;
        if (time<hand.until) {
          const rx=x-hand.x, ry=y-hand.y;
          const distance=Math.hypot(rx,ry);
          const pressure=max(0,1-distance/(130*unit));
          ax=pressure*rx*.75;
          ay=pressure*(ry<0?-1:1)*55*unit;
        }
        // Damped acceleration gives a short startle and a slower return.
        const spring = (ax || ay) ? 58 : 13;
        f.dx+=(spring*(ax-f.x)-2*Math.sqrt(spring)*f.dx)*dt;
        f.dy+=(spring*(ay-f.y)-2*Math.sqrt(spring)*f.dy)*dt;
        f.x+=f.dx*dt;
        f.y+=f.dy*dt;
        const pitch = clamp((.12*cos(time*1.12+f.phase)+f.dy*.003)*s.dir,-.45,.45);
        fish(x+f.x,clamp(y+f.y,h*.115,h*.49),size*f.size,s.dir,pitch,
          time*(6.6+1.2*f.size)+f.phase,s.kind==='sun',s.scale<.5 ? .42 : .89);
      }
    }
  }
  function sphere(x,y,r,a) {
    ctx.globalAlpha=a;
    ctx.lineWidth=clamp(r*.11,.7,1.6);
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.strokeStyle='rgba(231,255,255,.83)';
    ctx.stroke();
    ctx.fillStyle='rgba(225,255,253,.12)';
    ctx.fill();
    disk(x-r*.35,y-r*.50,r*.20,'#f9ffff');
    if (r>6) disk(x+r*.48,y+r*.46,r*.1,'#caeded');
    ctx.globalAlpha=1;
  }
  function floatBubbles(dt) {
    for (let i=0; i<18; i++) {
      const right=i%2;
      const age=mod(time*(.064+.004*(i%4))+i*.157,1);
      const y0=h*(right ? .765 : .728);
      const x=w*(right?.89:.105)+unit*(sin(i*5+time*1.5)*7+cos(i*11)*9+sin(i+time*.5)*age*27);
      const opacity=min(1,age*16,(1-age)*6);
      sphere(x,y0*(1-age*.93),unit*(2.5+mod(i*3.74,6))*(.73+age*.62),opacity*.64);
    }
    for (let i=bubbles.length-1;i>=0;i--) {
      const b=bubbles[i];
      const age=time-b.start;
      if (age<0) continue;
      if (age>b.life || b.y<-18) {bubbles.splice(i,1);continue;}
      b.y-=b.speed*dt;
      b.x+=dt*(b.velocity*Math.exp(-2*age)+16*cos(age*4+i));
      sphere(b.x,b.y,b.r*min(1,.32+age*6),min(.92,(b.life-age)*2));
    }
  }
  function water() {
    const depth=h*.64;
    const light=ctx.createLinearGradient(0,0,0,depth);
    light.addColorStop(0,'rgba(255,255,222,.095)');
    light.addColorStop(1,'rgba(255,255,238,0)');
    ctx.fillStyle=light;
    for(let i=0;i<5;i++){
      const x=w*(.18+i*.185+.024*sin(time*.18+i));
      const span=w*(i%2 ? .025 : .067);
      const offset=depth*(.32+.04*cos(time*.24));
      ctx.beginPath();
      ctx.moveTo(x,0);ctx.lineTo(x+span,0);
      ctx.lineTo(x+span*1.65-offset,depth);ctx.lineTo(x-offset-span*.4,depth);ctx.fill();
    }
    for(const d of dust){
      if (w<550 && d.phase>85) break;
      ctx.globalAlpha=.33+.22*sin(time*1.23+d.phase);
      disk(d.x*w+unit*15*sin(time*.56+d.phase),mod(d.y*h-time*d.speed,h),unit*d.size,'#fbfff0');
    }
    ctx.globalAlpha=1;
  }
  function draw(dt) {
    ctx.clearRect(0,0,w,h);
    water();
    swim(dt);
    floatBubbles(dt);
  }
  function animate(now) {
    if (!running) return;
    frame=requestAnimationFrame(animate);
    if (last && now-last<1000/rate-1) return;
    const dt=last ? min((now-last)*.001,.066) : 0;
    last=now;
    time+=dt;
    draw(dt);
  }
  function sync() {
    const active=visible && !document.hidden && !document.documentElement.classList.contains('paused')
      && w>0 && h>0;
    if (running===active) return;
    running=active;
    last=0;
    if (running) frame=requestAnimationFrame(animate);
    else {cancelAnimationFrame(frame); hand.until=-1;}
  }
  function resize(){
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if (width===w && height===h) return;
    w=width;h=height;
    if (w && h) {
      const ratio=min(devicePixelRatio||1,slow?1.2:2,Math.sqrt((slow?950000:2150000)/(w*h)));
      unit=clamp(min(w/840,h/740),.66,1.22);
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      bubbles.length=0;
      draw(0);
    }
    sync();
  }
  function pointer(e) {
    if (!running || e.isPrimary===false) return;
    const box=canvas.getBoundingClientRect();
    hand.x=(e.clientX-box.left)*w/box.width;
    hand.y=(e.clientY-box.top)*h/box.height;
    hand.until=time+(e.pointerType==='touch' ? .5 : 1.2);
  }
  pool.addEventListener('pointermove',pointer,{passive:true});
  pool.addEventListener('pointerdown',pointer,{passive:true});
  pool.addEventListener('pointerleave',()=>{hand.until=-1;});
  pool.addEventListener('click',e=>{
    if (!running || e.defaultPrevented || e.target.closest('a,button,input,select,textarea,summary,[role="button"]')) return;
    pointer(e);
    for (let i=0;i<8;i++) {
      bubbles.push({x:hand.x,y:hand.y,r:(4+Math.random()*10)*unit,
        velocity:(Math.random()-.5)*132,speed:60+Math.random()*67,
        life:1.5+Math.random()*1.9,start:time+i*.046});
    }
    if (bubbles.length>48) bubbles.splice(0,bubbles.length-48);
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(canvas);
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  resize();
})();
