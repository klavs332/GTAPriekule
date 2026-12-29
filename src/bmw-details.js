import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {assembly,enamel} from './car.js';
import {seatLamp,lampBorder,panelSeams} from './bmw-lamps.js';

// Draw in millimetres. Fixed outlines keep the registration identical on phones
// and on desktops, including machines that have no condensed typeface installed.
function registration(text){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=1040;canvas.height=224;c.scale(2,2);
 const face=c.createLinearGradient(0,0,0,112);
 for(const [at,col] of [[0,'#939790'],[.11,'#d7dcda'],[.47,'#f5f6ef'],[.93,'#e1e4df'],[1,'#a4a8a6']])face.addColorStop(at,col);
 c.fillStyle='#11161a';c.fillRect(0,0,520,112);
 c.beginPath();c.roundRect(1,1,518,110,5);c.clip();c.fillStyle=face;c.fillRect(0,0,520,112);
 c.strokeStyle='#20272a';c.lineWidth=3.6;c.beginPath();c.roundRect(5,5,510,102,4);c.stroke();
 c.fillStyle='#12388c';c.fillRect(1,1,46,110);
 c.fillStyle='#ffdc36';
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=24+15*Math.cos(a),y=33+15*Math.sin(a);
  c.beginPath();
  for(let k=0;k<10;k++){const r=k%2?1.35:3.2,t=k*Math.PI/5;c.lineTo(x+r*Math.sin(t),y-r*Math.cos(t))}
  c.fill();
 }
 c.textAlign='center';c.fillStyle='white';c.font='bold 26px Arial,sans-serif';c.fillText('LV',24,92,35);
 const letters={
  B:'M0 0H25Q43 0 43 15V26Q43 34 36 37Q44 40 44 49V60Q44 76 27 76H0Z M11 10V32H25Q32 32 32 26V16Q32 10 25 10Z M11 42V66H26Q33 66 33 60V49Q33 42 26 42Z',
  E:'M0 0H42V10H11V32H37V42H11V66H42V76H0Z',
  M:'M0 76V0H12L27 43L42 0H54V76H43V26L31 61H23L11 26V76Z',
  I:'M0 0H11V76H0Z',
  S:'M44 21H33V16Q33 10 27 10H17Q11 10 11 16V23Q11 27 15 29L36 39Q44 43 44 52V61Q44 76 28 76H16Q0 76 0 61V54H11V60Q11 66 17 66H27Q33 66 33 60V54Q33 50 29 48L8 38Q0 34 0 25V15Q0 0 16 0H28Q44 0 44 15Z'
 };
 const word=new Path2D();
 if(text==='BEMBIS')for(const [i,x] of [95,162,226,304,371,412].entries())
  word.addPath(new Path2D(letters[text[i]]),new DOMMatrix().translate(x,18));
 else c.font='bold 100px Arial,sans-serif';
 // The narrow dark and bright edges follow the embossing of the metal.
 c.lineWidth=1.6;c.lineJoin='round';
 for(const [offset,color] of [[1.8,'#848988'],[-1.2,'#ffffff'],[0,'#11161b']]){
  c.save();c.translate(0,offset);c.fillStyle=c.strokeStyle=color;
  if(text==='BEMBIS'){c.stroke(word);c.fill(word,'evenodd')}else c.fillText(text,280,92,384);
  c.restore();
 }
 for(const x of [67,489]){
  const cap=c.createRadialGradient(x-1,54,0,x,56,4.7);
  cap.addColorStop(0,'#f1f5f4');cap.addColorStop(.7,'#adb3b5');cap.addColorStop(1,'#414544');
  c.fillStyle=cap;c.beginPath();c.arc(x,56,4.7,0,Math.PI*2);c.fill();
  c.strokeStyle='#4a4b4d';c.lineWidth=1.5;c.beginPath();c.moveTo(x-2,57);c.lineTo(x+2,55);c.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

let stockPlate;
export function bmwPlate(text){
 const m=enamel(0xffffff,46,0x353941);m.side=T.FrontSide;m.defines={NO_SNOW:1};
 if(typeof document!=='undefined'&&typeof Path2D!=='undefined'){
  if(text==='BEMBIS'){
   if(!stockPlate){stockPlate=registration(text);stockPlate.userData.shared=true}
   m.map=stockPlate;
  }else m.map=registration(text);
 }
 const made=new T.Mesh(new T.PlaneGeometry(.52,.112),m);made.userData.plate=true;return made; // a body kit moves it onto its own bumper
}

// The boot swoops forward at the edges. Give the small raised letters a
// common tangent to the lid and a fine bevel to catch light at chase distance.
function bootBadge(parts,metal,longer){
 const three=new T.Shape();
 three.moveTo(0,26).lineTo(23,26).quadraticCurveTo(32,26,32,19)
  .quadraticCurveTo(32,15,28,13.4).quadraticCurveTo(32,12,32,7)
  .quadraticCurveTo(32,0,23,0).lineTo(0,0).lineTo(0,4).lineTo(22,4)
  .quadraticCurveTo(26,4,26,7.5).quadraticCurveTo(26,11,22,11).lineTo(7,11)
  .lineTo(7,15).lineTo(22,15).quadraticCurveTo(26,15,26,18.5)
  .quadraticCurveTo(26,22,22,22).lineTo(0,22).closePath();
 function loop(x,y,w,h,r){
  const s=new T.Shape();
  return s.moveTo(x+r,y).lineTo(x+w-r,y).quadraticCurveTo(x+w,y,x+w,y+r)
   .lineTo(x+w,y+h-r).quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   .lineTo(x+r,y+h).quadraticCurveTo(x,y+h,x,y+h-r)
   .lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
 }
 const zero=loop(0,0,33,26,10),d=new T.Shape();
 zero.holes.push(loop(6,4,21,18,6));
 d.moveTo(11,0).lineTo(30,0).lineTo(30,26).lineTo(25,26).lineTo(25,19).lineTo(11,19)
  .quadraticCurveTo(1,19,1,9.5).quadraticCurveTo(1,0,11,0);
 d.holes.push(loop(6.5,4,18.5,11,5));
 for(const [s,x] of [[three,0],[three,38],[zero,76],[d,115]]){
  const g=new T.ExtrudeGeometry(s,{depth:4,curveSegments:3,bevelSegments:1,bevelSize:.65,bevelThickness:.85});
  g.applyMatrix4(new T.Matrix4().makeShear(0,0,.115,0,0,0));
  g.translate(x-73,-13,0).scale(.001,.001,.001);
  parts.add(g,metal,[.412,.912,2.2372+longer],[.21,.13,0]);
 }
}

// The M-II bumper is built in millimetres from the centreline out. The
// bottom of each fog duct sweeps upwards past the recessed round lamp.
const duct=[
 [425,280],[427,293],[432,316],[439,333],[451,349],[469,366],[494,379],
 [526,384],[565,385],[597,386],[625,381],[641,369],[649,353],[652,335],
 [647,314],[635,298],[612,286],[576,277],[525,274],[458,271],[431,273]
];
// A shallow convex face rolls back under the trim. Reverse the curvature
// just below the fog lamps, where the moulding turns out into the lip.
function fascia(x,y){
 const v=Math.max(.248,y);
 return -2.073+.318*x*x+2.2*Math.max(0,x-.646)**2+
  .04*(y-.335)+.72*(v-.335)**2-5.8*Math.max(0,.28-v)**2;
}
function surfaceNormal(side,x,y){
 const dx=.636*x+Math.max(0,x-.646)*4.4;
 const dy=.04+1.44*(y-.335)+11.6*Math.max(0,.28-y);
 return new T.Vector3(side*dx,dy,-1).normalize();
}

/** Shape the shared LOD once, before cloning any instance. All lenses, seals
 * and adjoining body panels use the same coordinates on the outer corners. */
export function*shapeFront(role,g){
 const {position:p}=g.attributes,step=T.MathUtils.smoothstep;
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),y=p.getY(i);
  if(z< -1.68&&y>.512&&y<.744){
   if(role==='paint')seatLamp(p,i);
   continue;
  }
  const X=p.getX(i)-.00032,x=Math.abs(X);
  if(role==='paint'&&x>.775&&y>.31&&y<.345&&z< -1.741&&z> -1.844){
   // Blend the former lateral styling crease out around the wheel arch.
   const normal=g.attributes.normal;
   if(normal.getZ(i)<-.15){
    const side=Math.sign(X),n=surfaceNormal(side,x,y);
    n.lerp(new T.Vector3(side*.89,-.06,-.45),step(z,-1.837,-1.744)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
   }
  }
  if(role==='black'&&z< -1.79&&y>.456&&y<.512&&x>.26){
   // Extend the rubbing strip behind the number plate plinth.
   const end=1-step(x,.297,.36),bottom=1-step(y,.466,.505);
   p.setXYZ(i,p.getX(i)-Math.sign(X)*end*(.038-.016*bottom),
    y-.011*bottom+.004*end*(1-bottom),z-.004-.017*end);
   continue;
  }
  if(role!=='paint'&&x>.53&&x<.66&&y>.33&&y<.43&&z< -1.89)
   p.setXYZ(i,p.getX(i),y-.045,z+.012);
 }
 if(role==='paint'||role==='black'){yield;yield*bumper(g,role==='paint')}
}

function intakes(chassis,parts,dark,lod){
 const paint=chassis.getObjectByName('body paint').material;
 for(const side of [-1,1]){
  // The throat continues from the painted return to behind the glass.
  const row=(scale,depth)=>[...duct,duct[0]].map(([u,v])=>{
   const x=.54+(u*.001-.54)*scale,y=.328+(v*.001-.328)*scale;
   return [.00032+side*x,y,fascia(x,y)+depth];
  });
  const lip=row(.97,.0025),lining=row(.955,.008),back=row(.91,.047);
  parts.strip(dark,lip,lining);
  parts.strip(dark,lining,back);
  const pos=[];
  for(let i=1;i<back.length;i++)pos.push(...back[i-1],...back[i],side*.54,.328,-1.909);
  const wall=new T.BufferGeometry();
  wall.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  parts.add(wall,dark);
 }
 if(!lod){
  washerCaps(parts,paint,dark);
  headlampSeals(parts,dark);
 }
}

// Rubber under the bonnet edge and around the clear corner lens. Keeping
// the seal in the trim batch also gives the glass a stable edge at a distance.
function headlampSeals(parts,dark){
 panelSeams(parts,dark);
 for(const side of [-1,1]){
  const {rim,split}=lampBorder(side);
  for(const p of new Set([...rim,...split]))p.z-=.002;
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),108,.0028,5,true),dark);
  parts.add(new T.TubeGeometry(new T.CatmullRomCurve3(split),16,.0018,5),dark);
 }
}

// Replace just the original apron and the grille with its central bar. The
// two new surfaces live in the existing paint and black geometry batches.
function*bumper(g,paint){
 const {position:p}=g.attributes,keep=[],index=g.index.array;
 const remove=i=>{
  const y=p.getY(i),z=p.getZ(i);
  return paint?y<.45&&z< -1.84:
   y>.22&&y<.402&&z> -2.03&&z< -1.945&&Math.abs(p.getX(i))<.51;
 };
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  if(!remove(a)&&!remove(b)&&!remove(c))keep.push(a,b,c);
 }
 const pos=[],faces=[],shade=[],normals=[];
 function vertex(x,y,z,ao=0,n=null){
  pos.push(.00032+x*.001,y*.001,z);shade.push(ao);normals.push(n);return shade.length-1;
 }
 function join(a,b,side=1){
  for(let i=1;i<a.length;i++){
   const l=a[i-1],r=a[i],u=b[i-1],v=b[i];
   if(side>0)faces.push(l,r,u,r,v,u);else faces.push(l,u,r,r,u,v);
  }
 }
 yield;
 if(paint)for(const side of [-1,1]){apron(side,vertex,join,faces);yield}
 else{screenMesh(vertex,join);yield}
 const panel=new T.BufferGeometry();
 panel.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 panel.setIndex(faces);panel.computeVertexNormals();
 // Copy the packed attributes so the two LODs can share the source file.
 for(const [name,attr] of Object.entries(g.attributes)){
  const a=new attr.array.constructor(attr.array.length+shade.length*attr.itemSize);
  a.set(attr.array);
  g.setAttribute(name,new T.BufferAttribute(a,attr.itemSize,attr.normalized));
 }
 const {position,normal,cavity}=g.attributes,tmp=new T.Vector3();
 for(let i=0;i<shade.length;i++){
  const n=normals[i]||tmp.fromBufferAttribute(panel.attributes.normal,i),j=p.count+i;
  position.setXYZ(j,pos[3*i],pos[3*i+1],pos[3*i+2]);
  normal.setXYZ(j,n.x,n.y,n.z);
  cavity.setX(j,shade[i]);
 }
 for(const i of faces)keep.push(p.count+i);
 g.setIndex(keep);
}

// Build the sloping diamond wires with a raised ridge on each strand.
// The radiator sits far enough behind the face to darken each opening.
function screenMesh(vertex,join){
 const row=y=>[-365,0,365].map(x=>vertex(x,y,-1.973,.83));
 join(row(403),row(241));
 for(const dir of [-1,1])for(let u=-432;u<=432;u+=24){
  const start=Math.max(-76,-361-u),end=Math.min(76,361-u);
  if(start>=end)continue;
  const count=Math.ceil((end-start)/36);
  const strand=(dy,dz)=>Array.from({length:count+1},(_,i)=>{
   const t=start+(end-start)*i/count,x=u+t;
   return vertex(x,323+dir*t+dy,-2.039+.00000023*x*x+dz+.00025*dir);
  });
  const ridge=strand(0,0);
  join(strand(1.7,.0019),ridge);join(ridge,strand(-1.7,.0019));
 }
}

function apron(side,vertex,join,faces){
 const step=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
 // Top and outer boundaries meet the original strip and wing. The mouth
 // rounds in twice, at the ends of the top rail and again into the sill.
 const rim=[[0,466,-2054.3],[170.4,466,-2053.2],[280.9,466,-2042.6],[308.5,466.3,-2034.5],
  [425.2,466.2,-2003.9],[498.3,466.2,-1984],[570.1,466.1,-1960.5],[640,466,-1930.7],
  [724.7,466,-1884.2],[789,388.7,-1835.6],[782.1,319.9,-1836.9],[780.5,317.1,-1834.9],[781.1,313.7,-1836.5]];
 const mouth=[[0,396],[90,396],[178,396],[264,395],[316,394],[335,393],[345,390],
  [352,384],[355,375],[355,364],[351,347],[344,328],[334,308],[323,290],[310,276],
  [293,266],[273,261],[246,259],[168,258],[84,258],[0,258]];
 const stations=[0,84,168,246,272,306,338,365,385,400,410,421,432,456,500,550,600,632,668,696,720,744,768];
 // A continuous rolled lip with two deeper, undercut returns below the
 // fog lamps. Each station blends a centre and an end section (y,depth).
 const section=[[248,0,254,0],[242,-3,247,-4],[237,-4,241,-5],[232,-2,236,-3],
  [227,1,232,0],[223,5,228,5],[220,10,224,7],[217,16,220,7],[214,21,216,3],
  [212,28,210,-4],[211,34,202,-9],[211,38,195,-10],[212,47,190,-6],[214,53,187,1],[217,60,187,13]];
 const lip=section.map(([cy,cz,ey,ez],i)=>stations.map(x=>{
  const end=step(x,365,432)*(1-step(x,600,750)),corner=step(x,673,768);
  const y=mix(mix(cy,ey,end),mix(255,201.5,i/(section.length-1)),corner);
  const u=x-corner*(768-755.9-25.2*(y-201.5)/112.2);
  const z=fascia(u*.001,y*.001)*1000+mix(cz,ez,end);
  return [u,y,mix(z,-1820.1-16.4*(y-201.5)/112.2,corner)];
 }));
 // Divide the curved skin into short spans around the two apertures.
 function skin(...outline){
  const path=outline.map(([x,y])=>new T.Vector2(x,y));
  const ids=outline.map(([x,y,z])=>{
   const n=surfaceNormal(side,x*.001,y*.001);
   return vertex(side*x,y,z==null?fascia(x*.001,y*.001):z*.001,0,n);
  });
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(path,[])){
   if(side>0)faces.push(ids[c],ids[b],ids[a]);else faces.push(ids[a],ids[b],ids[c]);
  }
 }
 const edge=lip[0];
 skin(...rim.slice(0,5),...mouth.slice(0,8).reverse());
 skin(rim[4],rim[5],duct[7],duct[6]);
 skin(rim[5],rim[6],duct[8],duct[7]);
 skin(rim[6],rim[7],duct[10],duct[9],duct[8]);
 skin(...rim.slice(7,11),...duct.slice(10,14).reverse());
 skin(...rim.slice(10),...edge.slice(17).reverse(),...duct.slice(13,17).reverse());
 skin(...duct.slice(16),duct[0],...edge.slice(11,18));
 skin(rim[4],...duct.slice(0,7).reverse(),...edge.slice(6,12).reverse(),...mouth.slice(7,16).reverse());
 skin(...mouth.slice(15),...edge.slice(0,7));
 let last;
 for(const row of lip){
  const ids=row.map(([x,y,z])=>vertex(side*x,y,z*.001));
  if(last)join(last,ids,side);
  last=ids;
 }
 last=null;
 for(const [scale,depth,ao] of [[1,0,0],[.994,.001,.04],[.989,.004,.13],[.985,.014,.3],[.975,.056,.82]]){
  const row=mouth.map(([x,y])=>vertex(side*x*scale,327+(y-327)*scale,fascia(x*.001,y*.001)+depth,ao));
  if(last)join(last,row,side);
  last=row;
 }
 // Smooth rolled paint edge around the dark fog-light housing.
 last=null;
 for(const [scale,depth,ao] of [[1,0,0],[.986,.0003,.05],[.975,.001,.15],[.97,.0025,.3]]){
  const row=duct.map(([u,v])=>{
   const x=540+(u-540)*scale,y=328+(v-328)*scale;
   const n=last?null:surfaceNormal(side,x*.001,y*.001);
   return vertex(side*x,y,fascia(x*.001,y*.001)+depth,ao,n);
  });
  row.push(row[0]);
  if(last)join(last,row,side);
  last=row;
 }
}

// The washer covers follow the shallow arch below each pair of lenses.
// The gasket and the bevel sit on the same curved panel as the cap.
function washerCaps(parts,paint,dark){
 const rim=[[-41,-9],[-41,-2],[-39,2],[-35,4],[-3,13],[5,13],
  [12,12],[35,4],[39,1],[41,-3],[41,-9],[40,-12],[37,-13],[-37,-13],[-40,-12]];
 for(const side of [-1,1]){
  const at=(u,v,d)=>[side*(.515+u),.544+v,
   (side<0?-1.88697:-1.88784)+u*(.332+.315*u)+v*(.283-1.05*u)-d];
  const row=(pad,d)=>[...rim,rim[0]].map(([x,y])=>at(x*(1-pad/41)*.001,.003+y*(1-pad/13)*.001,d));
  const seat=row(0,.0013),seam=row(1.9,.0013),edge=row(2.9,.0026);
  parts.strip(dark,row(0,-.001),seat);
  parts.strip(dark,seat,seam);
  parts.strip(paint,seam,edge);
  const cap=new T.BufferGeometry(),indices=[];
  cap.setAttribute('position',new T.Float32BufferAttribute([...at(0,.003,.0027),...edge.flat()],3));
  for(let i=1;i<edge.length;i++)indices.push(0,i,i+1);
  cap.setIndex(indices);cap.computeVertexNormals();parts.add(cap,paint);
 }
}

/** The two trim materials are shared by all details on the sprung body. */
export function bmwDetails({chassis,plates,lod,noSnow,finish,longer=0}){
 const parts=assembly(chassis),dark=noSnow(enamel(0x16181b,19,0x181a1d));
 const metal=finish(noSnow(enamel(0x93979d,112,0xaab0b5)),'chrome');
 if(!lod){
  // Thin pressed surround over the edge of the enamel bonnet roundel.
  const bezel=new T.TorusGeometry(.0384,.00235,6,48).scale(1,.875,1);
  parts.add(bezel,metal,[.00097,.7262,-1.9001],[1.089,0,0]);
 }
 for(const plate of plates){
  plate.updateMatrix();
  const holder=lod?new T.BoxGeometry(.534,.128,.018):new RoundedBoxGeometry(.534,.128,.018,1,.005);
  parts.add(holder.translate(0,-.002,-.011).applyMatrix4(plate.matrix),dark);
 }
 // Fit rolled stainless sleeves over the original outlets. The two inner
 // walls sit in shadow and end just ahead of the original bright interior.
 if(!lod)parts.box(dark,[-.49,.275,1.96+longer],[.265,.122,.41],.052,[-.058,0,0]);
 for(const [x,z] of [[-.54505,2.280],[-.4819,2.286]]){
  if(!lod)parts.rod(dark,[x,.279,2.134+longer],[x,.32,2.225+longer],.028,12);
  const lathe=(mat,profile)=>parts.add(new T.LatheGeometry(profile.map(([r,d])=>new T.Vector2(r,d)),lod?12:28),mat,[x,.32065,z+longer],[Math.PI/2,0,0]);
  lathe(metal,[[.0306,-.06],[.0306,-.002],[.0295,-.0004],[.0274,0],[.026,-.0017]]);
  lathe(dark,[[.026,-.0017],[.024,2.263-z],[0,2.263-z]]);
 }
 intakes(chassis,parts,dark,lod);
 if(!lod)bootBadge(parts,metal,longer);
 parts.finish();
}
