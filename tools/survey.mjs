import fs from 'node:fs';
// Run only after the LiDAR producer confirms a consistent snapshot.
// Incomplete datasets are valid. Keep the unobserved parts of town intact.
const input=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8').replace(/^\uFEFF/,''));
const town=input('town'),initial=input('survey');
const measurements=process.argv.includes('--buildings')?input('building_heights'):initial.buildings;
const out={buildings:{},tiles:initial.tiles,trees:initial.trees};
for(const b of town.buildings){
  const m=measurements[b.i];
  if(!m||!Number.isFinite(m.height)||m.height<2.1||m.height>52)continue;
  const eaves=Number.isFinite(m.eaves)&&m.eaves>1.8&&m.eaves<=m.height?m.eaves:null;
  const roof=['pitched','flat'].includes(m.roof)?m.roof:null;
  out.buildings[b.i]={height:m.height,eaves,roof};
}
if(process.argv.includes('--trees')){
  const {tiles,trees}=input('lidar_trees');
  const grid=new Map(),index=(x,z)=>Math.floor(x/20)*10000+Math.floor(z/20);
  function put(x,z,s){
    const id=index(x,z);
    if(!grid.has(id))grid.set(id,[]);
    grid.get(id).push(s);
  }
  function line(a,b,r){
    const [x,z]=a,u=b[0]-x,v=b[1]-z,f=1/(u*u+v*v||1);
    const s=(m,n)=>{
      const t=Math.max(0,Math.min(1,((m-x)*u+(n-z)*v)*f));
      return (x+t*u-m)**2+(z+t*v-n)**2<r*r;
    };
    for(let i=Math.min(x,b[0])-r;i<=Math.max(x,b[0])+r+20;i+=20)
    for(let j=Math.min(z,b[1])-r;j<=Math.max(z,b[1])+r+20;j+=20)put(i,j,s);
  }
  for(const {p,w} of town.roads)for(let i=1;i<p.length;i++)line(p[i-1],p[i],w/2+(w>4?1.8:.94));
  for(const b of town.buildings){
    const p=b.p;
    for(let i=0;i<p.length;i++)line(p[i],p[(i+1)%p.length],1.3);
    const inside=(x,z)=>{
      let hit=false;
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const [u,v]=p[i],[a,c]=p[j];
        if((v>z)!=(c>z)&&x<(a-u)*(z-v)/(c-v)+u)hit=!hit;
      }
      return hit;
    };
    const r=Math.hypot(b.l,b.w);
    for(let i=b.x-r;i<b.x+r+20;i+=20)for(let j=b.z-r;j<b.z+r+20;j+=20)put(i,j,inside);
  }
  const [minX,minZ,maxX,maxZ]=town.bounds;
  out.tiles=tiles.filter(t=>t.length===4&&t.every(Number.isFinite)&&t[0]<t[2]&&t[1]<t[3]);
  out.trees=[];
  for(const [x,z,h] of trees.sort((a,b)=>b[2]-a[2])){
    if(x<minX||x>maxX||z<minZ||z>maxZ||h<3||h>39||!Number.isFinite(x+z+h))continue;
    if(!out.tiles.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d))continue;
    if(grid.get(index(x,z))?.some(block=>block(x,z)))continue;
    out.trees.push([x,z,h].map(v=>Math.round(v*10)/10));
    line([x,z],[x,z],Math.min(6.7,Math.max(3.35,h*.28)));
  }
  if(!out.tiles.length||!out.trees.length)throw Error('Missing vegetation data');
}
if(!Object.keys(out.buildings).length&&!out.trees.length)throw Error('No matching measurements');
if(out.tiles.length<initial.tiles.length||Object.keys(out.buildings).length<Object.keys(initial.buildings).length){
  throw Error('A more complete survey is already installed. Wait for the producer to finish.');
}
console.log(Object.keys(out.buildings).length,'mapped heights /',out.tiles.length,'tiles /',out.trees.length,'mapped trees');
fs.writeFileSync('data/survey.json',JSON.stringify(out));
