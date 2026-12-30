/** What lies ahead on `route`, points from the car to the goal: metres left, and the next turn {at, side}, side 1 to the right. */
export function ahead(route){
 const at=[0];for(let i=1;i<route.length;i++)at.push(at[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
 const left=at[at.length-1],point=s=>{
  s=Math.min(left,Math.max(0,s));let i=1;while(i<at.length-1&&at[i]<s)i++;
  const f=(s-at[i-1])/(at[i]-at[i-1]||1),[a,b]=route[i-1],[c,d]=route[i];return [a+(c-a)*f,b+(d-b)*f];
 };
 // The way before a place against the way behind it, so that a bend of many short pieces counts as one.
 const bend=s=>{const a=point(s-14),b=point(s),c=point(s+14),u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];return Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])};
 for(let s=6;s<Math.min(left-8,1500);s+=4)if(Math.abs(bend(s))>.6){
  let best=s;for(let k=s;k<s+16&&k<left-6;k+=2)if(Math.abs(bend(k))>Math.abs(bend(best)))best=k;
  return {left,turn:{at:best,side:Math.sign(bend(best))}};
 }
 return {left,turn:null};
}
