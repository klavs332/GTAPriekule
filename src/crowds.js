// How much room the lists of the trees need, see trees.js.
/**
 * The most trees of one type that can stand within `reach` of any place. The lists of a type hold that many, not all there are: otherwise
 * every new village would cost a phone memory in all the others as well.
 */
export function crowds(trees,kindOf,types,side=25){
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
 for(const [x,z] of trees){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
 const w=trees.length?Math.floor((c-a)/side)+1:0,h=trees.length?Math.floor((d-b)/side)+1:0,sums=[];
 // Of each type how many there are up to a square, so that any block of squares takes four looks.
 const upTo=type=>{
  const s=new Int32Array((w+1)*(h+1));
  for(let i=0;i<trees.length;i++)if(kindOf[i]===type)s[(Math.floor((trees[i][1]-b)/side)+1)*(w+1)+Math.floor((trees[i][0]-a)/side)+1]++;
  for(let j=1;j<=h;j++)for(let i=1;i<=w;i++){const k=j*(w+1)+i;s[k]+=s[k-1]+s[k-w-1]-s[k-w-2]}
  return s;
 };
 return (type,reach)=>{
  const s=sums[type]??=upTo(type),k=Math.ceil(reach/side);let most=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const l=Math.max(0,i-k),t=Math.max(0,j-k)*(w+1),r=Math.min(w,i+k+1),u=Math.min(h,j+k+1)*(w+1);
   const n=s[u+r]-s[u+l]-s[t+r]+s[t+l];if(n>most)most=n;
  }
  return Math.max(1,most);
 };
}
