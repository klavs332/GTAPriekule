// High detail for the mechanic at the window. Keep the rig, UV islands and all
// the facial expressions of the recording. Only build this once per shared model.
import * as T from 'three';

const vector=()=>new T.Vector3();
const {smoothstep,lerp}=T.MathUtils;

/** Split each face into four, projecting the middle of short edges towards
 * the tangent planes at their ends. Use the same rule on both sides of UV seams. */
export function refine(source){
 const g=new T.BufferGeometry(),edges=new Map(),vertices=[],index=[];
 function point(a,b=a){
  const key=Math.min(a,b)*65536+Math.max(a,b);
  if(!edges.has(key)){edges.set(key,vertices.length);vertices.push([a,b])}
  return edges.get(key);
 }
 const ix=source.index.array;
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2],x=point(a,b),y=point(b,c),z=point(c,a);
  index.push(point(a),x,z,x,point(b),y,z,y,point(c),x,y,z);
 }
 g.setIndex(index);
 const attr=(size,ArrayType=Float32Array,norm=false)=>new T.BufferAttribute(new ArrayType(vertices.length*size),size,norm);
 function average(a){
  const n=a.itemSize,o=attr(n);
  for(let i=0;i<vertices.length;i++){
   const [u,v]=vertices[i];
   for(let j=0;j<n;j++)o.array[i*n+j]=(a.array[u*n+j]+a.array[v*n+j])*.5;
  }
  return o;
 }
 const {position,normal,uv,skinIndex,skinWeight}=source.attributes;
 const p=average(position),n=average(normal),bones=attr(4,Uint8Array),weights=attr(4);
 const d=vector(),na=vector(),nb=vector(),mid=vector();
 vertices.forEach(([a,b],i)=>{
  if(a!==b){
   na.fromBufferAttribute(normal,a);nb.fromBufferAttribute(normal,b);
   d.fromBufferAttribute(position,b).sub(mid.fromBufferAttribute(position,a));
   const k=.125*smoothstep(na.dot(nb),.1,.68)*(1-smoothstep(d.length(),.035,.10));
   mid.fromBufferAttribute(p,i).addScaledVector(na,k*d.dot(na)).addScaledVector(nb,-k*d.dot(nb));
   p.setXYZ(i,mid.x,mid.y,mid.z);
   mid.fromBufferAttribute(n,i).normalize();n.setXYZ(i,mid.x,mid.y,mid.z);
  }
  // Two neighbouring vertices need not use the same set of bones.
  const blend=new Map();
  for(const j of [a,b])for(let t=0;t<4;t++){
   const bone=skinIndex.array[j*4+t],weight=skinWeight.getComponent(j,t);
   if(weight)blend.set(bone,(blend.get(bone)||0)+weight);
  }
  const main=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4),total=main.reduce((sum,w)=>sum+w[1],0);
  main.forEach(([bone,w],t)=>{bones.array[i*4+t]=bone;weights.array[i*4+t]=w/total});
 });
 g.setAttribute('position',p);g.setAttribute('normal',n);g.setAttribute('uv',average(uv));
 g.setAttribute('skinIndex',bones);g.setAttribute('skinWeight',weights);
 for(const name in source.morphAttributes)g.morphAttributes[name]=source.morphAttributes[name].map(average);
 g.morphTargetsRelative=source.morphTargetsRelative;
 return g;
}

// Ribbons are anchored in triangles, so the moustache follows his upper lip
// and the eyebrows move with their individual morphs. The scalp is rigid.
export function groom(head,image){
 const {position,normal,uv}=head.attributes,ix=head.index.array;
 const canvas=document.createElement('canvas'),size=512;
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,size,size);
 const pixels=ctx.getImageData(0,0,size,size).data;
 let seed=1057;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const part=()=>({p:[],n:[],c:[],indices:[],roots:[]}),scalp=part(),beard=part();
 const A=vector(),B=vector(),C=vector(),P=vector(),N=vector(),D=vector(),W=vector(),tip=vector();
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2];
  A.fromBufferAttribute(position,a);B.fromBufferAttribute(position,b);C.fromBufferAttribute(position,c);
  if(Math.max(A.y,B.y,C.y)<1.645)continue;
  const area=D.subVectors(B,A).cross(W.subVectors(C,A)).length()*.5;
  const count=Math.floor(area*194000+rand());
  for(let j=0;j<count;j++){
   const u=Math.sqrt(rand()),v=u*rand(),x=1-u,y=u-v,z=v;
   const sample=(attr,t)=>attr.array[a*attr.itemSize+t]*x+attr.array[b*attr.itemSize+t]*y+attr.array[c*attr.itemSize+t]*z;
   const s=sample(uv,0),t=sample(uv,1),h=1-t,l=Math.abs(s-.5);
   const r=pixels[4*(Math.floor(t*size)*size+Math.floor(s*size))];
   // The atlas includes eyes, teeth and the inside of the mouth too.
   if(h>.56||r>149||l>.218&&l<.32&&h>.286&&P.z>.003)continue;
   P.set(sample(position,0),sample(position,1),sample(position,2));
   N.set(sample(normal,0),sample(normal,1),sample(normal,2)).normalize();
   const side=Math.sign(P.x),top=smoothstep(P.y,1.803,1.87);
   const hair=h<.22||l>.22&&h<.40&&P.z<.035;
   const brow=h>.224&&h<.263&&l<.13&&l>.021;
   const moustache=h>.352&&h<.41&&l<.089;
   if(!hair&&!brow&&!moustache&&(h<.325||l>.215||P.z<.038||h<.423&&l<.064))continue;
   if(rand()<smoothstep(r,85,149))continue;
   const o=hair?scalp:beard;
   let length,width,lift;
   if(hair){
    const sweep=top*smoothstep(P.z,-.05,.08)*smoothstep(P.y,1.825,1.86);
    D.set(-.50*sweep+rand()*.32-.16,lerp(-1,.65,top),-.5-.65*top);
    length=(.006+.021*sweep)*(.58+.73*rand());width=(.00062+.00096*top)*(.5+rand());
    lift=(.0024+.009*sweep)*(.5+.75*rand());
   }else{
    D.set(side*(brow?1:moustache?.74:-.18)+.42*(rand()-.5),brow?.45-l*6:-1,-.12);
    length=(brow?.005:moustache?.0045:.0075)*(.55+.85*rand());
    width=(brow?.00055:.0008)*(.62+.84*rand());lift=length*(.23+.46*rand());
   }
   D.addScaledVector(N,-D.dot(N)).normalize();
   W.crossVectors(D,N).normalize();
   D.addScaledVector(W,(rand()-.5)*.49).normalize();
   W.crossVectors(D,N).normalize().addScaledVector(N,(rand()-.5)*.65).multiplyScalar(width*.5);
   const start=o.p.length/3,shade=.64+1.5*rand()**3,grey=rand()<(hair?.008:.028);
   const vertex=(along,up,across,tone)=>{
    tip.copy(P).addScaledVector(D,length*along).addScaledVector(N,up).addScaledVector(W,across);
    o.p.push(tip.x,tip.y,tip.z);o.n.push(N.x,N.y,N.z);
    const f=tone*shade;
    if(grey)o.c.push(.14*f,.109*f,.084*f);
    else o.c.push(.032*f,.016*f,.009*f);
   };
   vertex(0,-.00035,-1,.45);vertex(0,-.00035,1,.45);
   if(hair){
    vertex(.48,lift,-.62,1);vertex(.48,lift,.62,1);vertex(1,lift*.8,0,1.25);
    o.indices.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4);
   }else{
    vertex(1,lift,0,1.28);o.indices.push(start,start+1,start+2);
    o.roots.push([a,b,c,x,y,z]);
   }
  }
 }
 function geometry(o){
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',o.p],['normal',o.n],['color',o.c]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.setIndex(o.indices);
  if(o===beard){
   g.morphTargetsRelative=true;
   g.morphAttributes.position=head.morphAttributes.position.map(({array})=>{
    const delta=new Float32Array(o.p.length);
    o.roots.forEach(([a,b,c,x,y,z],i)=>{
     for(let j=0;j<3;j++)delta[i*9+j]=delta[i*9+j+3]=delta[i*9+j+6]=array[3*a+j]*x+array[3*b+j]*y+array[3*c+j]*z;
    });
    return new T.BufferAttribute(delta,3);
   });
  }
  return g;
 }
 return [geometry(scalp),geometry(beard)];
}

export function attachHair(bone,parts,face){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.71,envMapIntensity:.35});
 material.defines={...material.defines,NO_SNOW:1};
 const centre=bone.getWorldPosition(vector());
 parts.forEach((g,i)=>{
  const o=new T.Mesh(g,material);o.name=i?'Bārda un uzacis':'Mati';
  o.position.copy(centre).negate();o.userData.moves=true;o.frustumCulled=false;
  if(i)o.morphTargetInfluences=face.morphTargetInfluences;
  bone.add(o);
 });
 return material;
}

// These coordinates belong to Gatis' head atlas. Keep the iris on the rotating
// eyeball and the catchlight in view space, so the two move independently.
export const complexion=`
 vec2 faceUV=vec2(abs(vMapUv.x-.5),1.-vMapUv.y);
 float underBrow=exp(-dot((faceUV-vec2(.068,.27))/vec2(.053,.027),(faceUV-vec2(.068,.27))/vec2(.053,.027)));
 float beardMask=1.-smoothstep(.055,.185,diffuseColor.r);
 float skinMask=(1.-vWet)*(1.-beardMask)*(1.-smoothstep(.59,.62,faceUV.y));
 float mottling=pore(vMapUv*93.)-.5;
 float freckle=smoothstep(.78,.93,pore(vMapUv*235.))*(1.-smoothstep(.25,1.1,length(fwidth(vMapUv))*235.));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.87,.98,1.05)+mottling*vec3(.04,.11,.14)-freckle*vec3(.12,.18,.21),skinMask);
 diffuseColor.rgb*=1.-.32*underBrow;
`;
export const portraitLight=`
 // Soft bounce in the shadow of the nose, less glare on the forehead.
 outgoingLight*=mix(vec3(1.),vec3(.90,.96,1.02),skinMask);
 outgoingLight+=skinMask*vec3(.015,.016,.018)*(1.-round);
 outgoingLight*=1.-.27*beardMask;
 if(vWet>.5){
  vec2 q=(vec2(vMapUv.x,1.-vMapUv.y)-vec2(.2635,.9325))/vec2(.018,.0185);
  float r=length(q),aa=max(.015,fwidth(r)),angle=atan(q.y,q.x);
  float fibre=.55+.23*sin(43.*angle+2.*sin(7.*angle)+r*7.)+.22*sin(91.*angle-r*5.);
  float ring=1.-smoothstep(.77,1.02,r);
  vec3 iris=mix(vec3(.009,.007,.006),mix(vec3(.14,.099,.048),vec3(.05,.074,.068),smoothstep(.35,.76,r)),ring*fibre);
  iris*=.065+.935*smoothstep(.37-aa,.4+aa,r);
  float shade=.25+.75*smoothstep(-.54,.48,q.y);
  vec3 sclera=vec3(.25,.20,.17)*(1.-.62*smoothstep(.98,2.1,r));
  vec3 eye=mix(iris,sclera,smoothstep(.94-aa,1.08+aa,r))*shade*(.85+.22*round);
  vec3 reflected=reflect(-V,N);
  float glint=dot(reflected,normalize(vec3(.41,.44,.8)));
  float window=dot(reflected,normalize(vec3(-.39,.24,.89)));
  eye+=vec3(1.,.88,.63)*smoothstep(.986,1.,glint)*.82;
  eye+=vec3(.46,.69,1.)*(.25*smoothstep(.975,.999,window)+.045*smoothstep(.05,.42,reflected.y));
  // The convex cornea has a tighter highlight than the eye mesh underneath.
  vec2 spot=(q+vec2(-.29,.19))+.45*(N.xy-V.xy);
  eye+=vec3(.84,.9,1.)*(1.-smoothstep(.025,.107+.35*aa,length(spot)));
  outgoingLight=eye;
 }
`;

// Worn ribbing around each cuff and a double row of ochre topstitching.
export const workwear=`
 vec2 clothUV=vec2(abs(vMapUv.x-.5),1.-vMapUv.y);
 float sleeve=step(.218,clothUV.x)*smoothstep(.54,.56,clothUV.y)*(1.-smoothstep(.605,.612,clothUV.y));
 float hem=smoothstep(.575,.581,clothUV.y)*(1.-smoothstep(.596,.60,clothUV.y))*sleeve;
 float thread=1.-smoothstep(.00045,.00155,abs(abs(clothUV.y-.589)-.006));
 float hand=smoothstep(.60,.637,clothUV.y)*smoothstep(.23,.29,clothUV.x);
 float wear=.72+.28*cos(clothUV.x*1140.);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.57,.68),hem);
 diffuseColor.rgb+=vec3(.24,.116,.034)*thread*wear*sleeve;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.91,.97,1.06),hand);
`;
