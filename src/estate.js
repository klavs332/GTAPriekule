// BMW E46 touring for opponents. Everything up to the B-pillar, the doors, the flanks and the wheels
// come from the finished saloon model; the roof, side windows and tailgate behind it are made here.
import * as T from 'three';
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
  // Fold the raised edge of the saloon boot in behind the opening glass.
  if(skin&&y>.937&&z>2.20){
   const gate=2.311-.052*(Math.abs(x)/.648)**3.2-1.08*Math.max(0,y-.979);
   z-=step(y,.937,.982)*Math.max(0,z-gate);
  }
  // The saloon's shoulder ends inside the new flank.
  if(skin&&y>.915&&z<2.30)x=Math.sign(x)*Math.min(Math.abs(x),lean((Math.min(y,1.2)-SILL)/.40)+narrow(z)-.012*step(y,.915,.94));
  p.setXYZ(i,x,y,z);
 }
}
/** Rewrites the triangles. `keep` answers true, false, or 'cut' for one that crosses the B-pillar plane. */
function*trim(g,keep){
 const names=Object.keys(g.attributes),at=names.map(n=>g.attributes[n]),out=names.map(()=>[]),ix=g.index;
 const read=i=>at.map(a=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k))),pz=names.indexOf('position');
 const put=v=>v.forEach((q,k)=>out[k].push(...q));
 for(let i=0;i<ix.count;i+=3){
  if(i%1500===1497)yield;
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
 yield;
 const r=new T.BufferGeometry();
 for(const [k,n] of names.entries()){r.setAttribute(n,new T.Float32BufferAttribute(out[k],at[k].itemSize));yield}
 // The lamps are fitted into this geometry later and expect an index.
 r.setIndex(Array.from({length:r.attributes.position.count},(_,i)=>i));
 return r;
}
const cut=new WeakMap(); // part of the model -> its corners -> the finished shape
/** Called for every part of the saloon model before it is put on the car. */
export function*estatePart(part,g){
 if(part.group!=='body'&&(part.group!=='cabin'||part.role==='mirror'))return g;
 // The next touring gets a copy.
 const n=g.attributes.position.count,known=cut.get(part)?.get(n);if(known){g.dispose();return known.clone()}
 const made=yield*reshaped(part,g);if(!cut.has(part))cut.set(part,new Map());cut.get(part).set(n,made.clone());return made;
}
function*reshaped(part,g){
 if(part.group==='body'){
  // The boot lid's top goes; its rear face stays as the lower half of the tailgate.
  const r=yield*trim(g,t=>!t.every(([x,y,z])=>y>.955&&z>1.36&&z<2.262&&Math.abs(x)<.60));
  yield;reshape(r.attributes.position,part.role==='paint');g.dispose();return r;
 }
 const r=yield*trim(g,t=>t.every(p=>p[2]<=CUT)||(t.every(p=>p[2]>=CUT)?false:'cut'));g.dispose();return r;
}

/** `mats` are the saloon model's own materials. */
export function*estateBody({outside,cabin,mats,extra,fine,lights}){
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
  // Increasing Z crossed with increasing Y faces left. Keep the outside
  // face of the glass towards the viewer for the tinted glass shader.
  const side=(mat,n,m,l,r,h0,h1,lift=0,to=cabin)=>patch(to,mat,n,m,(u,v)=>{const h=lerp(h0,h1,v);return flank(lerp(l(v,h),r(v,h),u),h,s)},-s,lift);
  const cut=()=>CUT,edge=(v,h)=>tail(h);
  yield;side(mats.paint,30,4,cut,edge,w1,1);yield;
  patch(cabin,mats.paint,24,4,(u,v)=>{const z=lerp(CUT,2.262,u);return flank(z,lerp(.145*step(z,1.99,2.07),Math.max(w0,.19*step(z,1.99,2.07)),v),s)},-s);
  side(mats.black,1,8,cut,()=>.565,w0,w1);
  side(mats.glass,8,8,()=>.565,c0,w0,w1);
  side(mats.black,2,8,c0,c1,w0,w1);
  side(mats.glass,9,8,c1,end,w0,w1);
  yield;side(mats.paint,3,10,end,()=>2,w0,w1);
  // The foot rises over the lamp. Rows squeezed onto one line would have no normal and shine white.
  patch(cabin,mats.paint,6,10,(u,v)=>{const foot=Math.max(w0,.19*step(lerp(2,2.262,u),1.99,2.07)),h=lerp(foot,w1,v);return flank(lerp(2,tail(h),u),h,s)},-s);
  yield;
  // Rubber round each pane, and one bright line round them all.
  const on=(z,h,o=.004)=>{const p=flank(z,h,s);return new T.Vector3(p[0]+s*o,p[1]+o*.4,p[2])};
  const run=(mat,list,r,close=false)=>parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(list,close,'centripetal'),list.length*(fine?3:2),r,fine?5:4,close),mat);
  const loop=(l,r,o)=>{const q=[];for(let i=0;i<=6;i++)q.push(on(lerp(l(0),r(0),i/6),w0,o));for(let i=1;i<=6;i++)q.push(on(r(i/6),lerp(w0,w1,i/6),o));for(let i=1;i<=6;i++)q.push(on(lerp(r(1),l(1),i/6),w1,o));for(let i=1;i<6;i++)q.push(on(l(1-i/6),lerp(w1,w0,i/6),o));return q};
  run(mats.black,loop(()=>.565,c0,.001),.008,true);yield;run(mats.black,loop(c1,end,.001),.008,true);
  const bright=[];for(let i=0;i<=10;i++)bright.push(on(lerp(CUT,2.0,i/10),w0-.03,.003));
  for(let i=1;i<=6;i++)bright.push(on(end(i/6)+.022,lerp(w0,w1+.02,i/6),.003));
  for(let i=1;i<=9;i++)bright.push(on(lerp(end(1)+.01,CUT,i/9),w1+.025,.003));
  yield;run(mats.chrome,bright,.0045);yield;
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
 yield;patch(cabin,mats.paint,22,18,(u,v)=>{const f=v*2-1,last=back(f,1)[2];return roof(lerp(CUT,last,u),f)});
 yield;
 // Tailgate: painted border, black seal, heated glass.
 const l0=.082,l1=.91;
 const width=h=>.86-.056*step(h,.74,l1)-.023*(1-step(h,l0,.19));
 const gate=(mat,n,m,lo,hi,left,right)=>patch(cabin,mat,n,m,(u,v)=>{
  const h=lerp(lo,hi,v);return back(lerp(left(h),right(h),u),h);
 });
 const left=h=>-width(h);
 gate(mats.paint,18,2,0,l0,()=>-1,()=>1);gate(mats.paint,18,2,l1,1,()=>-1,()=>1);
 gate(mats.paint,4,10,l0,l1,()=>-1,left);gate(mats.paint,4,10,l0,l1,width,()=>1);
 yield;gate(mats.glass,18,10,l0,l1,left,width);yield;
 const ring=[],put=(f,h)=>{const p=back(f,h);ring.push(new T.Vector3(p[0],p[1]+.001,p[2]+.002))};
 for(const s of [1,-1]){
  const a=s>0?l0:l1,b=s>0?l1:l0;
  for(let i=0;i<8;i++)put(s*width(a)*(i/4-1),a);
  for(let i=0;i<8;i++){const h=lerp(a,b,i/8);put(s*width(h),h)}
 }
 parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(ring,true,'centripetal'),84,.009,5,true),mats.black);
 yield;
 // The roof spoiler follows the crown and tapers into the D pillars.
 const rowAt=(n,at)=>Array.from({length:n+1},(_,i)=>at(i*2/n-1));
 const lip=back(0,1);
 const foil=[[.003,-.041],[.007,.014],[.003,.049],[-.006,.067],[-.018,.068],[-.026,.061],[-.028,.002]];
 let last;
 for(const [dy,dz] of foil){
  const row=rowAt(16,t=>{
   const [x,y,z]=back(t*.95,1),fade=1-.78*step(Math.abs(t),.77,1);
   return [x,y-.004+dy*fade,z+dz*fade];
  });
  if(last)parts.strip(mats.paint,last,row);
  last=row;
 }
 parts.box(extra.dark,[0,lip[1]-.026,lip[2]+.061],[.356,.023,.022],.006);
 parts.box(extra.tailstrip,[0,lip[1]-.026,lip[2]+.072],[.337,.014,.006],.002);
 parts.box(extra.dark,[0,crown(1.72)+.007,1.72],[.049,.021,.088],.01);
 parts.rod(extra.dark,[0,1.351,1.72],[0,1.465,1.847],.0038,6);
 yield;
 // Split rear glass with the latch and pivot sharing a padded mounting.
 const [ax,ay,az]=back(0,l0+.016);
 parts.box(extra.dark,[ax,ay-.014,az+.011],[.094,.039,.037],.014);
 parts.rod(mats.black,[ax,ay,az],[ax,ay,az+.036],.019,10);
 const blade=(u,d)=>{
  const [x,y,z]=back(.14+.66*u,l0+.062+.038*u);
  return [x,y+.004,z+d];
 };
 parts.rod(mats.black,[ax,ay,az+.03],blade(.53,.023),.007,6);
 const points=Array.from({length:7},(_,i)=>blade(i/6,.011));
 parts.strip(extra.dark,points,points.map(([x,y,z])=>[x,y+.011,z-.001]));
 parts.rod(extra.dark,blade(.38,.011),blade(.53,.023),.005);
 parts.rod(extra.dark,blade(.68,.011),blade(.53,.023),.005);
 // The boot face and bumper are retained from the saloon. Join the new
 // glass to the old lower skin and seat the handle above the plate.
 const sillEdge=(dy,dz)=>rowAt(22,t=>{
  const [x,y,z]=back(t,0);return [x,y+dy,z+dz];
 });
 parts.strip(mats.paint,sillEdge(-.023,-.003),sillEdge(0,.002));
 parts.strip(extra.dark,sillEdge(0,.002),sillEdge(.006,.002));
 const grip=(dy,dz)=>rowAt(12,t=>[t*.286,.865+dy,.001*2322-.023*t*t+dz]);
 parts.strip(mats.paint,grip(.017,-.008),grip(.012,.009));
 parts.strip(mats.paint,grip(.012,.009),grip(-.011,.012));
 parts.strip(extra.dark,grip(-.011,.012),grip(-.017,-.009));
 // A narrow loading guard sits along the top of the bumper cover.
 const guard=(y,z)=>rowAt(18,t=>[.447*t,y,z-.029*t*t]);
 parts.strip(mats.black,guard(.635,2.339),guard(.627,2.366));
 parts.strip(extra.dark,guard(.627,2.366),guard(.621,2.368));
 for(const s of [-1,1]){
  for(const [x,z,rake] of [[.295,2.391,.08],[.614,2.333,.37]]){
   const centre=[s*x,.572,z];
   parts.add(new T.TorusGeometry(.012,.0019,4,12),extra.dark,centre,[0,s*rake,0]);
   parts.rod(mats.black,centre,[s*(x+.004*rake),.572,z+.004],.0096,10);
  }
  // The lens edge follows both the wrap onto the wing and the break
  // between the reversing lamp and the fixed outer reflector.
  const seal=(path,closed)=>{
   const points=path.map(([x,y,z])=>new T.Vector3(s*x*.001,y*.001,(z+2)*.001));
   const curve=new T.CatmullRomCurve3(points,closed,'catmullrom',.21);
   parts.add(new T.TubeGeometry(curve,points.length*2,.0027,4,closed),extra.dark);
  };
  seal([[348,733,2289],[359,714,2291],[465,714,2278],[609,713,2258],[692,713,2231],
   [731,711,2124],[722,849,2128],[710,915,2177],[703,939,2215],[686,947,2244],
   [646,950,2266],[596,949,2273],[576,916,2272],[530,847,2269],[507,826,2270],
   [407,834,2275],[388,819,2276],[373,800,2280]],true);
  seal([[466,714,2278],[485,761,2273],[497,796,2269],[518,838,2269]],false);
 }
 touringLights(mats.glass,extra.tailstrip,lights);
 // Load floor and the cover's cassette behind the bench.
 up.box(extra.floor,[0,.90,1.80],[1.22,.02,.86],.006);up.box(extra.dark,[0,.99,1.40],[1.18,.07,.08],.03);
 yield*parts.steps();yield*up.steps();
}

// Keep the saloon's original brake and reverse optics. Only the separate
// high-level stop lamp and the heater traces need new shading.
function touringLights(glass,stop,lights){
 const pane=glass.onBeforeCompile,key=glass.customProgramCacheKey();
 glass.customProgramCacheKey=()=>key+'-estate-glass';
 glass.onBeforeCompile=(shader,renderer)=>{
  pane.call(glass,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(carPoint.z>2.02){
    float row=carPoint.y*51.;
    float heat=1.-smoothstep(.009,.051,abs(fract(row)-.5));
    outgoingLight+=heat*(1.-smoothstep(.15,.43,fwidth(row)))*vec3(.039,.023,.012);
   }
   #include <opaque_fragment>`);
 };
 if(!lights)return;
 stop.customProgramCacheKey=()=>'e46-estate-stop';
 stop.onBeforeCompile=shader=>{
  shader.uniforms.stopPower=lights;
  shader.vertexShader='varying float stopX;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nstopX=position.x;');
  shader.fragmentShader='varying float stopX;uniform vec3 stopPower;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float prism=1.+.21*cos(stopX*620.)*(1.-smoothstep(.002,.009,fwidth(stopX)));
   outgoingLight+=vec3(1.35,.028,.005)*prism*smoothstep(.35,1.,stopPower.x);
   #include <opaque_fragment>`);
 };
}
