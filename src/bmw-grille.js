import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bonnet cut-out on one side, in mm: source x,y and facelift x,y. Match the
// existing vertices on both the face and return, including the split normals.
// The chromed rim and the recessed blades use the same curved boundary.
const aperture=[
 [10,609,6,610],[9,556,8,563],[13,541,14,545],[22,532,26,534],[37,526,51,528],
 [163,527,144,526],[251,529,212,532],[270,538,243,541],[280,551,265,556],
 [297,582,289,582],[305,605,305,607],[308,634,315,636],[306,658,315,655],
 [294,675,305,669],[275,683,283,676],[247,688,249,679],[186,691,172,682],
 [62,693,83,683],[34,688,44,680],[21,678,22,673],[13,661,11,654]
];
const centre=1.3;
const front=(x,y)=>-1971.5+.205*(y-525)+.000122*x*x;

function seat(g){
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const X=p.getX(i)*1000-centre,x=Math.abs(X),y=p.getY(i)*1000,z=p.getZ(i)*1000;
  if(x>324||z> -1890||y<524||y>698)continue;
  const point=aperture.find(([u,v])=>Math.abs(u-x)<4.5&&Math.abs(v-y)<3.5);
  if(!point)continue;
  const [,,u,v]=point;
  const depth=z-front(x,y)>9?16:0;
  p.setXYZ(i,(centre+Math.sign(X)*u)*.001,v*.001,(front(u,v)+depth)*.001);
 }
}

// A loft rather than an extrusion: the grille leans with the bonnet and
// curves back towards each headlight. Edges roll from bright to shadow.
function insert(chrome,lod){
 const curve=new T.CatmullRomCurve3(aperture.map(([,,x,y])=>new T.Vector3(x,y,0)),true);
 const ring=curve.getPoints(aperture.length*(lod?1:4)).slice(0,-1);
 const pos=[],idx=[],ao=[];
 for(const side of [-1,1]){
  const add=(x,y,recess,shade=0)=>{
   pos.push(.001*(centre+side*x),.001*y,.001*(front(x,y)+recess));
   ao.push(shade);
  };
  function join(a,b,c,d){
   if(side>0)idx.push(a,b,c,c,d,a);else idx.push(a,d,c,c,b,a);
  }
  function band(profile){
   const start=ao.length,n=profile.length;
   for(const [k,p] of ring.entries()){
    const t=curve.getTangent(k/ring.length);
    for(const [i,[inset,depth,shade]] of profile.entries()){
     add(p.x-inset*t.y,p.y+inset*t.x,depth,shade);
     if(i){
      const a=start+k*n+i-1,b=start+((k+1)%ring.length)*n+i-1;
      join(a,a+1,b+1,b);
     }
    }
   }
  }
  if(chrome){
   band(lod?[[-1,-1],[4,-9],[13,-7],[16,8,100]]:
    [[-1.6,0,85],[0,-5,18],[3,-8],[6,-9],[10,-8.5],[13.2,-6.8],[14.5,-4],[15,7,92],[15,13,150]]);
  }else{
   band([[-3.4,1],[-2,-2],[2,-3],[14,2],[13,60,185]]);
   const start=ao.length;
   for(const {x,y} of ring)add(x,y,57,230);
   for(let i=1;i<ring.length-1;i++)idx.push(start,start+i,start+i+1);
  }
  // Clip each slat against the asymmetric opening. The blade extends into
  // the duct, with a much narrower brushed edge just behind the rolled lip.
  for(let k=0;k<12;k++){
   const x=32+k*22.9,ys=[];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if((a.x>x)!==(b.x>x))ys.push(a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x));
   }
   if(ys.length!==2)continue;
   const low=Math.min(...ys)+5,high=Math.max(...ys)-6;
   const profile=chrome?(lod?[[-1.85,7],[1.85,7]]:[[-2.2,9],[-1.1,6.6],[.6,6.1],[2.2,8.8]]):
    [[-3.1,52],[-2.8,9],[0,8],[2.8,9],[3.1,52]];
   const m=profile.length,steps=lod?1:4;
   for(let j=0;j<=steps;j++){
    const t=j/steps,y=low+t*(high-low);
    for(const [i,[dx,depth]] of profile.entries()){
     add(x+dx+(t-.5)*k*.36,y,depth-1.7*Math.sin(t*Math.PI),chrome?12:85);
     const a=ao.length-1;
     if(i&&j)join(a-m-1,a-1,a,a-m);
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();
 const Type=chrome?Int16Array:Int8Array;
 const normals=Type.from(g.attributes.normal.array,v=>Math.round((chrome?32767:127)*v));
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
 g.setAttribute('cavity',new T.BufferAttribute(Uint8Array.from(ao),1,true));
 return g;
}

// Replace rather than overlay the former grille. Batch both halves with the
// existing trim, so neither the bezel nor the slats add a draw call.
export function fitGrille(g,role,lod){
 if(role==='paint')seat(g);
 if(role!=='black'&&role!=='chrome')return g;
 const p=g.attributes.position,indices=g.index.array,keep=[];
 function inside(i){
  return Math.abs(p.getX(i))<.32&&p.getZ(i)< -1.865&&p.getY(i)>.518&&p.getY(i)<.70;
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(!inside(a)||!inside(b)||!inside(c))keep.push(a,b,c);
 }
 g.setIndex(keep);
 return mergeGeometries([g,insert(role==='chrome',lod)]);
}
