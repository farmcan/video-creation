import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(...xyz)=>new T.Vector3(...xyz);
const {sin,cos,exp,atan2}=Math;
const {clamp,lerp}=T.MathUtils;
const tau=Math.PI*2;

// Each pair of paper wings shares a mesh. Fold ridges run from the joint to
// the scalloped edge. The coloured panels, veins and border share vertices.
function wing(kind){
  const [ink,base,light,patch,spot]=[
    [0x532137,0xf3401b,0xffab24,0xffdc60,0xfffadb],
    [0x172457,0x315be9,0x18dcf5,0xbbfff1,0xffcc4a],
    [0xb82d60,0xff9a45,0xffed97,0xfffeea,0xfffaf1]
  ][kind].map(c=>new T.Color(c));
  const points=[],colors=[];
  function triangle(a,b,c,paint){
    points.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(paint.r,paint.g,paint.b);
  }
  function disc(p,r,color){
    const rim=t=>V(p.x+r*cos(t),p.y+r*sin(t),p.z);
    for(let i=0;i<10;i++)triangle(p,rim(i*tau/10),rim((i+1)*tau/10),color);
  }
  function fan(fore,outline){
    const root=V(.02,fore?.035:-.025,fore?.07:0);
    const edge=outline.map(([x,y],i)=>V(x,y,root.z+.1*x*x+.012*(i%2)));
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i],fold=a.clone().lerp(b,.5);
      fold.x+=.034;fold.y+=fore?.014:-.044;fold.z+=.067;
      // A ridge catches the light on one side and casts the other into shade.
      for(const [side,sign] of [[a,1],[b,-1]]){
        const pick=(p,t)=>root.clone().lerp(p,t);
        const vein=side.clone().lerp(fold,kind===0?.13:.052);
        const stripe=fore?(kind===1?.64:.74):.76;
        const near=pick(vein,.24),mid=pick(fold,.23);
        const far=pick(vein,stripe),tip=pick(fold,stripe+.072);
        const tone=c=>c.clone().multiplyScalar(sign>0?1:.73);
        const color=fore&&i>=4?patch:light;
        triangle(root,side,vein,ink);
        triangle(root,near,mid,tone(base));
        triangle(near,mid,tip,tone(color));
        triangle(near,far,tip,tone(i%2?color:base));
        triangle(far,tip,fold,ink);
        triangle(far,fold,vein,ink);
      }
      const dot=root.clone().lerp(fold,fore?.879:.899);
      dot.z+=.008;
      if(fore&&i>1&&i<edge.length-1)disc(dot,i===3?.042:.03,spot);
      if(!fore&&i>1&&i<edge.length-1){
        disc(dot,.035,kind===1?spot:patch);
        if(i===3){
          const eye=root.clone().lerp(fold,.59);
          eye.z+=.01;
          disc(eye,.092,ink);eye.z+=.008;disc(eye,.056,kind===2?patch:spot);
        }
      }
    }
  }
  fan(false,[[.57,.05],[.72,-.15],[.67,-.39],[.52,-.54],[.31,-.59],[.12,-.47],[.05,-.2]]);
  if(kind===1)triangle(V(.34,-.53,.019),V(.53,-.46,.027),V(.38,-.91,.08),ink);
  fan(true,[[.09,.21],[.46,.55],[.78,.75],[.98,kind===2?.68:.8],[.94,.44],[.82,.14],[.67,-.06],[.19,-.12]]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

function body(){
  const parts=[];
  function bead(x,y,z,w,h){
    parts.push(new T.SphereGeometry(1,8,6).scale(w,h,w).translate(x,y,z));
  }
  bead(0,-.14,.078,.05,.33);
  bead(0,.09,.09,.075,.16);
  bead(0,.24,.089,.07,.068);
  for(const s of [-1,1]){
    const tip=V(s*.19,.5,.14);
    const arc=new T.QuadraticBezierCurve3(V(0,.24,.09),V(s*.05,.49,.14),tip);
    parts.push(new T.TubeGeometry(arc,6,.012,4,false));
    bead(tip.x,tip.y,tip.z,.027,.03);
  }
  return mergeGeometries(parts);
}

function pollen(){
  // A single point pass: warm luminous cores surrounded by soft, fading halos.
  const xyz=[];
  for(let i=0;i<36;i++)xyz.push((i*.61803+.12)%1,.55+.39*((i*.3157+.16)%1),i);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const m=new T.ShaderMaterial({
    uniforms:{clock:{value:0},size:{value:new T.Vector2()},ratio:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock, ratio;
      uniform vec2 size;
      varying float glow;
      void main(){
        float i=position.z, t=clock*(.53+.31*sin(i))+i*9.75;
        vec2 p=position.xy*size + vec2(16.*sin(t),21.*cos(.84*t)+8.*sin(t*1.54));
        glow=.19+.8*pow(.5+.5*sin(i*4.+clock*1.84),2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,-90.,1.);
        gl_PointSize=ratio*(13.+11.*glow+4.*sin(i));
      }`,
    fragmentShader:`
      varying float glow;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=length(p);
        float core=1.-smoothstep(.09,.25,r);
        float rays=max(0.,1.-min(abs(p.x),abs(p.y))*10.)*max(0.,1.-r*1.25);
        gl_FragColor=vec4(1.,.82+.18*core,.32+.51*core,glow*min(1.,core+.92*rays+.61*max(0.,1.-r)*(1.-r)));
      }`
  });
  const dots=new T.Points(g,m);dots.frustumCulled=false;
  return dots;
}

export function visitors(el){
  if(!el||el.querySelector('canvas.visitors'))return;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const canvas=renderer.domElement;
  canvas.className='visitors';canvas.setAttribute('aria-hidden','true');el.append(canvas);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,0,-1,1,800);
  cam.position.z=300;
  const key=new T.DirectionalLight(0xfff3dc,1.85);
  key.position.set(-4,5,7);
  const dust=pollen();
  scene.add(key,new T.HemisphereLight(0xffffff,0xffd9cd,2.38),dust);
  const paper=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const thorax=body(),velvet=new T.MeshLambertMaterial({color:0x321b36});
  const swarm=[0,1,2].map(i=>{
    const group=new T.Group(),g=wing(i);
    const right=new T.Mesh(g,paper),left=new T.Mesh(g,paper);
    left.scale.x=-1;
    group.add(left,right,new T.Mesh(thorax,velvet));scene.add(group);
    return {group,left,right,i,heading:0,rest:0};
  });
  let w=1,h=1,clock=0,target=null;
  // Screen coordinates, with separate flight corridors beside and below the title.
  function fly(b,dt){
    const {group,left,right,i}=b,t=clock*(.58+i*.057)+i*2;
    const x=clamp([.184+.095*sin(t)+.034*cos(2.35*t),.814+.098*cos(t)+.042*sin(t*1.61),.48+.19*sin(t*.68)][i]*w,30,w-30);
    const y=[.53+.117*sin(t*.89)+.039*cos(2.7*t),.53+.132*cos(t*.81)+.032*sin(2.42*t),.72+.088*cos(t*1.45)][i]*h;
    const pos=group.position;
    const landing=target?.bird===b;
    const dx=(landing?target.x:x)-pos.x,dy=(landing?target.y:y)+pos.y;
    const speed=landing?5.4:3.6;
    const alpha=dt?Math.min(1-exp(-dt*speed),dt*Math.max(440,w*.88)/(Math.hypot(dx,dy)||1)):1;
    pos.x+=dx*alpha;pos.y-=dy*alpha;
    const rest=landing&&Math.hypot(dx,dy)<10;
    b.rest+=((rest?1:0)-b.rest)*(1-exp(-6*dt));
    const heading=clamp(-atan2(dx,Math.max(12,12-dy)),-1.13,1.13);
    b.heading=dt?lerp(b.heading,heading,1-exp(-3.7*dt)):[-.43,.52,-.39][i];
    const phase=clock*(16+i*1.94)+i*3.71+.68*sin(5*t);
    const beat=sin(phase)*(.43+.22*cos(t*2.84));
    const open=lerp(.43+beat,.31+.105*sin(4*t),b.rest);
    left.rotation.y=open;right.rotation.y=-open;
    group.rotation.set(-.34+.17*sin(2*t)+.11*beat,.26*cos(t*1.8),b.heading,'ZYX');
    group.scale.setScalar(clamp(w*.039,26,50)*[1,.88,.74][i]*(1+.05*sin(t)));
    pos.z=20*i+4*sin(t*.7);
  }
  function draw(dt){
    clock+=dt;
    if(target&&clock>=target.until)target=null;
    for(const b of swarm)if(b.group.visible)fly(b,dt);
    dust.material.uniforms.clock.value=clock;
    renderer.render(scene,cam);
  }
  function size(){
    w=el.clientWidth;h=el.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,1.8,Math.sqrt(1700000/(w*h)));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    cam.right=w;cam.bottom=-h;cam.updateProjectionMatrix();
    dust.material.uniforms.size.value.set(w,h);
    dust.material.uniforms.ratio.value=ratio;
    dust.geometry.setDrawRange(0,clamp(Math.round(w/38),12,36));
    swarm[2].group.visible=w>570;
    target=null;draw(0);
  }

  const sky=el.closest('.sky')||el;
  let onscreen=false,frame=0,last=0;
  function point(e){
    if(!frame||!e.isPrimary)return;
    const rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    if(x<0||x>w||y<0||y>h)return;
    const drag=e.type==='pointermove'&&e.buttons===1&&target?.tap;
    const tap=e.type==='pointerdown'||drag;
    if(!tap&&e.pointerType!=='mouse')return;
    const distance=b=>Math.hypot(x-b.group.position.x,y+b.group.position.y);
    const nearest=swarm.filter(b=>b.group.visible).reduce((a,b)=>distance(a)<distance(b)?a:b);
    if(!tap&&((target&&target.tap)||distance(nearest)>85))return;
    target={bird:drag?target.bird:nearest,x:clamp(x,19,w-19),y:clamp(y,19,h-19),tap,until:clock+(tap?3:1.15)};
  }
  sky.addEventListener('pointerdown',point,{passive:true});
  sky.addEventListener('pointermove',point,{passive:true});
  function animate(now){
    if(now-last>=31){draw(Math.min(.075,(now-last)*.001));last=now}
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    const run=onscreen&&!document.hidden&&!document.documentElement.classList.contains('paused');
    if(!run&&frame){cancelAnimationFrame(frame);frame=0}
    if(run&&!frame){last=performance.now();frame=requestAnimationFrame(animate)}
  }
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;sync()}).observe(el);
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextrestored',size);
}
