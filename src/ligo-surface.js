import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';
import {circuit,walls,launch,lanes as vecpilsLanes} from './vecpils.js';
import {tracks,beside,edges,grid,route,ligoStart} from './ligo.js';
import {light,pick} from './device.js';

// The paint is a height map as much as a colour: dark is packed and pressed down, light is loose
// and heaped up. gravelColour() below turns it into stones. Red stays well above green, which is
// how the ground shader tells the track from any other gravel.
const STEP=.24; // half the space between a rut and the ridge beside it
// Everything follows the bends. Compute once, including at low detail, so that the grass mask
// sees the same bare ground.
function lane({p,w}){
 const loop=p===route||p===circuit.p,n=p.length,metres=[0];
 for(let i=1;i<n;i++)metres.push(metres[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 const total=metres[n-1],at=i=>p[loop?(i+(n-1)*2)%(n-1):Math.max(0,Math.min(n-1,i))];
 // How sharply the track bends, right is positive. Cars cut towards the inside.
 const bend=p.map((_,i)=>{
  const [a,b]=at(i-4),[x,z]=at(i),[u,v]=at(i+4),dx=x-a,dz=z-b,ex=u-x,ez=v-z;
  return Math.atan2(dx*ez-dz*ex,dx*ex+dz*ez);
 });
 const mean=(i,r)=>{let s=0;for(let k=-r;k<=r;k++)s+=bend[loop?(i+k+(n-1)*2)%(n-1):Math.max(0,Math.min(n-1,i+k))];return s/(2*r+1)};
 const cut=p.map((_,i)=>Math.max(-1,Math.min(1,mean(i,4)*1.7))*w*.2);
 const line=(offset,wander=0,j=0)=>p.map((_,i)=>{
  const m=metres[i],fade=Math.min(1,m/15,(total-m)/15);
  const shift=cut[i]+wander*(.62*Math.sin(m*.047+j*1.9)+.44*Math.sin(m*.095+j*2.4)+.12*Math.cos(m*.31+j*.6));
  return beside(p,i,Math.max(-w/2+.5,Math.min(w/2-.5,offset+shift*fade)));
 });
 // Single passes of a car: two wheels, each with a ridge thrown up on either side.
 const passes=[];
 for(let j=0;j<11;j++){
  const middle=(j-5)/5*w*.23;
  for(const s of [-.76,.76])passes.push({j,rut:line(middle+s,1,j),ridges:[line(middle+s-STEP,1,j),line(middle+s+STEP,1,j)]});
 }
 // Loose stones gather outside the driven line.
 const heaps=[-1,1].flatMap(s=>[.31,.385,.45].map((k,j)=>line(s*w*k,.55,j+s*3)));
 // Ripples across the lane, shaken up by braking before each bend.
 const ripples=[];
 for(let i=1;i<n-1;i++)if(Math.abs(mean(i,2))<.17&&Math.abs(mean(loop?i+7:Math.min(n-1,i+7),2))>.24){
  const [x,z]=p[i],[u,v]=p[i+1];
  for(let t=0;t<1;t+=.25){
   const c=[0,1].map(k=>[-1,1].map(s=>beside(p,i+k,cut[i]+s*(1.7+.5*Math.sin(i*3+t*9)))));
   ripples.push([0,1].map(s=>[0,1].map(q=>c[0][s][q]+(c[1][s][q]-c[0][s][q])*t)));
  }
 }
 // Shallow holes along the driven line.
 const holes=[];
 for(let m=9,i=1;m<total-9;m+=7+6*Math.abs(Math.sin(m*7.3))){
  while(metres[i]<m)i++;
  const [x,z]=beside(p,i,cut[i]+Math.sin(m*2.7)*w*.27);
  holes.push([x,z,.24+.3*Math.abs(Math.sin(m*5.1)),m]);
 }
 return {p,w,driven:line(0),passes,heaps,ripples,holes};
}
const main=tracks.map(lane);let cross;
/** A generator: the track is painted a part at a time, see painting() in ground.js. */
export function*paintLigo(c,path,stroke,high,winter,vecpils=false){
 const lanes=vecpils?(cross??=vecpilsLanes.map(lane)):main;
 c.save();c.lineJoin=c.lineCap='round';
 for(const [color,pad] of winter?[['#c4cbd0',2.2],['#d8dcdd',.45],['#bdc5cc',-.9]]:[['#9c6136',2.1],['#c98a5a',.6],['#bd7e50',-1.3]]){
  for(const {p,w} of lanes){path(p);stroke(color,w+pad)}
 }
 const dark=winter?'#737b82':'#7a3d1a',pale=winter?'#dfe2e4':'#eba26b';
 for(const {w,driven,heaps} of lanes){
  for(const k of [.62,.48,.32]){path(driven);stroke(dark+'20',w*k)}
  for(const [j,line] of heaps.entries()){
   c.setLineDash([9+j*3,3.5+j,4,2.2+j]);c.lineDashOffset=j*5.3;
   path(line);stroke(pale+'38',.95);
   if(high){path(line);stroke(pale+'50',.4)}
  }
  c.setLineDash([]);yield;
 }
 if(vecpils&&!winter)c.globalAlpha=.48;
 for(const {passes,ripples,holes} of lanes){
  for(const {j,rut,ridges} of passes){
   if(!high){if(j%3===1){path(rut);stroke(dark+'30',.6)}continue}
   // Each pass fades in and out, as later ones run over it.
   c.setLineDash([17+j*2.3,6+j%4*2.1,8+j%3*3,11-j*.4]);c.lineDashOffset=j*13.7;
   for(const line of ridges){path(line);stroke(pale+'48',.2)}
   path(rut);stroke(dark+'38',.34);path(rut);stroke(dark+'48',.17);
   if(j%4===3)yield;
  }
  c.setLineDash([]);c.lineDashOffset=0;yield;
  if(!high)continue;
  for(const line of ripples){path(line);stroke(dark+'30',.24)}
  for(const [x,z,r,m] of holes){
   c.beginPath();c.ellipse(x,z,r*1.45,r,m,0,Math.PI*2);stroke(pale+'48',.24);
   c.fillStyle=dark+'60';c.fill();
   c.beginPath();c.ellipse(x,z,r*.85,r*.55,m,0,Math.PI*2);c.fill();
  }
 }
 if(vecpils&&!winter)c.globalAlpha=1;
 for(const {line,bank} of vecpils?walls:edges){
  path(line);stroke(winter?'#747e8955':'#5a2c1255',bank?2:1.36);
  stroke(winter?'#5a626b6b':'#3a1c0b7a',bank?.55:.85);
 }
 function mark([x,z],angle,width,finish){
  c.save();c.translate(x,z);c.rotate(angle);
  if(finish){
   for(let i=0;i<24;i++)for(let j=0;j<2;j++){
    c.fillStyle=(i+j)%2?'#30251eee':'#fff5d9ee';c.fillRect((i-12)*.5,j*.5-.5,.51,.51);
   }
  }else{
   c.fillStyle='#ffefd8c9';c.fillRect(-width/2,-.12,width,.24);
   for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
    const u=i*4.4-1.42,v=j*6.4+1;
    c.fillRect(u,v,2.84,.16);
    c.fillRect(u,v,.16,1.4);c.fillRect(u+2.68,v,.16,1.4);
   }
  }
  c.restore();
 }
 if(vecpils){
  const [[x,z],[u,v]]=circuit.p;
  mark([x,z],Math.atan2(u-x,z-v),circuit.w,true);
  const [a,b]=launch.p[0],[d,e]=launch.p[1],dir=Math.atan2(d-a,b-e);
  c.save();c.translate(a,b);c.rotate(dir);c.fillStyle='#ffefd8c9';
  c.fillRect(-launch.w/2,-27,launch.w,.24);
  for(const off of [-1.75,1.75])for(let i=0;i<4;i++){
   const h=i*6-26;
   c.fillRect(off-1.3,h,2.6,.16);
   for(const side of [-1.3,1.14])c.fillRect(off+side,h,.16,1.4);
  }
  c.restore();
 }else{
  mark(grid[7],ligoStart.dir,16,false);
  mark(route[0],Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1]),12,true);
 }
 c.restore();
}

const SPAN=2.6; // metres of ground in one copy of the texture
/** Crushed stone seen from above: slope in red (east) and green (south), height in blue, shade in alpha. */
export function gravelStones(){
 const S=pick(256,512,1024),height=new Float32Array(S*S),data=new Uint8Array(S*S*4),px=S/SPAN;
 let seed=9157;
 const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 for(let i=0;i<S*S;i++)data[i*4+3]=118+random()*20;
 // Many chips of a centimetre and a few stones of up to four. The highest one shows.
 for(let k=0;k<15000;k++){
  const r=(.0055+.026*random()**5)*px,x=random()*S,y=random()*S,a=random()*Math.PI,co=Math.cos(a),si=Math.sin(a);
  const flat=.62+random()*.36,tall=(.35+.65*random())*Math.min(1,r/px/.02+.25),shade=40+random()*190,tip=(random()-.5)*.7,R=Math.ceil(r);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
   const u=(i*co+j*si)/r,v=(j*co-i*si)/(r*flat);if(u*u+v*v>1.000001)continue;
   const q=((y+j+S|0)%S)*S+(x+i+S|0)%S;if(tall*(1+tip*u)<=height[q])continue; // even its flat top lies under another stone
   const d=Math.max(Math.hypot(u,v),(Math.abs(u)+Math.abs(v))*.8);
   if(d>=1)continue;
   // A broken stone: steep sides and a flat, tilted top.
   const h=tall*Math.min(1,(1-d)*2.6)*(1+tip*u);
   if(h>height[q]){height[q]=h;data[q*4+3]=shade}
  }
 }
 const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){
  const q=j*S+i,k=S/1024*150;
  data[q*4]=byte(127.5+(height[j*S+(i+1)%S]-height[j*S+(i+S-1)%S])*k);
  data[q*4+1]=byte(127.5+(height[(j+1)%S*S+i]-height[(j+S-1)%S*S+i])*k);
  data[q*4+2]=byte(height[q]*255);
 }
 const map=new DataTexture(data,S,S);
 map.wrapS=map.wrapT=RepeatWrapping;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.anisotropy=pick(2,4,8);map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
/** Colour of the track, for the ground shader. Fills `tilt`, the slope of ruts and stones. */
/** `plain` leaves out the slope of the ruts and the second look at the noise. */
export const gravelColour=(tileSize,plain=false)=>`
        vec2 g1=world/${SPAN};
        vec4 pebble=texture2DGradEXT(stones,g1,gx/${SPAN},gy/${SPAN});
        vec2 lean=pebble.rg-.5;
        ${light?'':`// A second copy, turned and larger, takes over in patches and hides the repeat.
        mat2 spin=mat2(.223,.168,-.168,.223);
        vec4 other=texture2DGradEXT(stones,spin*world,spin*gx,spin*gy);
        float swap=smoothstep(.44,.56,texture2D(clumps,world*.057).g);
        lean=mix(lean,(other.rg-.5)*mat2(.8,.6,-.6,.8),swap);
        pebble=mix(pebble,other,swap);`}
        // 0 is packed hard by the wheels, 1 is loose and dry.
        float loose=clamp((paint.r-.56)*3.7+mottling*.9${plain?'':'+(texture2D(clumps,world*.19).r-.5)*.55'},0.,1.);
        float shown=smoothstep(.50-.40*loose,.74-.40*loose,pebble.b);
        vec3 fines=mix(vec3(.475,.425,.375),vec3(.675,.622,.56),loose)+grain*.16+chips*.10+patina*.12;
        vec3 stone1=mix(vec3(.40,.385,.375),vec3(.83,.79,.735),pebble.a);
        // Vecpils is west of town. The packed clay has a warm, fine surface,
        // with far fewer exposed stones and shallower wheel grooves.
        float packedClay=1.-step(-2400.,world.x);
        fines=mix(fines,fines*vec3(1.09,.86,.73),packedClay);
        vec3 clay=mix(fines,stone1,shown*mix(.82,.14,packedClay));
        clay*=.80+.20*smoothstep(0.,.35,pebble.b+(1.-loose)*.25); // dark gaps between loose stones
        ${plain?'':`const float NEAR=.17;
        vec2 rut=vec2(texture2D(map,vMapUv+vec2(NEAR/${tileSize}.,0.)).r,texture2D(map,vMapUv-vec2(0.,NEAR/${tileSize}.)).r)-paint.r;
        tilt=(clamp(rut/NEAR*.34,-.4,.4)+lean*(.35+.95*shown))*track*sand*mix(1.,.34,packedClay);`}
`;
/** Sunlight on that slope. */
export const gravelLight=`
    #if NUM_DIR_LIGHTS > 0
    if(dot(tilt,tilt)>1e-6){
      vec3 high_=directionalLights[0].direction*mat3(viewMatrix);
      reflectedLight.directDiffuse*=clamp(1.-dot(tilt,high_.xz)/max(.3,high_.y),.35,1.6);
    }
    #endif
`;
