// What Safari has only since iOS 15.4 and 16. The rest of the game counts on it, so this comes with the page itself, before everything else.
export function catchUp({Object:O=Object,Array:A=Array,contexts=[globalThis.CanvasRenderingContext2D,globalThis.Path2D]}={}){
 const add=(to,name,value)=>{if(to&&!to[name])Object.defineProperty(to,name,{value,writable:true,configurable:true})};
 add(O,'hasOwn',(o,key)=>Object.prototype.hasOwnProperty.call(o,key));
 add(A.prototype,'at',function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]});
 add(A.prototype,'toReversed',function(){return Array.from(this).reverse()});
 // One radius, or a list of them from the upper left corner clockwise.
 for(const c of contexts)add(c?.prototype,'roundRect',function(x,y,w,h,r=0){
  if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
  const list=[].concat(r),[a=0,b=a,d=a,e=b]=list,s=Math.min(1,w/Math.max(1e-9,a+b,d+e),h/Math.max(1e-9,b+d,a+e));
  this.moveTo(x+a*s,y);this.arcTo(x+w,y,x+w,y+h,b*s);this.arcTo(x+w,y+h,x,y+h,d*s);this.arcTo(x,y+h,x,y,e*s);this.arcTo(x,y,x+w,y,a*s);this.closePath();
 });
}
catchUp();
