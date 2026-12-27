/** Math.hypot() of two numbers, to the last bit what Chrome gives. The built-in one takes any number of arguments, so each call leaves
 *  garbage behind, and the physics asks hundreds of times in a frame. */
export function length2(a,b){
 a=Math.abs(a);b=Math.abs(b);const most=a>b?a:b;if(!(most>0&&most<Infinity))return most===0?0:Math.hypot(a,b);
 const u=a/most,v=b/most;return Math.sqrt(u*u+v*v)*most;
}
