import * as T from 'three';
import plate from './portrets.png';
// Neutral 3D vertex to front portrait. Sample the colour of the skin only.
// Coordinates are attached to the neutral mesh before skeleton and morphs.
const marks=[
 [627,206,628,229],[470,185,470,190],[807,183,795,185],[627,370,629,376],
 [305,400,336,400],[949,400,918,400],[307,590,333,581],[948,590,925,581],
 [381,483,385,483],[464,456,459,455],[562,455,569,456],
 [688,455,690,455],[789,456,790,455],[865,483,862,483],
 [430,523,439,521],[487,507,494,501],[487,541,494,533],[545,530,555,523],
 [707,530,707,523],[766,507,766,501],[767,541,766,532],[823,523,824,519],
 [630,576,634,571],[560,673,562,663],[695,673,704,663],
 [590,705,594,691],[627,718,636,705],[669,705,677,692],
 [470,780,476,777],[786,780,784,777],[518,821,528,802],[624,814,634,797],[732,822,739,803],
 [627,856,633,836],[390,797,398,788],[860,797,862,786],[625,1026,630,1012],
 [470,960,470,936],[780,960,775,940],[426,640,435,632],[833,640,832,632]
];
function coords(g){
 const p=g.attributes.position,q=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){
  const x=627+p.getX(i)*4000,y=627+(1.735-p.getY(i))*4000;
  let sx=0,sy=0,sum=0;
  for(const [a,b,u,v] of marks){
   const f=1/(250+(x-a)**2+(y-b)**2),w=f*f;
   sx+=w*(u-a);sy+=w*(v-b);sum+=w;
  }
  q[2*i]=(x+sx/sum)/1254;q[2*i+1]=1-(y+sy/sum)/1254;
 }
 g.setAttribute('frontUV',new T.BufferAttribute(q,2));
}
const fragment=`
 vec2 facePt = vec2(vFrontUV.x,1.-vFrontUV.y)*1254.;
 float eyeDist=length((facePt-vec2(facePt.x<627.?494.:766.,517.))/vec2(65.,24.));
 float lipDist=length((facePt-vec2(634.,798.))/vec2(116.,19.));
 float frontWeight = (1.-vWet)*smoothstep(.043,.09,vRest.z)*smoothstep(1.635,1.66,vRest.y)*(1.-smoothstep(1.842,1.87,vRest.y));
 // Feather out the front texture before the ears, then follow the jaw's silhouette.
 float halfWidth=286.-.43*max(facePt.y-684.,0.)-.62*max(facePt.y-885.,0.);
 frontWeight*=1.-smoothstep(halfWidth-65.,halfWidth,abs(facePt.x-627.));
 frontWeight*=1.-smoothstep(.146,.194,faceUV.x);
 frontWeight*=1.-smoothstep(.49,.54,faceUV.y);
 frontWeight*=smoothstep(1.,1.33,eyeDist)*smoothstep(.86,1.44,lipDist);
 vec3 front = texture2D(faceSource,vFrontUV).rgb;
 frontWeight*=1.-smoothstep(.002,.026,front.b-front.r);
 // Lower baked contrast. Keep pores and the silhouette of the individual hairs.
 vec3 base=textureLod(faceSource,vFrontUV,4.0).rgb;
 front*=clamp(vec3(.48,.255,.168)/(.18*base+vec3(.39,.20,.138)),vec3(.87),vec3(1.26));
 front*=vec3(1.02,1.07,1.10);
 diffuseColor.rgb=mix(diffuseColor.rgb,front,.92*frontWeight);
 cover*=1.-.88*frontWeight;
 beardMask*=1.-.6*frontWeight;
 brows*=1.-frontWeight;
`;
export async function adapt(actor){
 const mesh=actor.mesh,mat=mesh.material;
 const texture=await new T.TextureLoader().loadAsync(plate);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 coords(mesh.geometry);
 const compile=mat.onBeforeCompile;
 mat.customProgramCacheKey=()=>'gatis5-projection';
 mat.normalScale.setScalar(.52);
 mat.onBeforeCompile=s=>{
  compile(s);
  s.uniforms.faceSource={value:texture};
  s.vertexShader='attribute vec2 frontUV; varying vec2 vFrontUV;\n'+s.vertexShader.replace('vRest=position;','vRest=position;vFrontUV=frontUV;');
  s.fragmentShader='uniform sampler2D faceSource; varying vec2 vFrontUV;\n'+s.fragmentShader.replace('#include <color_fragment>',fragment+'\n#include <color_fragment>')
   .replace('vec3(.183,.153,.132)','vec3(.226,.188,.169)').replace('.29+.71*smoothstep(-.28,.21,V.y-cornea.y)','.34+.66*smoothstep(-.38,.26,V.y-cornea.y)')
   .replace('vec3(.049,.082,.073)','vec3(.076,.108,.096)').replace('smoothstep(.39-aa,.42+aa,r)','smoothstep(.42-aa,.47+aa,r)')
   .replace('eye+=visible*vec3(.026,.036,.048)','eye+=visible*vec3(.039,.047,.056)').replace('smoothstep(.98,.999,glint)','smoothstep(.983,.999,glint)');
 };
 return actor;
}
