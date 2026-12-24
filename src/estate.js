// BMW E46 touring for opponents. Everything up to the B-pillar, the doors, the flanks and the wheels
// come from the finished saloon model; the roof, side windows and tailgate behind it are made here.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly} from './car.js';

const step=T.MathUtils.smoothstep,CUT=.5,SILL=.895,LONGER=.058,pi=Math.PI;
const table=list=>v=>{
 let i=1;while(i<list.length-1&&v>list[i][0])i++;
 const [a,b]=[list[i-1],list[i]],t=Math.min(1,Math.max(0,(v-a[0])/(b[0]-a[0])));return a[1]+(b[1]-a[1])*t;
};
// Read off the saloon at the cut, so that both halves meet. Height is a share of the side from sill to roof edge.
const lean=table([[0,.754],[.04,.741],[.135,.726],[.32,.688],[.475,.660],[.70,.617],[.93,.572],[1,.551]]);
const camber=table([[0,0],[.13,.001],[.26,.004],[.387,.012],[.45,.019],[.512,.027],[.551,.046]]);
const crown=table([[.5,1.358],[.7,1.361],[1,1.361],[1.3,1.356],[1.6,1.346],[1.85,1.333],[2.1,1.314]]);
const narrow=table([[.5,0],[1.2,-.001],[1.5,-.004],[1.7,-.009],[1.9,-.018],[2.05,-.029],[2.2,-.046],[2.3,-.060]]);

/** The tail grows to the touring's length and its wings and lamps stand more upright. */
function reshape(p,skin){
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(z<1.55)continue;
  const w=step(z,1.6,1.98)*step(Math.abs(x),.36,.54),up=Math.max(0,y-.80);
  x+=Math.sign(x)*w*up*.34;y=skin?Math.min(y+w*up*.26,Math.max(y,.972)):y+w*up*.26;z+=LONGER*step(z,1.74,2.05);
  // The saloon's shoulder ends inside the new flank.
  if(skin&&y>.915&&z<2.30)x=Math.sign(x)*Math.min(Math.abs(x),lean((Math.min(y,1.2)-SILL)/.40)+narrow(z)-.012*step(y,.915,.94));
  p.setXYZ(i,x,y,z);
 }
}
/** Rewrites the triangles. `keep` answers true, false, or 'cut' for one that crosses the B-pillar plane. */
function trim(g,keep){
 const names=Object.keys(g.attributes),at=names.map(n=>g.attributes[n]),out=names.map(()=>[]),ix=g.index;
 const read=i=>at.map(a=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k))),pz=names.indexOf('position');
 const put=v=>v.forEach((q,k)=>out[k].push(...q));
 for(let i=0;i<ix.count;i+=3){
  const t=[0,1,2].map(k=>read(ix.getX(i+k))),k=keep(t.map(v=>v[pz]));
  if(k===true)t.forEach(put);
  if(k!=='cut')continue;
  const poly=[];
  t.forEach((a,j)=>{
   const b=t[(j+1)%3],da=a[pz][2]-CUT,db=b[pz][2]-CUT;
   if(da<=0)poly.push(a);
   if(da*db<0)poly.push(a.map((q,n)=>q.map((v,c)=>v+(b[n][c]-v)*da/(da-db))));
  });
  for(let j=2;j<poly.length;j++)[poly[0],poly[j-1],poly[j]].forEach(put);
 }
 const r=new T.BufferGeometry();
 names.forEach((n,k)=>r.setAttribute(n,new T.Float32BufferAttribute(out[k],at[k].itemSize)));
 // The lamps are fitted into this geometry later and expect an index.
 r.setIndex(Array.from({length:r.attributes.position.count},(_,i)=>i));
 return r;
}
/** Called for every part of the saloon model before it is put on the car. */
export function estatePart(part,g){
 if(part.group==='body'){
  // The boot lid's top goes; its rear face stays as the lower half of the tailgate.
  const r=trim(g,t=>!t.every(([x,y,z])=>y>.955&&z>1.36&&z<2.262&&Math.abs(x)<.60));
  reshape(r.attributes.position,part.role==='paint');g.dispose();return r;
 }
 if(part.group!=='cabin'||part.role==='mirror')return g;
 const r=trim(g,t=>t.every(p=>p[2]<=CUT)||(t.every(p=>p[2]>=CUT)?false:'cut'));g.dispose();return r;
}

/** `mats` are the saloon model's own materials. */
export function estateBody({outside,cabin,mats,extra,fine}){
 const parts=assembly(outside),up=assembly(cabin),e=.004;
 const top=z=>crown(z)-.046,rim=z=>lean(1)+narrow(z);
 const flank=(z,h,s)=>[s*(lean(h)+narrow(z)),SILL+(top(z)-SILL)*h,z];
 // Rear edge of the flanks: upright beside the lamps, then forward with the window.
 const sill=.985,tail=h=>{const y=SILL+(1.27-SILL)*h;return y<sill?2.262:2.262-(y-sill)*.80};
 const back=(f,h)=>{
  // Tailgate between the two edges. f runs from side to side, h from its foot to the roof.
  const low=(sill-SILL)/(1.27-SILL),k=low+(1-low)*h,z=tail(k),[x,y]=flank(z,k,1);
  const a=Math.abs(f),bulge=1-a**3.2,over=camber(0)+.046*(1-a**5);
  return [x*f,y+over*h**3,z+.052*bulge*(1-.25*h)];
 };
 const roof=(z,f)=>{const x=rim(z)*f;return [x,crown(z)-camber(Math.abs(f)*.551),z]};
 /** Smooth grid of `at(u,v)`; normals come from the surface, so neighbouring panels join without a crease. */
 function patch(to,mat,n,m,at,flip=1,lift=0){
  n=fine?n:Math.ceil(n*.6);m=fine?m:Math.ceil(m*.6);
  const pos=[],nor=[],index=[],a=new T.Vector3,b=new T.Vector3,c=new T.Vector3;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const u=i/n,v=j/m,U=u>.5?u-e:u+e,V=v>.5?v-e:v+e,p=at(u,v);
   a.fromArray(at(U,v)).sub(c.fromArray(p)).multiplyScalar(Math.sign(U-u));b.fromArray(at(u,V)).sub(c).multiplyScalar(Math.sign(V-v));
   a.cross(b).normalize().multiplyScalar(flip);
   pos.push(p[0]+a.x*lift,p[1]+a.y*lift,p[2]+a.z*lift);nor.push(a.x,a.y,a.z);
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const q=i*(m+1)+j,r=q+m+1;index.push(...flip>0?[q,r,q+1,q+1,r,r+1]:[q,q+1,r,q+1,r+1,r]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(index);
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.userData.hull=mat!==extra.dark;if(mat.transparent)mesh.renderOrder=3;to.add(mesh);
 }
 const lerp=(a,b,t)=>a+(b-a)*t;
 // Window openings as a share of the flank's height, and the pillars between them.
 const w0=.075,w1=.915,end=v=>{const q=Math.max(0,(v-.80)/.20);return 1.995-.225*v-.05*q*q},c0=v=>1.150-.035*v,c1=v=>1.215-.035*v;
 for(const s of [-1,1]){
  const side=(mat,n,m,l,r,h0,h1,lift=0,to=cabin)=>patch(to,mat,n,m,(u,v)=>{const h=lerp(h0,h1,v);return flank(lerp(l(v,h),r(v,h),u),h,s)},s,lift);
  const cut=()=>CUT,edge=(v,h)=>tail(h);
  side(mats.paint,30,4,cut,edge,w1,1);
  patch(cabin,mats.paint,24,4,(u,v)=>{const z=lerp(CUT,2.262,u);return flank(z,lerp(.145*step(z,1.99,2.07),Math.max(w0,.19*step(z,1.99,2.07)),v),s)},s);
  side(mats.black,1,8,cut,()=>.565,w0,w1);
  side(mats.glass,8,8,()=>.565,c0,w0,w1);
  side(mats.black,2,8,c0,c1,w0,w1);
  side(mats.glass,9,8,c1,end,w0,w1);
  side(mats.paint,3,10,end,()=>1.99,w0,w1);patch(cabin,mats.paint,6,10,(u,v)=>{const h=lerp(w0,w1,v),z=lerp(1.99,tail(h),u);return flank(z,Math.max(h,.19*step(z,1.99,2.07)),s)},s);
  // Rubber round each pane, and one bright line round them all.
  const on=(z,h,o=.004)=>{const p=flank(z,h,s);return new T.Vector3(p[0]+s*o,p[1]+o*.4,p[2])};
  const run=(mat,list,r,close=false)=>parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(list,close,'centripetal'),list.length*3,r,5,close),mat);
  const loop=(l,r,o)=>{const q=[];for(let i=0;i<=6;i++)q.push(on(lerp(l(0),r(0),i/6),w0,o));for(let i=1;i<=6;i++)q.push(on(r(i/6),lerp(w0,w1,i/6),o));for(let i=1;i<=6;i++)q.push(on(lerp(r(1),l(1),i/6),w1,o));for(let i=1;i<6;i++)q.push(on(l(1-i/6),lerp(w1,w0,i/6),o));return q};
  run(mats.black,loop(()=>.565,c0,.001),.008,true);run(mats.black,loop(c1,end,.001),.008,true);
  const bright=[];for(let i=0;i<=10;i++)bright.push(on(lerp(CUT,2.0,i/10),w0-.03,.003));
  for(let i=1;i<=6;i++)bright.push(on(end(i/6)+.022,lerp(w0,w1+.02,i/6),.003));
  for(let i=1;i<=9;i++)bright.push(on(lerp(end(1)+.01,CUT,i/9),w1+.025,.003));
  run(mats.chrome,bright,.0045);
  // Shut line of the tailgate down the rear pillar.
  const shut=[];for(let i=0;i<=8;i++){const h=lerp(.24,1,i/8);shut.push(on(tail(h)-.022,h,-.0015))}run(extra.dark,shut,.0035);
  // The saloon's black roof strip runs on to the tailgate.
  run(extra.dark,Array.from({length:9},(_,i)=>{const p=roof(lerp(CUT-.01,2.03,i/8),s*.848);return new T.Vector3(p[0],p[1]-.002,p[2])}),.007);
  // Roof rail on feet.
  const seat=table([[0,1.287],[.3,1.329],[.5,1.334]]),ground=z=>z<CUT?seat(z):roof(z,.90)[1],bar=[];
  for(let i=0;i<=16;i++){const z=lerp(.13,1.90,i/16),rise=Math.min(1,i/1.4,(16-i)/1.4);bar.push(new T.Vector3(s*(.500+(z<CUT?0:narrow(z)*.9)),ground(z)+.004+.050*rise-.006*(1-rise),z))}
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(bar),fine?48:30,.0125,fine?8:6),extra.rail);
  for(const z of [.24,.78,1.30,1.80])parts.box(extra.rail,[s*(.500+(z<CUT?0:narrow(z)*.9)),ground(z)+.022,z],[.020,.052,.075],.007);
 }
 patch(cabin,mats.paint,22,18,(u,v)=>{const f=v*2-1,a=Math.abs(f),last=lerp(tail(1)+.052*.75*(1-a**3.2),tail(1),0);return roof(lerp(CUT,last,u),f)},-1);
 // Tailgate: painted border, black seal, heated glass.
 const L=.80,l0=.10,l1=.88,gate=(mat,n,m,f0,f1,h0,h1)=>patch(cabin,mat,n,m,(u,v)=>back(lerp(f0,f1,u),lerp(h0,h1,v)),1);
 gate(mats.paint,16,2,-1,1,0,l0);gate(mats.paint,16,2,-1,1,l1,1);
 for(const s of [-1,1]){gate(mats.paint,3,8,s>0?L:-1,s>0?1:-L,l0,l1)}
 gate(mats.glass,14,8,-L,L,l0,l1);
 const ring=[],put=(f,h)=>{const p=back(f,h);ring.push(new T.Vector3(p[0],p[1]+.001,p[2]+.002))};
 for(let i=0;i<8;i++)put(lerp(-L,L,i/8),l0);for(let i=0;i<6;i++)put(L,lerp(l0,l1,i/6));for(let i=0;i<8;i++)put(lerp(L,-L,i/8),l1);for(let i=0;i<6;i++)put(-L,lerp(l1,l0,i/6));
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(ring,true,'centripetal'),84,.009,5,true),mats.black);
 // Lip over the glass with the third brake lamp, aerial, wiper.
 const lip=back(0,1),half=rim(2)-.07;
 parts.add(new RoundedBoxGeometry(2*half,.022,.11,2,.009),mats.paint,[0,lip[1]-.016,lip[2]+.006],[.24,0,0]);
 parts.box(extra.tailstrip,[0,lip[1]-.031,lip[2]+.061],[.30,.012,.008],.003,[.24,0,0]);
 parts.add(new T.ConeGeometry(.028,.055,8),mats.paint,[0,1.372,1.72],[.5,0,0]);
 const [ax,ay,az]=back(.02,l0+.02),[bx,by,bz]=back(.62,l0+.10);
 parts.rod(extra.dark,[ax,ay+.012,az+.018],[bx,by+.008,bz+.014],.0075,6);parts.box(extra.dark,[0,ay-.012,az+.012],[.075,.036,.04],.012);
 // Load floor and the cover's cassette behind the bench.
 up.box(extra.floor,[0,.90,1.80],[1.22,.02,.86],.006);up.box(extra.dark,[0,.99,1.40],[1.18,.07,.08],.03);
 parts.finish();up.finish();
}
