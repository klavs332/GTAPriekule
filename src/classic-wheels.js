import * as T from 'three';
import {assembly} from './car.js';

const pi=Math.PI;
export function tyreFinish(m){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-classic-tyre';
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(m,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float radius=length(carPoint.yz);
   float shoulder=smoothstep(.306,.325,radius);
   float azimuth=atan(carPoint.z,carPoint.y);
   float phase=azimuth*67.+abs(carPoint.x)*56.+.37*sin(azimuth*15.);
   float blocks=smoothstep(.72,.93,cos(phase));
   float sipes=smoothstep(.68,.95,cos(phase*3.+1.9*sin(carPoint.x*170.)));
   float groove=1.-smoothstep(.0012,.0038,min(abs(abs(carPoint.x)-.058),abs(abs(carPoint.x)-.019)));
   float knurl=smoothstep(.273,.294,radius)*cos(azimuth*268.);
   float detail=1.-smoothstep(.0015,.007,length(fwidth(carPoint)));
   outgoingLight*=mix(1.,.94+.08*knurl*(1.-shoulder)-shoulder*(.53*blocks+.17*sipes),detail);
   outgoingLight*=1.-.73*groove*shoulder;
   #include <opaque_fragment>`);
 };
 return m;
}

// Preserve the coupe's five paired spokes. Each rib flares into the
// barrel at its outer end, with a bright edge and a darker return.
function casting(wheel,mats,lod){
 const {silver,trim,bright,steel}=mats;
 const pos=[],idx=[];
 const profile=lod?[[0,0],[1,-.005],[.75,-.023],[-.75,-.023],[-1,-.005]]:
  [[-.83,-.001],[-.49,0],[.5,0],[.85,-.001],[1,-.005],[.72,-.025],[-.72,-.025],[-1,-.005]];
 const steps=lod?[[.052,.101,.006,.014],[.121,.103,.015,.011],[.195,.089,.027,.014]]:
  [[.049,.101,.006,.014],[.067,.106,.007,.013],[.098,.108,.012,.011],
   [.142,.105,.018,.01],[.171,.099,.024,.01],[.188,.093,.027,.013],[.197,.088,.028,.017]];
 for(let i=0;i<5;i++)for(const branch of [-1,1]){
  const a=i*2*pi/5,c=Math.cos(a),s=Math.sin(a);
  for(const [row,[r,x,offset,width]] of steps.entries()){
   for(const [col,[w,d]] of profile.entries()){
    const k=pos.length/3,h=offset*branch+w*width;
    pos.push(x+d,r*c-h*s,r*s+h*c);
    if(row){
     const n=profile.length,next=col===n-1?k+1-n:k+1;
     idx.push(k-n,k,next,k-n,next,next-n);
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();wheel.add(g,silver);
 const pin=(mat,x,y,z,r,d,n)=>wheel.rod(mat,[x,y,z],[x+d,y,z],r,n);
 pin(silver,.051,0,0,.065,.054,lod?18:40);
 pin(steel,.104,0,0,.031,.004,24);
 pin(trim,.107,0,0,.027,.003,24);
 for(let i=0;i<5;i++){
  const a=(i+.5)*2*pi/5,y=.047*Math.cos(a),z=.047*Math.sin(a);
  pin(trim,.104,y,z,.011,.003,lod?6:12);
  pin(steel,.107,y,z,.0075,.005,6);
 }
 if(lod)return;
 for(const s of [-1,1])wheel.rod(bright,[.111,.012*s,.006],[.111,0,-.006],.0026,5);
 pin(trim,.069,.151,.118,.0048,.031,7);
}

export function classicWheel(parent,side,z,mats,lod){
 const pivot=new T.Group();
 pivot.position.set(side*.78,.33,z);parent.add(pivot);
 const rolling=new T.Group();pivot.add(rolling);
 const wheel=assembly(rolling);
 if(side<0)wheel.group.rotation.y=pi;
 const n=lod?30:56;
 function turn(material,points){
  const shape=points.map(([r,d])=>new T.Vector2(r*.001,d*.001));
  wheel.add(new T.LatheGeometry(shape,n),material,null,[0,0,-pi/2]);
 }
 const tyre=lod?[[199,-94],[264,-113],[310,-105],[329,-75],[329,75],[310,105],[264,113],[199,94]]:
  [[200,-96],[246,-110],[278,-113],[302,-109],[315,-102],[325,-91],
   [329,-76],[330,-62],[324,-60],[324,-56],[330,-54],[330,-23],[324,-21],
   [324,-17],[330,-15],[330,15],[324,17],[324,21],[330,23],[330,54],[324,56],
   [324,60],[330,62],[329,76],[325,91],[315,102],[302,109],[282,112],
   [280,113],[278,112],[254,113],[236,111],[234,113],[231,112],[212,105],[200,96]];
 turn(mats.rubber,tyre);
 turn(mats.steel,[[208,-102],[193,-98],[189,-42],[188,64],[192,92]]);
 turn(mats.silver,[[192,76],[191,92],[195,102],[205,104],[211,101],[212,95]]);
 if(!lod)turn(mats.bright,[[199,104],[201,105],[206,104]]);
 turn(mats.disc,[[48,48],[76,47],[86,27],[143,27],[146,26],[146,5],[64,5]]);
 casting(wheel,mats,lod);
 const meshes=wheel.finish();
 for(const mesh of meshes.children){
  mesh.castShadow=mesh.material===mats.rubber;
  mesh.name=mesh.castShadow?'classic tyre':'classic wheel';
 }
 const brake=assembly(pivot);
 brake.box(mats.steel,[side*.013,.025,.154],[.066,.133,.029],.012,[-.17,0,0]);
 brake.box(mats.steel,[side*.041,.023,.129],[.022,.119,.052],.011,[-.17,0,0]);
 if(!lod)brake.rod(mats.silver,[side*.054,-.031,.137],[side*.054,.073,.12],.003,5);
 brake.finish();
 return {pivot,rolling,z};
}
