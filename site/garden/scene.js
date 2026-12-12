import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Botanical models in local XY, the camera looks down -Z.
function garden(){
const el=document.querySelector('#bouquets'),canvas=el.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
const scene=new T.Scene(),cam=new T.OrthographicCamera(-9,9,4,-4,0.1,70);
cam.position.z=24;
const PI=Math.PI, tau=PI*2,V=(...args)=>new T.Vector3(...args),C=hex=>new T.Color(hex);
let seed=4157;
const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const between=(a,b)=>a+(b-a)*rand();
const col=(a,b,p)=>C(a).lerp(C(b),p);
const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66});
const garden=new T.Group();scene.add(garden);
const sun=new T.DirectionalLight(0xfff1da,2.25);sun.position.set(-4,7,4);
const rim=new T.DirectionalLight(0xb2e6ff,2.5);rim.position.set(4,3,-4);
scene.add(sun,rim,new T.HemisphereLight(0xe1edff,0xafd499,1.63));
const beds=[],spots=[],dots=[];
let parts=[];
function add(g,paint,matrix){
  const p=g.attributes.position,cols=[];
  for(let i=0;i<p.count;i++){const c=typeof paint==='function'?paint(p.getX(i),p.getY(i),p.getZ(i),i):C(paint);cols.push(c.r,c.g,c.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.deleteAttribute('uv');
  if(matrix)g.applyMatrix4(matrix);
  parts.push(g);
}
function ball(x,y,z,r,t,d,color,m){
 const g=new T.SphereGeometry(1,8,6);g.scale(r,t,d);g.translate(x,y,z);add(g,color,m)
}
function compose(v,x,y,z){return new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z)).setPosition(v)}
function merge(group){
 const geometry=mergeGeometries(parts);group.add(new T.Mesh(geometry,mat));
 for(const p of parts)p.dispose();parts=[]
}
// Tapered lobes. Raised edges and a midrib catch different glints as the flower sways.
function petal(m,len,width,bend,base,tip,style,leaf=false){
 const a=[],indices=[],n=leaf?7:12,k=leaf?4:8,colors=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   const t=i/n,u=2*j/k-1, lobe=Math.pow(Math.max(0,Math.sin(PI*Math.pow(t,style===1?1.55:1.1))),style===3?.43:style===2?1.03:.66);
   const w=width*lobe+.001;
   const z=bend*t*t+Math.sin(t*PI)*len*.09+width*(leaf?Math.abs(u)*.44:u*u*.54)*lobe;
   a.push(u*w,len*t,z+Math.cos(u*9)*width*(style===3?.085:.029)*lobe);
   const c=col(base,tip,Math.min(.99,.035+.85*t*t+.10*Math.abs(u))).multiplyScalar(1+(j===k/2?.11:0));
   colors.push(c.r,c.g,c.b);
   if(i&&j){let b=i*(k+1)+j;indices.push(b-k-2,b-k-1,b,b-k-2,b,b-1)}
 }
 let g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();
 add(g,(x,y,z,i)=>new T.Color().fromArray(colors,i*3),m);
}
const strains=[
 // petal base, rim, core, petals, width, layers, petal shape
 [0xf32342,0xffaa89,0xffc340,7,.44,2,3],
 [0xfa8004,0xffee78,0x5a2415,17,.145,2,1],
 [0x7245ff,0xe6baff,0xffae08,6,.40,2,2],
 [0xff3983,0xffddda,0xffee79,9,.32,3,1],
 [0x087ede,0x80fff9,0x083960,5,.47,1,3],
 [0xd4dc8c,0xfffff9,0xff9e02,12,.22,1,1]
];
function blossom(pos,r,id,tilt){
 const m=compose(pos,between(-.8,-.1),tilt,between(-.45,.45));
 const [a,b,c,n,w,layers,shape]=strains[id];
 for(let l=0;l<layers;l++)for(let j=0;j<n;j++){
   const len=r*between(.92,1.06)*(1-l*.2), angle=(j+l*.45)*tau/n+between(-.045,.045);
   const mm=m.clone().multiply(new T.Matrix4().makeRotationZ(angle)).multiply(new T.Matrix4().makeTranslation(0,r*.042,l*r*.036));
   petal(mm,len,len*w,r*(.045+l*.26+between(-.12,.11)),col(a,b,.11*l),b,shape)
 }
 const hr=(id===1?.365:id===4?.155:.245)*r;
 ball(0,0,r*.125,hr,hr,hr*.7,c,m);
 for(let i=0;i<(r>.5?42:11);i++){
   const t=i*2.3999,k=Math.sqrt((i+.5)/(r>.5?42:11)),d=hr*k;
   const q=r*.032;
   ball(Math.cos(t)*d,Math.sin(t)*d,r*.13+hr*.72*Math.sqrt(1-k*k),q,q,q,i%3===0?0xffef8e:id===1?0xb66312:0xf89712,m);
 }
}
function stem(x,y,z,r,id){
 const end=V(x,y,z),start=V(x*.21,-.45,z*.6),ctrl=V(x*.8+between(-.67,.67),y*.55,z+.15);
 const curve=new T.QuadraticBezierCurve3(start,ctrl,end);
 add(new T.TubeGeometry(curve,12,.017+r*.023,5,false),(x,y)=>col(0x215237,0x9abc58,Math.max(0,y/5)));
 for(let j=0;j<5;j++){
   const p=curve.getPoint(.2+j*.116),s=(j%2?-1:1),len=between(.51,1.05)*(1-j*.06);
   petal(compose(p,between(-.7,.72),between(-.6,.5),s*between(.45,1.47)),len,len*between(.12,.26),.17,0x185637,j>=3?0x9dd757:0x329562,2,true);
 }
 blossom(end,r,id,between(-.45,.45)+x*.26);
}
for(let i=0;i<6;i++){
 const bed=new T.Group(),flowers=new T.Group(),h=[3.5,4.28,3.39,4.14,3.57,4.04][i];garden.add(bed);beds.push(bed);bed.add(flowers);
 const lean=i%2?-.12:.11;
 stem(lean,h,0,.99,i);stem(-.91,h*.72,.36,.48,i);stem(.84,h*.65,.64,.55,i);
 stem(.59,h*.86,-.45,.31,i);stem(-.57,h*.52,.8,.33,i);
 merge(flowers);spots.push({x:lean,y:h,bed,i});
 for(let j=0;j<109;j++){
   const x=between(-1.66,1.66),z=between(-1.8,2),y=between(-.88,.16);
   const len=between(.54,2.35)*(1.06-Math.abs(x)*.13-z*.083);
   const m=compose(V(x,y,z),between(-.6,.6),between(-1,1),-x*.32+between(-.71,.71));
   const tint=[0x39ae6b,0x258a58,0xb3d83d,0x568539,0x3eaf99,0x9bd04e][j%6];
   petal(m,len,len*between(.022,.15),between(-.32,.36),0x346439,col(0x436b40,tint,between(.25,1)),2,true);
   if(j%9===1){
    const p=V(0,len,0).applyMatrix4(m);
    for(let q=0;q<5;q++)ball(p.x+.056*Math.cos(q*tau/5),p.y+.056*Math.sin(q*tau/5),p.z,.041,.048,.04,strains[i][1]);
    ball(p.x,p.y,p.z+.024,.032,.032,.034,0xffc64b)
   }
 }
 merge(bed);
}
const coords=[];
for(let j=0;j<380;j++)coords.push(between(-11,11),between(-1,9),between(-4,3));
const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
const pollen=new T.Points(geom,new T.PointsMaterial({size:.021,transparent:true,color:0xffe99d,opacity:.68}));
scene.add(pollen);
const controls=[...el.querySelectorAll('.plot')];
let hover=-1,px=0,py=0,active=true,small=false,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let width,height,wx,wy;
function resize(){
 if(!el.clientWidth||!el.clientHeight)return;
 width=el.clientWidth;height=el.clientHeight;small=width<740;
 renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1));renderer.setSize(width,height,false);
 wx=small?9.3:18.6;wy=wx*height/width;
 cam.left=-wx/2;cam.right=wx/2;cam.top=wy;cam.bottom=0;cam.updateProjectionMatrix();
 spots.forEach(({bed,i,y})=>{
  const row=small&&i<3,cols=small?3:6;
  bed.position.set((i%cols-(cols-1)/2)*3.08,wy*(row?.5:0),row?-6:0);
  bed.scale.y=wy*(small?.49:1)/6.2;
  const b=controls[i];b.style.left=(100*(i%cols+.5)/cols)+'%';b.style.bottom=(row?52:3)+'%';
 });
 draw(0)
}
const obs=new ResizeObserver(resize);obs.observe(el);
el.addEventListener('pointermove',e=>{
 const rect=el.getBoundingClientRect();if(still)return;px=(e.clientX-rect.left)/width-.5;py=(e.clientY-rect.top)/height-.5
});
el.onpointerleave=()=>{px=py=0};
controls.forEach((b,i)=>{b.onpointerenter=b.onfocus=()=>hover=i;b.onpointerleave=b.onblur=()=>hover=-1});
let last=-100;
function draw(t){
 spots.forEach(({bed,i})=>{
   const flower=bed.children[0],v=flower.scale.x;
   flower.scale.setScalar(v+((i===hover?1.08:1)-v)*.18);
   flower.rotation.z=(still?0:Math.sin(t*.001+i*2)*.025)-px*.064;
   flower.rotation.y=(still?0:Math.sin(t*.00054+i)*.1)+px*.43;
   flower.rotation.x=py*.16;
 });
 pollen.position.y=Math.sin(t*.0004)*.26;pollen.position.x=Math.cos(t*.00036)*.25;
 renderer.render(scene,cam)
}
function animate(t){
 if(active&&!still&&!document.hidden&&t-last>32){last=t;draw(t)}
 requestAnimationFrame(animate)
}
new IntersectionObserver(entries=>active=entries[0].isIntersecting).observe(el);
resize();el.classList.add('ready');requestAnimationFrame(animate);
const watch=()=>{still=document.documentElement.classList.contains('paused');if(still){px=py=0;if(active&&width)draw(0)}};
new MutationObserver(watch).observe(document.documentElement,{attributes:true,attributeFilter:['class']});watch()
}
import {visitors} from './visitors.js';
try{visitors(document.querySelector('#meadow'))}catch(e){console.warn('Static map',e)}
let initialized=false;
const gardens=new IntersectionObserver(entries=>{
 if(!initialized&&entries[0].isIntersecting){
   initialized=true;gardens.disconnect();
   try{garden()}catch(e){console.warn('Static bouquet',e)}
 }
});
gardens.observe(document.querySelector('#bouquets'));
