// Saved pin on the Priekule–Purmsāti–Kalēti road. u follows the shoulder,
// v points down the bank, along the car's nose. Distances are in metres.
export const getz={x:-536.04,z:233.32,dir:-.88835};
const {x,z,dir}=getz,c=Math.cos(dir),s=Math.sin(dir);
export const atGetz=(u,v)=>[x+c*u+s*v,z+s*u-c*v];
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function ditchDepth(X,Z){
 const a=X-x,b=Z-z;
 if(Math.abs(a)>10||Math.abs(b)>11)return 0;
 const u=c*a+s*b,v=s*a-c*b;
 // Fade out along the verge. Start beyond the gravel, without lowering the road.
 return .91*ease((10-Math.abs(u))/4)*ease((v+1.23)/2.82)*ease((4.1-v)/2.22);
}
