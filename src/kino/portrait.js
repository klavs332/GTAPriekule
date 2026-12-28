// High detail for the mechanic at the window. Keep the rig, UV islands and all
// the facial expressions of the recording. Only build this once per shared model.
import * as T from 'three';

const vector=()=>new T.Vector3();
const {smoothstep,lerp}=T.MathUtils;

// Gatis, in millimetres in his bind pose. Work on welded positions before
// computing normals for both the rest pose and every expression. Leave the
// eyeballs, the contact strip of the lids and the inside of the mouth alone.
export function sculpt(p,bones,head){
 for(let i=0;i<p.length/3;i++){
  if(bones[4*i]!==head)continue;
  const x=p[3*i]*1000,y=p[3*i+1]*1000,z=p[3*i+2]*1000;
  if(z<45||y<1630||y>1850)continue;
  const a=Math.abs(x),side=Math.tanh(x/9);
  const oval=(cx,cy,w,h)=>Math.exp(-(((a-cx)/w)**2+((y-cy)/h)**2));
  const front=smoothstep(z,45,95),outside=smoothstep(z,130,136);
  const brow=oval(33,1780,26,12)*smoothstep(y,1768,1776);
  const cheek=oval(48,1736,23,17)*(1-smoothstep(y,1748,1756));
  const hollow=oval(54,1704,19,21),jaw=oval(49,1675,24,25);
  const nose=oval(0,1722,17,14)*smoothstep(z,126,150);
  const chin=oval(0,1654,28,14),lip=oval(0,1682,18,4)*outside;
  p[3*i]+=.001*front*(side*(1.9*cheek-1.6*hollow+2.6*jaw+.9*nose)+1.15*nose-.65*chin);
  p[3*i+1]+=.001*front*((2.2+.65*side)*brow+.65*side*cheek+.85*nose+.65*chin);
  p[3*i+2]+=.001*front*(1.45*brow+3.1*cheek-2*hollow+1.35*jaw-1.8*nose+1.2*chin+.85*lip);
 }
}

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
  if(Math.max(A.y,B.y,C.y)<1.633)continue;
  const area=D.subVectors(B,A).cross(W.subVectors(C,A)).length()*.5;
  // The brow covers only a few square centimetres. Sample this strip
  // separately so even the pale outer tips carry individual hairs.
  const dense=Math.min(A.y,B.y,C.y)<1.800&&Math.max(A.y,B.y,C.y)>1.765&&Math.max(A.z,B.z,C.z)>.091;
  const jaw=Math.min(A.y,B.y,C.y)<1.741&&Math.max(A.z,B.z,C.z)>.031;
  const density=dense?1410000:jaw?515000:226000;
  const count=Math.floor(area*density+rand());
  for(let j=0;j<count;j++){
   const u=Math.sqrt(rand()),v=u*rand(),x=1-u,y=u-v,z=v;
   const sample=(attr,t)=>attr.array[a*attr.itemSize+t]*x+attr.array[b*attr.itemSize+t]*y+attr.array[c*attr.itemSize+t]*z;
   const s=sample(uv,0),t=sample(uv,1),h=1-t,l=Math.abs(s-.5);
   if(h>.56)continue;
   P.set(sample(position,0),sample(position,1),sample(position,2));
   const side=Math.sign(P.x),top=smoothstep(P.y,1.803,1.87);
   const r=pixels[4*(Math.floor(t*size)*size+Math.floor(s*size))];
   const brow=h>.229&&h<.266&&l<.116&&l>.021&&P.z>.087;
   const hair=h<.22||l>.22&&h<.40&&P.z<.035;
   const moustache=h>.361&&h<.407&&l<.089;
   const facial=!brow&&!hair;
   let fullness=1;
   if(hair){
    if(density>226000&&rand()>226000/density||r>153||l>.218&&l<.32&&h>.286&&P.z>.003)continue;
    if(rand()<smoothstep(r,85,153))continue;
   }else if(facial){
    // Keep roots out of the lip line, nostrils, ears and lower neck.
    if(h<.307||l>.216||P.z<.035||P.y<1.634||r>181)continue;
    if(moustache){
     const edge=.389+.016*smoothstep(l,.01,.081);
     fullness=smoothstep(h,.361,.371)*(1-smoothstep(h,edge-.005,edge));
     fullness*=.35+.65*smoothstep(l,0,.007);
    }else{
     const edge=.429-.105*smoothstep(l,.061,.18);
     const patch=(1-smoothstep(l,.013,.046))*smoothstep(h,.421,.437);
     fullness=Math.max(patch,smoothstep(h,edge-.013,edge+.014))*(1-smoothstep(l,.197,.216));
     if(h<.421&&l<.073)continue;
    }
    fullness*=1-smoothstep(r,93,181);
    if(rand()>fullness)continue;
   }
   N.set(sample(normal,0),sample(normal,1),sample(normal,2)).normalize();
   const o=hair?scalp:beard;
   let length,width,lift,bend=0;
   if(brow){
    const along=(l-.021)/.095,tail=smoothstep(along,.53,1);
    const arch=.246+.029*(along-.44)**2+.003*tail+.0008*side;
    const cross=(h-arch)/(.0085-.004*tail);
    const coverage=smoothstep(along,0,.17)*(1-smoothstep(along,.79,1))*(1-smoothstep(Math.abs(cross),.38,1.24));
    if(rand()>coverage)continue;
    // At the nose the hairs grow up. The top and bottom rows converge
    // towards the temple and bend down at the end of the arch.
    const inner=1-smoothstep(along,0,.30);
    D.set(side*(1-.65*inner),.12+.84*inner+.52*cross-.6*tail,-.25);
    length=(.0032+.0035*rand())*(1-.32*tail);
    width=.00019+.0002*rand();lift=.00046+.00056*rand();bend=side*.00036;
   }else if(hair){
    const sweep=top*smoothstep(P.z,-.05,.08)*smoothstep(P.y,1.825,1.86);
    const front=smoothstep(P.z,.068,.106)*smoothstep(P.y,1.80,1.832);
    const lock=Math.sin(P.x*350+P.z*88);
    D.set(-.58*sweep+.20*lock,lerp(-1,.8,top)+front,-.45-.78*top);
    length=(.005+.023*sweep)*(.62+.62*rand())*(1-.44*smoothstep(r,80,150));
    width=(.00046+.00065*top)*(.54+rand());
    lift=(.0019+.009*sweep)*(.62+.46*rand()+.17*lock);
    bend=.11*length*lock;
   }else{
    // The grain follows the jaw towards the chin. Adjacent hairs share
    // a curl, with short, fine stubble along the transition to bare skin.
    const chin=smoothstep(h,.417,.476),curl=Math.sin(510*P.x+270*P.y+120*P.z);
    const sweep=moustache?1.1-.55*smoothstep(l,.02,.08):-.46*smoothstep(l,.02,.13);
    D.set(side*sweep+.2*curl,-1,-.23+.6*chin);
    length=(moustache?.0034:.0049+.0045*chin)*(.65+.65*rand())*(.45+.55*fullness);
    width=.00027*(.68+.72*rand());lift=length*(.23+.24*rand());
    bend=length*(.09*curl+.16*(rand()-.5));
   }
   D.addScaledVector(N,-D.dot(N)).normalize();
   W.crossVectors(D,N).normalize();
   D.addScaledVector(W,(rand()-.5)*(hair?.28:.49)).normalize();
   W.crossVectors(D,N).normalize().addScaledVector(N,(rand()-.5)*.5);
   const start=o.p.length/3,shade=.57+1.6*rand()**3,grey=rand()<(hair?.006:brow?.004:.013);
   const vertex=(along,up,across,tone)=>{
    tip.copy(P).addScaledVector(D,length*along).addScaledVector(N,up).addScaledVector(W,across*width*.5+4*along*(1-along)*bend);
    o.p.push(tip.x,tip.y,tip.z);o.n.push(N.x,N.y,N.z);
    const f=tone*shade*(brow?1.56:facial?1.38:1);
    if(grey)o.c.push(.14*f,.109*f,.084*f);
    else o.c.push(.042*f,.023*f,.014*f);
   };
   vertex(0,-.00009,-1,.49);vertex(0,-.00009,1,.49);
   vertex(.48,lift,-.68,1);vertex(.48,lift,.68,1);vertex(1,lift*.76,0,facial?1.64:1.28);
   o.indices.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4);
   if(!hair)o.roots.push([a,b,c,x,y,z,start,o.p.length/3]);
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
    o.roots.forEach(([a,b,c,x,y,z,start,end])=>{
     for(let j=0;j<3;j++){
      const d=array[3*a+j]*x+array[3*b+j]*y+array[3*c+j]*z;
      for(let i=start;i<end;i++)delta[i*3+j]=d;
     }
    });
    return new T.BufferAttribute(delta,3);
   });
  }
  return g;
 }
 return [geometry(scalp),geometry(beard)];
}

export function attachHair(bone,parts,face){
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68,envMapIntensity:.43});
 material.defines={...material.defines,NO_SNOW:1};
 // Both sides of a ribbon share the outward normal of the skin.
 material.onBeforeCompile=s=>{
  const begin='#include <normal_fragment_begin>';
  s.fragmentShader=s.fragmentShader.replace(begin,begin+'\n normal*=faceDirection;');
 };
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
 vec2 orbit=(faceUV-vec2(.068,.27))/vec2(.053,.027);
 float underBrow=exp(-dot(orbit,orbit));
 // A padded rectangle on the left of the atlas cuts across the neck.
 // Use the rest pose so colour, pores and the soft shadow stay on the skin.
 float neck=(1.-vWet)*(1.-smoothstep(1.598,1.644,vRest.y));
 vec2 throat=vec2(vRest.x+.48*vRest.z,vRest.y-.37*vRest.z);
 float grainNeck=pore(throat*81.)-.5;
 float tendon=smoothstep(.008,.020,abs(abs(vRest.x)-(.016+.47*(vRest.y-1.54))));
 float collar=smoothstep(1.48,1.574,vRest.y);
 vec3 neckTone=vec3(.525,.292,.20)*(.84+.16*collar+.09*grainNeck+.05*(1.-tendon));
 diffuseColor.rgb=mix(diffuseColor.rgb,neckTone,neck);
 float beardMask=1.-smoothstep(.055,.185,diffuseColor.r);
 float skinMask=(1.-vWet)*(1.-beardMask)*max(neck,1.-smoothstep(.61,.65,faceUV.y));
 // Smooth the high-contrast baked stubble under the finer moving hair.
 float whiskers=smoothstep(.319,.36,faceUV.y)*(1.-smoothstep(.535,.567,faceUV.y))*(1.-smoothstep(.195,.22,faceUV.x));
 float lip=1.-smoothstep(.012,.022,abs(faceUV.y-.405));
 whiskers*=1.-lip*(1.-smoothstep(.05,.08,faceUV.x));
 float cover=whiskers*(1.-smoothstep(.09,.30,diffuseColor.r));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.034,.022),.51*cover);
 // Keep a soft shadow at the roots even below the size of a single hair.
 float along=clamp((faceUV.x-.021)/.095,0.,1.),tail=smoothstep(.53,1.,along);
 float arch=.246+.029*(along-.44)*(along-.44)+.003*tail+.0008*sign(vMapUv.x-.5);
 float dist=(faceUV.y-arch)/(.008-.004*tail);
 float brows=exp(-dist*dist)*smoothstep(0.,.21,along)*(1.-smoothstep(.78,1.,along));
 vec2 cheek=(faceUV-vec2(.102,.336))/vec2(.058,.034);
 vec2 nose=(faceUV-vec2(.0,.347))/vec2(.038,.023);
 float blush=exp(-dot(cheek,cheek))+.64*exp(-dot(nose,nose));
 float mottling=pore(vMapUv*93.)-.5;
 float freckle=smoothstep(.78,.93,pore(vMapUv*235.))*(1.-smoothstep(.25,1.1,length(fwidth(vMapUv))*235.));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.86,1.,1.09)+mottling*vec3(.05,.085,.12)-freckle*vec3(.12,.18,.21)+blush*vec3(.058,-.03,-.014),skinMask);
 diffuseColor.rgb*=(1.-.24*underBrow)*(1.-.56*brows);
`;
export const portraitLight=`
 // Fill shadowed planes with sky bounce. Roll off the sun on the red
 // channel before the film tone curve erases the colour of the skin.
 float hot=smoothstep(.24,1.25,outgoingLight.r);
 outgoingLight*=mix(vec3(1.),vec3(.94-.33*hot,.98-.09*hot,1.04+.08*hot),skinMask);
 outgoingLight+=skinMask*vec3(.023,.018,.016)*(1.-round);
 outgoingLight*=1.-.18*beardMask;
 outgoingLight+=cover*vec3(.008,.005,.003);
 outgoingLight*=1.-neck*(.10+.22*smoothstep(1.545,1.632,vRest.y));
 outgoingLight*=1.-.30*brows;
 if(vWet>.5){
  // The atlas is mirrored inconsistently. Construct each iris relative to
  // its pivot, then reflect the lights off the moving sphere in view space.
  vec2 q=vRest.xy/.00645;
  float r=length(q),aa=max(.015,fwidth(r)),angle=atan(q.y,q.x);
  float detail=1.-smoothstep(.10,.29,aa);
  float fibre=.65+detail*(.12*sin(43.*angle+2.*sin(7.*angle)+r*7.)+.1*sin(91.*angle-r*5.));
  float ring=1.-smoothstep(.78,1.02,r);
  vec3 iris=mix(vec3(.012,.009,.008),mix(vec3(.16,.102,.049),vec3(.049,.082,.073),smoothstep(.36,.8,r)),ring*fibre);
  iris*=.04+.96*smoothstep(.39-aa,.42+aa,r);
  vec3 cornea=normalize(vCornea);
  float visible=smoothstep(.02,.84,dot(cornea,V));
  float shade=.34+.66*smoothstep(-.28,.21,V.y-cornea.y);
  vec3 sclera=mix(vec3(.183,.153,.132),vec3(.081,.059,.052),smoothstep(1.,2.15,r));
  vec3 eye=mix(iris,sclera,smoothstep(.96-aa,1.03+aa,r))*shade*(.69+.31*visible);
  vec3 reflected=reflect(-V,cornea);
  float glint=dot(reflected,normalize(vec3(.38,.16,.91)));
  float window=dot(reflected,normalize(vec3(-.43,.19,.88)));
  eye+=visible*(vec3(1.6,1.52,1.39)*smoothstep(.98,.999,glint)+vec3(.65,.78,1.)*.32*smoothstep(.973,1.,window));
  eye+=visible*vec3(.026,.036,.048)*smoothstep(.03,.38,reflected.y);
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
