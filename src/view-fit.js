// How the picture fits the screen it is shown on: a wide one, a curved one, and where the driver sits.
// Only numbers and one small piece of shader text, so that tools/view_test.mjs can check them. world.js uses them.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,otherwise)=>Number.isFinite(v)?v:otherwise;
const NORMAL=16/9;
/** Radii of curved screens in millimetres, as the makers write them: 1000R. 0 is a flat screen. */
export const CURVES=[0,1800,1500,1000];
/** What the sliders allow. The eye stays between the seat and the wheel, under the roof. Per cent and centimetres. */
export const FIELD=[45,130],UP=[-5,5],BACK=[-6,8];

/** The settings as the player has saved them. Anything odd counts as not set. `read` gives text or null. */
export function savedFit(read){
 const number=(key,[least,most],otherwise)=>{const v=Number.parseFloat(read(key));return Number.isFinite(v)?clamp(v,least,most):otherwise};
 const curve=Number(read('liekums'));
 return {field:number('redzeslauks',FIELD,100),up:number('sedeklis',UP,0),back:number('attalums',BACK,0),curve:CURVES.includes(curve)?curve:0};
}

/**
 * How much smaller the view gets on a screen wider than 16:9. With the same view up and down a 32:9 screen would
 * show 133 degrees across and pull everything at its sides three times too wide. `strength` 0 keeps the height
 * of the view, 1 its width.
 */
export const wideShare=(aspect,strength)=>Math.min(1,NORMAL/aspect)**strength;
export const CABIN=.65,ROAD=.35;
/**
 * How far the driver looks down, in radians. On an ordinary screen it is `tilt` of the car. A lower view keeps both
 * the dials and enough of the road at a tenth: some cars look down so much that the road would leave it at the top.
 */
export const lookDown=(tilt,slope)=>tilt+(.1-tilt)*clamp(1.5*(1-slope/Math.tan(.576)),0,1);

const TALL=340;      // millimetres: a 34 inch screen of 21:9 and a 49 inch one of 32:9 are both this tall
const MORE=1.4,LOSS=1.5;
/**
 * The picture for a curved screen. Seen from where the camera is, it is painted onto the curved surface, so
 * the sides, which turn towards the eye, are not pulled wide. The camera has to see a little more for it,
 * half of that is shown and the other half makes the middle larger.
 * `slope` is half the height of the flat view at a distance of 1. Gives the same for what the camera must draw
 * (`across`, `up`) and `bend` for the shader, which is all zero on a flat screen.
 */
export function onScreen(aspect,slope,radius=0,out={across:0,up:0,middle:0,bend:[0,0,0,0]}){
 const flat=slope*aspect,half=TALL/2*aspect,{bend}=out;
 out.across=flat;out.up=out.middle=slope;bend.fill(0);
 if(!radius)return out;
 for(let r=Math.max(radius,half);;r*=1.05){
  const a=half/r,x=r*Math.sin(a),sag=r*(1-Math.cos(a)),room=TALL/2/slope-sag;
  const across=flat*Math.sqrt(room>0?clamp(x/room/flat,1,MORE):MORE),edge=x/across,depth=edge+sag;
  // The middle is drawn coarser by this much. On very wide screens a gentler curve has to do.
  if(depth/edge>LOSS)continue;
  out.across=across;out.up=TALL/2/edge;out.middle=TALL/2/depth;
  bend[0]=a;bend[1]=depth/r;bend[2]=edge/r;bend[3]=1/Math.sin(a);
  return out;
 }
}
/** For post.js: where in the drawn picture to look for a place on the screen, both 0..1. The same as `lensAt` below. */
export const LENS=`
 uniform vec4 lensBend;
 vec2 lensAt(vec2 uv){
  if(lensBend.x<=0.)return uv;
  vec2 p=uv*2.-1.;float a=p.x*lensBend.x;
  return vec2(sin(a)*lensBend.w,p.y)*(lensBend.z/(lensBend.y-1.+cos(a)))*.5+.5;
 }`;
export function lensAt([a,middle,edge,sine],u,v){
 if(!(a>0))return [u,v];
 const p=(2*u-1)*a,k=edge/(middle-1+Math.cos(p))*.5;
 return [Math.sin(p)*sine*k+.5,(2*v-1)*k+.5];
}
/** What the slider shows: how many degrees the driver sees from side to side. */
export function degreesAcross(aspect,field=100,curve=0){
 const slope=Math.tan((aspect<1?79:66)*Math.PI/360)*wideShare(aspect,CABIN)*field/100;
 return Math.round(2*Math.atan(onScreen(aspect,slope,curve).across)*180/Math.PI);
}
/** How much sharper to draw the picture that the lens then spreads out, on graphics cards that can. */
export const sharper=(aspect,curve)=>curve?Math.min(1.3,1+TALL*aspect/2/curve*.6):1;

/**
 * The head of the driver. It looks a little into the corner, leans against the turn and nods under the brakes.
 * The view itself is fixed to the car, only these small things come on top, so the car never lags behind the wheel.
 * Metres and radians, positive to the right, up and back.
 */
export function headMovement(){
 const head={turn:0,x:0,z:0,y:0,roll:0,pitch:0};
 const rest=()=>{for(const k of Object.keys(head))head[k]=0};
 return {head,rest,
  /** `acc` is the smoothed acceleration, `bump` how far the springs have moved the car. */
  step(dt,car,acc=0,bump=0){
   const v=Math.abs(car.speed),round=finite(car.turn,0)*(car.speed<0?-1:1);
   // Where the car will be heading in a third of a second. In a slide the eyes stay on the way it goes.
   const ahead=v<.3?0:round*.3+finite(car.slip,0)*.35*clamp(v/6,0,1)+car.steer*.12*clamp(1-v/9,0,1);
   const goal=car.speed<-.3?0:.13*Math.tanh(ahead/.13);
   head.turn+=(goal-head.turn)*(1-Math.exp(-dt/.2));
   const give=1-Math.exp(-dt/.11);
   head.x+=(clamp(-v*round*.0034,-.032,.032)-head.x)*give;
   head.z+=(clamp(acc*.0036,-.038,.018)-head.z)*give;
   // The neck evens out part of what the springs do. At once, not after a while.
   head.y=clamp(-bump*.6,-.02,.02);
   head.roll=finite(car.body?.roll,0)*.4;head.pitch=finite(car.body?.pitch,0)*.3;
   return head;
  }
 };
}
