// Which trees stand beside a place. There are more than a hundred thousand, and only a few thousand places are asked about
// while the yards are laid out: two arrays of numbers for all of them instead of a list for every square.
const SIZE=16,square=v=>Math.floor(v/SIZE);
/** Returns some(x,z,reach,test): does `test` hold for one of the trees up to `reach` metres away? It also gets some that are a little further. */
export function treeSquares(trees){
 let left=1e9,top=1e9,right=-1e9,low=-1e9;
 for(let i=0;i<trees.length;i++){const u=square(trees[i][0]),v=square(trees[i][1]);if(u<left)left=u;if(u>right)right=u;if(v<top)top=v;if(v>low)low=v}
 if(!trees.length)return ()=>false;
 const wide=right-left+1,start=new Int32Array(wide*(low-top+1)+1),order=new Int32Array(trees.length);
 const cell=t=>(square(t[1])-top)*wide+square(t[0])-left;
 for(let i=0;i<trees.length;i++)start[cell(trees[i])]++;
 for(let i=0,sum=0;i<start.length;i++){sum+=start[i];start[i]=sum}
 for(let i=trees.length-1;i>=0;i--)order[--start[cell(trees[i])]]=i;
 return (x,z,reach,test)=>{
  const I=Math.min(right,square(x+reach)),J=Math.min(low,square(z+reach));
  for(let j=Math.max(top,square(z-reach));j<=J;j++)for(let i=Math.max(left,square(x-reach));i<=I;i++){
   const c=(j-top)*wide+i-left;
   for(let k=start[c],end=start[c+1];k<end;k++)if(test(trees[order[k]]))return true;
  }
  return false;
 };
}
