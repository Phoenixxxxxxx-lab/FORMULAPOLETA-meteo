/* Формула полёта. Метеорология – 3D-модели (three.js r128).
   Один общий WebGL-контекст на всю страницу: каждая модель рисуется в нём и копируется в свой холст,
   поэтому моделей на странице может быть сколько угодно. Модель работает, только пока видна. */
(()=>{'use strict';
const T=window.THREE;const F3={};window.F3D=F3;
let R=null,RC=null,OK=null;
F3.ok=()=>{if(OK!==null)return OK;try{const c=document.createElement('canvas');OK=!!(T&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){OK=false}return OK};
const MOB=matchMedia('(max-width:700px),(pointer:coarse)').matches;
F3.mob=MOB;
const DPR=()=>Math.min(devicePixelRatio||1,MOB?1.5:2);
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
F3.rm=RM;
function ren(){if(R)return R;RC=document.createElement('canvas');
 R=new T.WebGLRenderer({canvas:RC,antialias:true,alpha:true,powerPreference:'high-performance'});
 R.setPixelRatio(1);R.setScissorTest(true);R.setClearColor(0x000000,0);return R}

/* ---------- цикл кадров ---------- */
const views=new Set();let running=false,last=0;
const rq=f=>(window.FP&&FP.raf)?FP.raf(f):requestAnimationFrame(f);
function loop(t){let any=false;const dt=Math.min(.06,Math.max(0,(t-(last||t))/1000));last=t;
 for(const v of views){if(!v.on||document.hidden||!v.host.isConnected||!v.host.offsetParent)continue;any=true;try{draw(v,t/1000,dt)}catch(e){console.error(e);v.on=false}}
 if(any)rq(loop);else{running=false;last=0}}
F3.kick=()=>{if(!running){running=true;rq(loop)}};
document.addEventListener('visibilitychange',F3.kick);document.addEventListener('fp-tab',()=>setTimeout(F3.kick,60));
const V=new T.Vector3();
function draw(v,t,dt){const w=v.cv.clientWidth,h=v.cv.clientHeight;if(!w||!h)return;const d=DPR(),pw=Math.round(w*d),ph=Math.round(h*d);
 const r=ren();const s=r.getSize(new T.Vector2());if(s.x<pw||s.y<ph)r.setSize(Math.max(s.x,pw),Math.max(s.y,ph),false);
 if(v.cv.width!==pw||v.cv.height!==ph){v.cv.width=pw;v.cv.height=ph}
 const o=v.orb;if(o){const k=1-Math.pow(.0015,dt);o.yaw+=(o.gy-o.yaw)*k;o.pitch+=(o.gp-o.pitch)*k;o.dist+=(o.gd-o.dist)*k;o.t.lerp(o.gt,k);
  if(o.auto&&!o.drag&&!RM())o.gy+=o.auto*dt;
  v.C.position.set(o.t.x+o.dist*Math.cos(o.pitch)*Math.sin(o.yaw),o.t.y+o.dist*Math.sin(o.pitch),o.t.z+o.dist*Math.cos(o.pitch)*Math.cos(o.yaw));v.C.lookAt(o.t)}
 v.C.aspect=w/h;v.C.updateProjectionMatrix();
 if(v.tick)v.tick(t,dt,v);
 r.setViewport(0,0,pw,ph);r.setScissor(0,0,pw,ph);r.clear();r.render(v.S,v.C);
 const H=RC.height;v.g.clearRect(0,0,pw,ph);v.g.drawImage(RC,0,H-ph,pw,ph,0,0,pw,ph);
 for(const L of v.labels){if(L.hide){L.el.style.opacity=0;continue}
  if(L.obj)L.obj.getWorldPosition(V);else V.copy(L.pos);if(L.off)V.add(L.off);V.project(v.C);
  const vis=V.z<1&&V.x>-1.2&&V.x<1.2&&V.y>-1.2&&V.y<1.2;L.el.style.opacity=vis?(L.op??1):0;
  if(vis)L.el.style.transform=`translate(${((V.x+1)/2*w).toFixed(1)}px,${((1-V.y)/2*h).toFixed(1)}px) translate(-50%,-100%)`}}

/* ---------- сцена ---------- */
F3.view=(host,o={})=>{host.classList.add('f3');
 const cv=document.createElement('canvas');cv.className='f3-cv';cv.setAttribute('aria-hidden','true');host.appendChild(cv);
 const lab=document.createElement('div');lab.className='f3-lab';host.appendChild(lab);
 const S=new T.Scene();const C=new T.PerspectiveCamera(o.fov||38,1,o.near||.05,o.far||3000);
 S.add(new T.HemisphereLight(0xdfe8ff,0x2a2620,.7));
 const sun=new T.DirectionalLight(0xffffff,.95);sun.position.set(5,8,6);S.add(sun);
 const fill=new T.DirectionalLight(0xC6F432,.18);fill.position.set(-6,2,-4);S.add(fill);
 const v={host,cv,g:cv.getContext('2d'),S,C,sun,labels:[],on:false,tick:null,lab};
 if(o.orbit!==false){v.orb={yaw:o.yaw??.6,pitch:o.pitch??.22,dist:o.dist??10,t:new T.Vector3(...(o.target||[0,0,0])),auto:o.auto??0,minP:o.minP??-.2,maxP:o.maxP??1.2};
  Object.assign(v.orb,{gy:v.orb.yaw,gp:v.orb.pitch,gd:v.orb.dist,gt:v.orb.t.clone()});
  let px=0,py=0,id=null;
  cv.addEventListener('pointerdown',e=>{id=e.pointerId;px=e.clientX;py=e.clientY;v.orb.drag=true;if(e.pointerType!=='touch')cv.setPointerCapture(id);cv.classList.add('drag')});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;
   v.orb.gy-=dx*.008;if(e.pointerType!=='touch')v.orb.gp=Math.max(v.orb.minP,Math.min(v.orb.maxP,v.orb.gp+dy*.006));F3.kick()});
  const up=()=>{id=null;v.orb.drag=false;cv.classList.remove('drag')};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('dblclick',()=>{v.orb.gy=o.yaw??.6;v.orb.gp=o.pitch??.22});
  const hint=document.createElement('div');hint.className='f3-hint';hint.textContent=MOB?'Проведите пальцем вбок, чтобы повернуть':'Потяните мышью, чтобы повернуть';host.appendChild(hint)}
 v.label=(txt,obj,off,cls)=>{const el=document.createElement('span');el.className='f3-t'+(cls?' '+cls:'');el.innerHTML=txt;lab.appendChild(el);
  const L={el,off:off?new T.Vector3(...off):null};if(obj&&obj.isObject3D)L.obj=obj;else if(obj&&obj.isVector3)L.pos=obj.clone();else L.pos=new T.Vector3(...obj);v.labels.push(L);return L};
 new IntersectionObserver(es=>{v.on=es[0].isIntersecting;if(v.on)F3.kick()},{rootMargin:'80px'}).observe(host);
 views.add(v);return v};
/* модель создаётся, только когда к ней подъехали */
F3.lazy=(host,build)=>{if(!F3.ok()){host.classList.add('f3','f3-no');host.innerHTML='<p>3D-модель недоступна в этом браузере: не включён WebGL.</p>';return}
 const io=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io.disconnect();try{build(host)}catch(e){console.error(e)}},{rootMargin:'300px'});io.observe(host)};

/* ---------- материалы ---------- */
const MS=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.05},o));
F3.M={white:MS(0xF2F3F1,{roughness:.38}),grey:MS(0xB9BEC4,{roughness:.45,metalness:.25}),dark:MS(0x2A2E33,{roughness:.6}),
 black:MS(0x16181B,{roughness:.75}),glass:MS(0x0E1A24,{roughness:.08,metalness:.6}),lime:MS(0xC6F432,{roughness:.5,emissive:0x3a4a08,emissiveIntensity:.35}),
 metal:MS(0x8E959C,{roughness:.32,metalness:.7}),tire:MS(0x111111,{roughness:.9}),gold:MS(0xC8A24A,{roughness:.35,metalness:.8}),
 panel:MS(0x1E3557,{roughness:.3,metalness:.5,side:T.DoubleSide}),latex:MS(0xF4F1EA,{roughness:.6,transparent:true,opacity:.92}),
 cloud:MS(0xFFFFFF,{roughness:1,emissive:0x8a95a5,emissiveIntensity:.25}),snow:MS(0xF4F7FA,{roughness:.9}),rock:MS(0x3E3A36,{roughness:1,flatShading:true})};
const M=F3.M;

/* ---------- геометрия ЛА: фюзеляж, крыло, мотогондола ---------- */
const lerp=(a,b,k)=>a+(b-a)*k;
function prof(P,t){for(let i=1;i<P.length;i++)if(t<=P[i][0]){const a=P[i-1],b=P[i],k=(t-a[0])/(b[0]-a[0]||1),s=k*k*(3-2*k),m=(a[3]===undefined?1:a[3]);
 return [lerp(a[1],b[1],s),lerp(a[2],b[2],s),lerp(m,b[3]===undefined?1:b[3],s)]}const l=P[P.length-1];return [l[1],l[2],l[3]??1]}
/* P: [t (0 нос – 1 хвост), радиус, центр по высоте, сплющенность по ширине] */
function body(L,P,mat,seg=28,n=56){const pos=[],idx=[];
 for(let i=0;i<=n;i++){const t=i/n,[r,yc,wk]=prof(P,t),x=L/2-t*L;for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2;pos.push(x,yc+r*Math.sin(a),r*wk*Math.cos(a))}}
 for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat)}
/* несущая поверхность с профилем NACA 00xx; o: cr, ct, s (полуразмах), sw (стреловидность по передней кромке, °), dh (V, °), th (толщина) */
function surf(o,mat){const N=12,SP=o.seg||6,xs=[];for(let i=0;i<=N;i++)xs.push((1-Math.cos(i/N*Math.PI))/2);
 const th=x=>5*o.th*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x*x*x-.1036*x*x*x*x);
 const pr=[];for(let i=N;i>=0;i--)pr.push([xs[i],th(xs[i])]);for(let i=1;i<N;i++)pr.push([xs[i],-th(xs[i])]);
 const m=pr.length,pos=[],idx=[],tw=Math.tan((o.sw||0)*Math.PI/180),td=Math.tan((o.dh||0)*Math.PI/180);
 for(let j=0;j<=SP;j++){const s=j/SP,c=lerp(o.cr,o.ct,s),xl=-s*o.s*tw,y=s*o.s*td,z=s*o.s;
  for(const p of pr){const X=xl-p[0]*c,Y=p[1]*c;if(o.vert)pos.push(X,z,Y);else pos.push(X,y+Y,z)}}
 for(let j=0;j<SP;j++)for(let i=0;i<m;i++){const a=j*m+i,b=a+m,a1=j*m+(i+1)%m,b1=a1+m;if(o.vert)idx.push(a,a1,b,b,a1,b1);else idx.push(a,b,a1,b,b1,a1)}
 const c0=pos.length/3,tl=SP*m;let cx=0,cy=0,cz=0;for(let i=0;i<m;i++){cx+=pos[(tl+i)*3];cy+=pos[(tl+i)*3+1];cz+=pos[(tl+i)*3+2]}pos.push(cx/m,cy/m,cz/m);
 for(let i=0;i<m;i++){const a=tl+i,b=tl+(i+1)%m;if(o.vert)idx.push(c0,b,a);else idx.push(c0,a,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat)}
function pair(o,mat,x,y,z0=0){const g=new T.Group(),a=surf(o,mat),b=surf(o,mat);b.scale.z=-1;a.position.set(x,y,z0);b.position.set(x,y,-z0);g.add(a,b);return g}
function nacelle(L,r,mat,lip=M.dark){const pts=[];const n=14;for(let i=0;i<=n;i++){const t=i/n;pts.push(new T.Vector2(r*(t<.15?.82+t*1.2:1-.35*Math.pow(Math.max(0,t-.55)/.45,1.6)),t*L))}
 const g=new T.LatheGeometry(pts,24);g.rotateZ(Math.PI/2);g.translate(L/2,0,0);const m=new T.Mesh(g,mat);
 const f=new T.Mesh(new T.CircleGeometry(r*.8,24),lip);f.rotation.y=Math.PI/2;f.position.x=L/2-.02;m.add(f);return m}
function prop(d,nb=3){const g=new T.Group();const hub=new T.Mesh(new T.ConeGeometry(d*.09,d*.22,20),M.white);hub.rotation.z=-Math.PI/2;g.add(hub);
 for(let i=0;i<nb;i++){const b=new T.Mesh(new T.BoxGeometry(d*.03,d*.48,d*.075),M.black);b.geometry.translate(0,d*.25,0);b.rotation.y=.35;const w=new T.Group();w.rotation.x=i/nb*Math.PI*2;w.add(b);g.add(w)}
 const disc=new T.Mesh(new T.CircleGeometry(d/2,40),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.06,side:T.DoubleSide,depthWrite:false}));disc.rotation.y=Math.PI/2;g.add(disc);g.userData.spin=true;return g}
function wheel(r,w){const m=new T.Mesh(new T.CylinderGeometry(r,r,w,16),M.tire);m.rotation.x=Math.PI/2;return m}

/* ---------- герои (размеры по открытым данным, м) ---------- */
const B={};
B.da40=()=>{const g=new T.Group(),L=8.06;
 g.add(body(L,[[0,.06,.05],[.03,.33,.05],[.1,.5,.07],[.24,.6,.12],[.4,.58,.16],[.52,.42,.24],[.72,.24,.34],[.9,.15,.44],[1,.05,.5]],M.white));
 const can=new T.Mesh(new T.SphereGeometry(1,32,20),M.glass);can.scale.set(1.25,.42,.56);can.position.set(L/2-2.75,.6,0);g.add(can);
 g.add(pair({cr:1.6,ct:.86,s:5.55,sw:2,dh:5,th:.15},M.white,L/2-2.35,-.26,.3));
 const fin=surf({cr:1.5,ct:.95,s:1.35,sw:32,th:.11,vert:true},M.white);fin.position.set(L/2-6.85,.42,0);g.add(fin);
 g.add(pair({cr:.82,ct:.55,s:1.6,sw:8,th:.1},M.white,L/2-7.55,1.74,0));
 const p=prop(1.8,3);p.position.set(L/2+.03,.05,0);g.add(p);
 const leg=(x,z,h)=>{const l=new T.Mesh(new T.CylinderGeometry(.04,.04,h,8),M.grey);l.position.set(x,-.45-h/2+.2,z);g.add(l);const f=new T.Mesh(new T.SphereGeometry(.22,16,12),M.white);f.scale.set(1.9,1,.75);f.position.set(x,-.45-h+.12,z);g.add(f)};
 leg(L/2-.75,0,.55);leg(L/2-3.1,1.25,.45);leg(L/2-3.1,-1.25,.45);
 const st=new T.Mesh(new T.BoxGeometry(2.2,.05,.02),M.lime);st.position.set(L/2-3.6,.15,.585);g.add(st);const st2=st.clone();st2.position.z=-.585;g.add(st2);
 return g};
const jet=(o)=>{const g=new T.Group(),L=o.L,r=o.r;
 g.add(body(L,o.P||[[0,.05*r,-.12*r],[.015,.45*r,-.08*r],[.05,.82*r,-.02*r],[.11,r,0],[.7,r,0],[.84,.78*r,.18*r],[.95,.42*r,.38*r],[1,.12*r,.48*r]],o.mat||M.white));
 const ck=new T.Mesh(new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),M.glass);ck.scale.set(r*.62,r*.36,r*.72);ck.rotation.z=-.35;ck.position.set(L/2-L*.045,r*.12,0);g.add(ck);
 if(o.win){const n=Math.round(L*.85),geo=new T.SphereGeometry(r*.06,8,6),inst=new T.InstancedMesh(geo,M.glass,n*2),q=new T.Object3D();let k=0;
  for(let s of[1,-1])for(let i=0;i<n;i++){q.position.set(L/2-L*.13-i*(L*.6/n),r*.28,s*r*.965);q.scale.set(.75,1.15,.35);q.updateMatrix();inst.setMatrixAt(k++,q.matrix)}g.add(inst)}
 const w=o.w;g.add(pair({cr:w.cr,ct:w.ct,s:w.s,sw:w.sw,dh:w.dh,th:w.th||.11},o.mat||M.white,L/2-w.x,w.y,r*.6));
 if(o.wl){for(const s of[1,-1]){const wl=surf({cr:w.ct*.9,ct:w.ct*.45,s:o.wl,sw:40,th:.08,vert:true},o.mat||M.white);const tw=Math.tan(w.sw*Math.PI/180),td=Math.tan((w.dh||0)*Math.PI/180);
  wl.position.set(L/2-w.x-w.s*tw,w.y+w.s*td,s*(r*.6+w.s));g.add(wl)}}
 const f=o.fin;const fin=surf({cr:f.cr,ct:f.ct,s:f.h,sw:f.sw,th:.1,vert:true},o.mat||M.white);fin.position.set(L/2-f.x,f.y,0);g.add(fin);
 const lf=new T.Mesh(new T.BoxGeometry(f.cr*.5,f.h*.12,.02),M.lime);lf.position.set(L/2-f.x-f.cr*.35-f.h*.45*Math.tan(f.sw*Math.PI/180),f.y+f.h*.5,0);g.add(lf);
 if(o.st){const s=o.st;g.add(pair({cr:s.cr,ct:s.ct,s:s.s,sw:s.sw,dh:s.dh||0,th:.09},o.mat||M.white,L/2-s.x,s.y,r*.15))}
 for(const e of o.eng||[]){const n=nacelle(e.L,e.r,o.emat||M.grey);for(const s of[1,-1]){const c=n.clone();c.position.set(L/2-e.x,e.y,s*e.z);g.add(c);
  if(e.py){const py=new T.Mesh(new T.BoxGeometry(e.L*.55,e.r*.6,e.r*.16),o.mat||M.white);py.position.set(L/2-e.x-e.L*.2,e.y+e.r*.9,s*e.z);g.add(py)}}}
 return g};
B.ssj=()=>jet({L:29.94,r:1.7,win:true,w:{cr:6.4,ct:1.55,s:13.0,sw:27,dh:5,x:12.4,y:-.95},wl:1.6,fin:{cr:5.4,ct:2.3,h:5.6,sw:38,x:23.6,y:.8},st:{cr:3.3,ct:1.25,s:4.8,sw:30,dh:5,x:26.4,y:.45},
 eng:[{L:4.4,r:.98,x:10.1,y:-2.05,z:5.2,py:.9}]});
B.wide=()=>jet({L:63.7,r:3.1,win:true,w:{cr:14,ct:3.2,s:29.5,sw:33,dh:6,x:25.5,y:-1.9},wl:3.2,fin:{cr:11,ct:4.2,h:10.5,sw:42,x:51,y:1.8},st:{cr:7,ct:2.4,s:10.8,sw:34,dh:6,x:56.5,y:.8},
 eng:[{L:7.4,r:1.95,x:21.5,y:-3.9,z:9.8,py:1.3}]});
B.sst=()=>{const L=61.7,r=1.45,g=new T.Group();
 g.add(body(L,[[0,.02,0],[.06,.5,0],[.14,1.05,.05],[.22,1.4,.1],[.75,1.45,.1],[.92,1.1,.2],[1,.35,.35]],M.white));
 const ck=new T.Mesh(new T.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2),M.glass);ck.scale.set(2.2,.5,.8);ck.position.set(L/2-7.5,.9,0);g.add(ck);
 const wa=surf({cr:33,ct:2.6,s:11.6,sw:62,th:.035,seg:10},M.white),wb=surf({cr:33,ct:2.6,s:11.6,sw:62,th:.035,seg:10},M.white);wb.scale.z=-1;
 for(const w of[wa,wb]){w.position.set(L/2-23,-.7,0);g.add(w)}
 for(const s of[1,-1]){const e=new T.Mesh(new T.BoxGeometry(12,1.25,2.6),M.grey);e.position.set(L/2-48,-1.45,s*3.6);g.add(e)}
 const fin=surf({cr:12,ct:3.2,s:7.2,sw:52,th:.05,vert:true},M.white);fin.position.set(L/2-47,.9,0);g.add(fin);return g};
B.recon=()=>{const g=jet({L:19.2,r:.85,mat:M.black,emat:M.black,P:[[0,.05,-.05],[.05,.45,0],[.14,.8,.05],[.55,.85,.05],[.85,.55,.2],[1,.3,.3]],
 w:{cr:2.9,ct:1.15,s:15.3,sw:3,dh:1,x:7.2,y:-.1,th:.12},fin:{cr:2.9,ct:1.1,h:3.1,sw:32,x:15.5,y:.4},st:{cr:1.7,ct:.85,s:3.3,sw:15,x:17.3,y:.25}});
 for(const s of[1,-1]){const i=new T.Mesh(new T.CylinderGeometry(.45,.5,2.4,16),M.black);i.rotation.z=Math.PI/2;i.position.set(1.5,.2,s*.85);g.add(i)}return g};
B.mig=()=>{const L=22.7,g=new T.Group(),mt=M.metal;
 g.add(body(L,[[0,.04,0],[.06,.55,0],[.18,.95,.05,.95],[.3,1.15,.05,1.9],[.8,1.1,.0,2.0],[.95,.9,0,1.9],[1,.75,0,1.9]],mt));
 const ck=new T.Mesh(new T.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2),M.glass);ck.scale.set(2.4,.65,.6);ck.position.set(L/2-5,.75,0);g.add(ck);
 for(const s of[1,-1]){const ib=new T.Mesh(new T.BoxGeometry(5.2,1.45,.7),mt);ib.position.set(L/2-9.2,-.05,s*2.05);g.add(ib);const ih=new T.Mesh(new T.BoxGeometry(.08,1.3,.6),M.black);ih.position.set(L/2-6.58,-.05,s*2.05);g.add(ih)}
 g.add(pair({cr:7.2,ct:2,s:5.1,sw:41,dh:-5,th:.05},mt,L/2-11.5,.55,1.95));
 for(const s of[1,-1]){const f=surf({cr:5.2,ct:1.8,s:4.6,sw:50,th:.05,vert:true},mt);f.position.set(L/2-17.4,.9,s*1.5);f.rotation.x=-s*.14;g.add(f)}
 g.add(pair({cr:3.7,ct:1.3,s:3.2,sw:45,th:.05},mt,L/2-18.6,0,1.9));
 for(const s of[1,-1]){const n=new T.Mesh(new T.CylinderGeometry(.75,.75,1.4,18,1,true),M.dark);n.rotation.z=Math.PI/2;n.position.set(-L/2+.2,0,s*.85);g.add(n)}
 return g};
B.sonde=(br=1)=>{const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(1,32,24),M.latex);b.scale.set(br,br*1.08,br);b.position.y=br*1.05;g.add(b);g.userData.ball=b;
 const neck=new T.Mesh(new T.ConeGeometry(.12,.4,12),M.latex);neck.rotation.z=Math.PI;neck.position.y=.05;g.add(neck);
 const ln=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(0,-5,0)]),new T.LineBasicMaterial({color:0xcfd3d6}));g.add(ln);
 const ch=new T.Mesh(new T.ConeGeometry(.55,.35,16,1,true),MS(0xE8572E,{side:T.DoubleSide}));ch.position.y=-2;g.add(ch);
 const bx=new T.Mesh(new T.BoxGeometry(.42,.5,.3),M.white);bx.position.y=-5.25;g.add(bx);const an=new T.Mesh(new T.CylinderGeometry(.01,.01,.6,4),M.grey);an.position.y=-5.75;g.add(an);return g};
B.strato=()=>{const g=new T.Group();const pts=[];for(let i=0;i<=24;i++){const t=i/24,y=t*30,r=Math.sin(Math.min(1,t*1.15)*Math.PI*.92)*(6+t*12)*(t>.85?1-(t-.85)*3:1);pts.push(new T.Vector2(Math.max(.1,r),y))}
 const bl=new T.Mesh(new T.LatheGeometry(pts,40),MS(0xEDEFF2,{transparent:true,opacity:.82,roughness:.3,side:T.DoubleSide}));bl.position.y=6;g.add(bl);
 const cap=new T.Mesh(new T.CylinderGeometry(1.3,1.5,2.2,20),M.white);cap.position.y=-1;g.add(cap);
 const ln=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(0,6,0)]),new T.LineBasicMaterial({color:0xbfc4c8}));g.add(ln);return g};
B.iss=()=>{const g=new T.Group();const tr=new T.Mesh(new T.BoxGeometry(108,1.2,1.2),M.metal);g.add(tr);
 for(const x of[-48,-36,36,48])for(const s of[1,-1]){const p=new T.Mesh(new T.PlaneGeometry(11.6,34),M.panel);p.position.set(x,0,s*19);p.rotation.x=-Math.PI/2;g.add(p)}
 for(let i=0;i<5;i++){const m=new T.Mesh(new T.CylinderGeometry(2.1,2.1,9,16),M.white);m.rotation.x=Math.PI/2;m.position.set(-8+i*4,-2.5,i%2?6:-6+i*3);g.add(m)}
 const core=new T.Mesh(new T.CylinderGeometry(2.1,2.1,40,16),M.white);core.rotation.x=Math.PI/2;core.position.set(0,-2.5,0);g.add(core);
 for(const s of[1,-1]){const rad=new T.Mesh(new T.PlaneGeometry(14,3),M.white);rad.position.set(s*12,-3,0);rad.rotation.x=-Math.PI/2;g.add(rad)}return g};
B.everest=()=>{const geo=new T.ConeGeometry(1,1,9,6);const p=geo.attributes.position;const rr=(i)=>Math.sin(i*12.9898)*43758.5453%1;
 for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.49){const k=.25*(1-Math.abs(y-.0));p.setX(i,p.getX(i)*(1+k*(rr(i)-.5)));p.setZ(i,p.getZ(i)*(1+k*(rr(i+7)-.5)))}}
 geo.translate(0,.5,0);geo.computeVertexNormals();const m=new T.Mesh(geo,M.rock);const g=new T.Group();g.add(m);
 const sn=new T.Mesh(new T.ConeGeometry(.33,.35,9,1),M.snow);sn.position.y=.83;g.add(sn);return g};
B.cloud=(n=14,seed=1)=>{const g=new T.Group();let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<n;i++){const m=new T.Mesh(new T.SphereGeometry(1,16,12),M.cloud);const k=.5+r()*.7;m.scale.setScalar(k);m.position.set((r()-.5)*3.2,(r()-.3)*.9*k,(r()-.5)*1.8);g.add(m)}return g};
B.person=()=>{const g=new T.Group();const sk=MS(0xE8C49A),su=MS(0xD9DDE2,{roughness:.5});
 const h=new T.Mesh(new T.SphereGeometry(.14,16,12),M.white);h.position.y=1.62;g.add(h);
 const b=new T.Mesh(new T.CylinderGeometry(.2,.17,.62,12),su);b.position.y=1.17;g.add(b);
 for(const s of[1,-1]){const l=new T.Mesh(new T.CylinderGeometry(.075,.065,.8,8),su);l.position.set(0,.45,s*.09);g.add(l);const a=new T.Mesh(new T.CylinderGeometry(.055,.05,.6,8),su);a.position.set(0,1.2,s*.27);a.rotation.x=s*.35;g.add(a)}
 const v=new T.Mesh(new T.SphereGeometry(.1,12,8),M.gold);v.position.set(.08,1.63,0);v.scale.set(.6,.8,1);g.add(v);g.userData.skin=sk;return g};

/* герой нужного размера (наибольший габарит = size) */
F3.hero=(k,size,...a)=>{const g=B[k](...a);const bx=new T.Box3().setFromObject(g),sz=bx.getSize(new T.Vector3()),m=Math.max(sz.x,sz.y,sz.z)||1;
 const w=new T.Group();g.position.sub(bx.getCenter(new T.Vector3()));w.add(g);w.scale.setScalar(size/m);w.userData.inner=g;return w};
F3.spin=(g,dt)=>g.traverse(o=>{if(o.userData.spin)o.rotation.x+=dt*40});
F3.B=B;F3.T=T;
/* круглая мягкая текстура для частиц и свечения */
F3.dot=(c0='rgba(255,255,255,1)',c1='rgba(255,255,255,0)')=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)};
F3.text=(txt,o={})=>{const c=document.createElement('canvas'),fs=o.fs||48;const g=c.getContext('2d');g.font=`600 ${fs}px Unbounded, sans-serif`;const w=Math.ceil(g.measureText(txt).width)+fs;c.width=w;c.height=fs*1.6;
 g.font=`600 ${fs}px Unbounded, sans-serif`;g.fillStyle=o.color||'#fff';g.textBaseline='middle';g.fillText(txt,fs/2,c.height/2);const t=new T.CanvasTexture(c);
 const m=new T.Mesh(new T.PlaneGeometry(w/c.height*(o.h||1),o.h||1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide}));return m};
})();
