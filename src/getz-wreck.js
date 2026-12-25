import * as T from 'three';

const smooth=T.MathUtils.smoothstep;
// Each blow folds another part of the shell. Use the same coordinates on the moving
// car (nose towards -Z) and both levels of detail of the wreck (nose towards +Z).
export function crushGetz(geometry,stage,forward=1){
 const {position:p,normal}=geometry.attributes,original=normal.array.slice();
 const moved=new Uint8Array(p.count);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*forward,y=p.getY(i),z=p.getZ(i)*forward,side=Math.sign(x);
  const hub=Math.min(Math.hypot(y-.307,z-1.185),Math.hypot(y-.307,z+1.27));
  if(hub<.32||y<.14)continue;
  // The door caves in between the wheel arches. The mirror folds back against the window.
  const flank=smooth(Math.abs(x),.43,.77)*smooth(hub,.32,.6);
  const door=(side>0?1:.66)*flank*(1-smooth(Math.abs(z-.06),.12,1.05))*smooth(y,.14,.49)*(1-smooth(y,.7,1.17));
  const mirror=smooth(Math.abs(x),.79,.93)*smooth(y,.82,.92);
  const fold=.5+.5*Math.cos(y*20+z*4);
  let dx=-side*((.085+.075*fold)*door+.105*mirror),dy=-.048*mirror,dz=-.14*mirror;
  if(stage>=2){
   // The front corner takes the next blow. The bonnet buckles up behind the headlight.
   const corner=smooth(z,1.22,1.87)*smooth(hub,.32,.55)*(.36+.64*smooth(x,-.45,.54));
   const ridge=Math.sin(16*z+3*x);
   dz-=corner*(.21+.047*ridge);
   dy+=corner*(.09*ridge+.05)*smooth(y,.28,.66);
   dx-=corner*.06;
   dx-=side*door*.055;
  }
  if(stage>=3){
   // The middle rib still supports the car, the rails and front pillars give way.
   const roof=smooth(y,.84,1.43),rail=smooth(Math.abs(x),.12,.62);
   const buckle=1-smooth(Math.abs(z-.27+x*.23),.05,.86);
   dy-=roof*(.005+.12*rail+.17*buckle*(.16+.84*rail));
   dx-=roof*(.08*rail*side+.06*buckle);
   dz-=roof*.09*buckle;
  }
  if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<.0001)continue;
  p.setXYZ(i,(x+dx)*forward,y+dy,(z+dz)*forward);moved[i]=1;
 }
 geometry.computeVertexNormals();
 // Keep the factory normals on the untouched panels, wheels and floor pan.
 for(let i=0;i<p.count;i++)if(!moved[i])normal.setXYZ(i,original[3*i],original[3*i+1],original[3*i+2]);
 geometry.computeBoundingSphere();
 return geometry;
}

// Replace only the shell and its shadow caster, never the rotating wheels or the
// dashboard. Keep any dents the player picked up before going off the road.
export function wreckShell(body){
 const panels=[];
 body.traverse(mesh=>{
  if(mesh.userData.hull)panels.push({mesh,whole:mesh.geometry});
 });
 return stage=>{
  for(const panel of panels){
   const {mesh,whole,bent}=panel;
   if(mesh.geometry===bent)mesh.geometry=whole;
   bent?.dispose();
   if(stage)mesh.geometry=panel.bent=crushGetz(whole.clone(),stage,-1);
   const wear=mesh.material.userData.wear;
   if(wear)wear.value=stage;
  }
 };
}

// Two masks in one texture. The cracks follow the glass UVs as the pillars fold.
// The scraped paint uses metres along the body so it runs across door seams.
let marks;
export function wreckMarks(){
 if(marks||typeof document==='undefined')return marks;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=768;canvas.height=384;
 let seed=2008;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
 c.fillStyle='black';c.fillRect(0,0,768,384);c.globalCompositeOperation='lighter';
 c.strokeStyle='#e00000';
 for(const [x,y,size] of [[169,87,1],[572,297,.58]]){
  const rays=14,rings=[];
  for(let i=0;i<rays;i++){
   const a=(i+rand()*.84)*Math.PI*2/rays;
   c.beginPath();c.moveTo(x,y);
   for(let j=0,r=3;j<12;j++,r=r*1.52+4){
    const t=a+(rand()-.5)*.135,d=r*size*(.83+rand()*.34);
    const p=[x+Math.cos(t)*d,y+Math.sin(t)*d];
    c.lineTo(...p);(rings[j]??=[])[i]=p;
    if(j>=4&&rand()<.42){
     const u=t+(rand()<.5?1:-1)*(.3+rand()*.45);
     c.lineTo(p[0]+Math.cos(u)*d*.55,p[1]+Math.sin(u)*d*.55);c.moveTo(...p);
    }
    if(j>5&&rand()<.22)break;
   }
   c.lineWidth=.65+rand()*1.35;c.stroke();
  }
  for(const ring of rings.slice(0,8))for(let i=0;i<rays;i++){
   if(!ring[i]||!ring[(i+1)%rays]||rand()<.29)continue;
   c.beginPath();c.moveTo(...ring[i]);c.lineTo(...ring[(i+1)%rays]);c.lineWidth=.6+rand();c.stroke();
  }
 }
 c.strokeStyle='#009a00';
 for(let i=0;i<120;i++){
  const x=rand()*615,y=80+(i%3)*87+rand()*34-x*.065;
  c.beginPath();c.moveTo(x,y);c.lineTo(x+30+155*rand(),y-12*rand());
  c.lineWidth=.6+5*rand()**3;c.stroke();
 }
 marks=new T.CanvasTexture(canvas);marks.anisotropy=4;
 return marks;
}

export const wreckFinish=`
 if(wear>.5){
   if(abs(role-2.)<.4){
     vec2 uv=vSurface.yz;
     if(role>2.05&&role<2.25)uv.x=1.-uv.x;
     if(role>2.15)uv=vec2(uv.x,1.-uv.y)*vec2(.94,.88)+vec2(.03,.07);
     float crack=texture2D(scars,uv).r;
     outgoingLight=mix(outgoingLight,vec3(.69,.85,.89)*day,min(1.,crack*1.42));
   }else if(abs(role-1.)<.4){
     vec2 uv=vec2(.5+panel.z*.25,panel.y-.08);
     float scrape=texture2D(scars,uv).g*smoothstep(.35,.68,abs(panel.x));
     outgoingLight=mix(outgoingLight,vec3(.09,.07,.055)*day+env*.18,min(1.,scrape*wear));
   }
   if(wear>1.5&&panel.z>1.44&&panel.x>.28&&role>3.5)outgoingLight*=.12;
 }
`;
