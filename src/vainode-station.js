// Brīvības iela 2A. VZD 64920060959001, roof ridges and five stacks
// from LĢIA sheet 3141-14-53. +z faces the former platform in the photo.
// The yard side repeats the platform details where the photograph cannot see.
export function vainodeStation({local,box,shape,wall,cut,roof,label,weathered}){
 const pink=0xd7ac91,white=0xe6ded4,trim=0xefe1c9,stone=0x867b70,wood=0x623321;
 const frame=0x51392e,glass=0x344354,sheet=0x67696b,brick=0xa4553f;
 const sides=[-1,1];
 weathered(.62);
 // The middle of the two-storey wing is recessed by 1.16 m on each side.
 for(const [x,w,d,h,paint] of [[-12.57,5.54,8.94,7.77,pink],[-7.67,4.26,6.62,7.55,pink],
  [-2.77,5.54,8.94,7.77,white],[7.96,15.92,8.94,4.83,white]]){
  const z=x<0?-.58:-.69;
  if(x===-2.77){
   wall(x,z,w,d,4.18,white);
   wall(x,z,w,d,h-4.18,pink,4.18);
  }else wall(x,z,w,d,h,paint);
  box(x,-.48,z,w+.08,1.58,d+.08,stone);
  for(const height of x<0?[.94,3.98,4.26]:[.94,3.19]){
   box(x,height,z,w+.12,.102,d+.14,trim);
   box(x,height-.07,z,w+.18,.043,d+.22,0x927867);
  }
 }
 // The low wing and the roof inside the valley run along the rails.
 roof(7.92,4.67,-.62,17.1,10.17,2.24,sheet);
 roof(-7.67,7.42,-.58,9.3,8.39,1.45,sheet);
 local(15.91,-.69,Math.PI/2,()=>shape([[-4.47,0],[4.47,0],[0,2.02]],white,0,4.8,0,.03));
 for(const x of [-12.57,-2.77]){
  for(const s of sides){
   box(x+s*1.9,8.23,-.58,4.11,.14,10.78,sheet,-s*.386);
   box(x+s*3.79,7.45,-.58,.15,.13,10.82,frame);
  }
  box(x,9.04,-.58,.16,.13,10.83,0x454444);
 }
 for(const [x,z,w,h] of [[-15.09,.24,.55,9.56],[-10.19,-2.8,.65,9.65],[-2.28,-.48,.91,9.94],
  [3.52,-.32,.77,8.2],[9.36,-.3,.96,8.08]]){
  box(x,h-1.11,z,w,2.22,.63,brick);
  box(x,h-.19,z,w+.13,.21,.76,brick);
  box(x,h-.034,z,w+.17,.075,.78,stone);
 }
 weathered(.31);
 // Timber sashes in deep reveals. The arched stone lintels are above
 // rectangular openings, with dressed quoins at the outer corners.
 function sash(x,z,y=1,w=1.03){
  const high=y>4,h=high?1.49:1.75,mid=y+h/2;
  const back=cut(x,y,z,w,h,{deep:.17})?.back??z+.022;
  box(x,mid,back,w,h,.032,glass);
  for(const side of sides){
   box(x+side*(w/2+.065),mid,z+.025,.13,h+.18,.08,trim);
   box(x+side*(w/2-.034),mid,back+.034,.066,h,.066,frame);
  }
  box(x,y+h+.06,z+.05,w+.36,.13,.13,trim);
  box(x,y-.04,z+.05,w+.33,.09,.19,stone);
  box(x,mid-.14,back+.04,.063,h-.28,.06,frame);
  for(const level of high?[.7]:[.36,.68])box(x,y+h*level,back+.04,w,.048,.063,frame);
  if(w>.85)for(let k=-4;k<=4;k++){
   const u=k*.167;
   box(x+u,y+h+.414-.22*u*u,z+.041,.161,.267,.099,trim,-.33*u);
  }
 }
 function door(x,z,color){
  box(x,1.58,z+.06,1.19,2.57,.14,trim);
  box(x,1.58,z+.14,.97,2.45,.07,color);
  box(x,2.6,z+.18,.85,.29,.035,glass);
  for(let i=0;i<4;i++)for(const s of sides)box(x+.216*s,.65+i*.49,z+.19,.34,.39,.066,color);
  box(x+.33,1.27,z+.25,.047,.29,.06,0xc0ad80);
  for(let i=0;i<3;i++)box(x,-.16+i*.18,z+1.24-i*.39,3.5-i*.36,.39,1.24-i*.21,stone);
 }
 for(const side of sides)local(0,0,side>0?0:Math.PI,()=>{
  const front=4.47-side*.58,low=4.47-side*.69;
  for(const center of [-12.57,-2.77]){
   const x=center*side;
   shape([[-2.77,0],[2.77,0],[0,1.13]],pink,x,7.77,front-.05,.05);
   for(const s of sides){
    const u=x+s*1.04;
    sash(u,front,4.42);
    if(center===-2.77&&s===-side)door(u,front,0x544d35);else sash(u,front);
    for(let i=0;i<19;i++)box(x+s*2.445,.5+.331*i,front+.042,.61,.312,.127,trim);
    box(x+s*2.54,7.24,front+.19,.16,.95,.43,wood);
    box(x+s*1.88,8.145,front+.91,4.08,.14,.14,wood,-s*.386);
   }
   for(const y of [6.82,7.76])box(x,y,front+.12,5.63,.153,.24,wood);
   box(x,7.84,front+.11,.16,2.03,.22,wood);
  }
  const mid=-7.67*side;
  sash(mid,front-1.16,4.42);
  for(const k of [-1,0,1])sash(mid+k*1.5,front-1.16,1,k?.68:1.03);
  for(const x of [2.29,4.85,7.29,11.72,14.01])sash(x*side,low);
  door(9.49*side,low,wood);
  for(let i=0;i<13;i++)box(15.65*side,.49+i*.325,low+.046,.5,.31,.16,trim);
  box(-4.05*side,3.52,front+.08,1.61,.39,.13,stone);
  label('VAIŅODE',-4.05*side,3.52,front+.16,1.54,.335,'#f3ead6','#352e29');
 });
 for(const s of sides)local(s<0?-15.34:15.92,s<0?-.58:-.69,s*Math.PI/2,()=>{
  for(const x of [-2.44,0,2.44]){
   sash(x,0);
   if(s<0)sash(x,0,4.42);
  }
 });
}
