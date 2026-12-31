// Dārza iela 24. Traced on LĢIA Orto_8cikls, EPSG:3059, east and south
// in metres from (351300,257600). The line goes counterclockwise from the finish.
// Keep the survey knots as actual samples: the gates and both forks use them.
const knots=[[2044,-1352.8],[2066,-1350.4],[2086,-1349.2],[2104,-1347.2],[2124,-1341.6],
 [2146,-1330],[2162,-1316.4],[2170.8,-1300],[2172.4,-1283.2],[2168.4,-1264],
 [2164.4,-1246.8],[2166.4,-1235.2],[2174.4,-1224],[2184.8,-1219.6],[2196.8,-1224],
 [2206.8,-1236],[2211.6,-1252.8],[2210.4,-1271.6],[2202.8,-1289.2],[2191.2,-1309.2],
 [2176.4,-1327.6],[2168,-1342.4],[2162.8,-1362.4],[2156,-1375.2],[2145.6,-1382],
 [2133.6,-1383.6],[2118,-1384],[2106.8,-1390],[2094.8,-1404],[2078.8,-1417.2],
 [2059.6,-1431.2],[2041.2,-1444],[2029.2,-1448.8],[2014,-1447.6],[1997.6,-1442.8],
 [1978,-1434.4],[1956.4,-1420],[1933.6,-1407.2],[1918.4,-1398.4],[1912,-1388.8],
 [1911.6,-1380.4],[1916.8,-1369.2],[1926.4,-1360.8],[1936.8,-1358.4],[1946.4,-1362.4],
 [1959.6,-1373.6],[1970.4,-1378],[1979.2,-1377.2],[1990.8,-1371.6],[2007.2,-1362],
 [2024.8,-1356],[2044,-1352.8]];
const outside=[[2174.4,-1224],[2185.6,-1207.6],[2198.4,-1188],[2208.4,-1181.6],[2221.6,-1181.6],
 [2229.6,-1188],[2232,-1198.4],[2229.6,-1220.8],[2222,-1248.8],[2210.4,-1271.6]];
const launch=[[2005.07,-1291.35],[2018.4,-1303.2],[2041.2,-1324],[2060.8,-1340.8],[2072,-1346.4],
 [2086,-1349.2]];
const distance=([x,z],[u,v])=>Math.hypot(u-x,v-z);
export function spline(nodes,closed=false){
 const samples=[],last=nodes.length-1;
 for(let i=0;i<last;i++){
  const a=nodes[i-1]||nodes[closed?last-1:0],b=nodes[i],c=nodes[i+1],d=nodes[i+2]||nodes[closed?1:last];
  const n=Math.ceil(distance(b,c)/3);
  samples.push(b);
  for(let k=1;k<n;k++){
   const t=k/n;
   samples.push(b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j])))));
  }
 }
 return [...samples,nodes[last]];
}
export const route=spline(knots,true),grid=spline(launch),joker=spline(outside);
export const points=[0,3,7,10,14,19,24,28,32,37,42,46,51].map(i=>knots[i]);
const heading=([x,z],[u,v])=>Math.atan2(u-x,z-v);
export const ligoStart={x:grid[0][0],z:grid[0][1],dir:heading(grid[0],grid[1])};
function trial(useJoker){
 const middle=useJoker?joker:route.slice(route.indexOf(knots[12]),route.indexOf(knots[17])+1);
 const path=[...grid.slice(0,-1),...route.slice(route.indexOf(knots[2]),route.indexOf(knots[12])),
   ...middle,...route.slice(route.indexOf(knots[17])+1)];
 const marks=[path[0],...points.slice(1)];
 if(useJoker)marks[4]=outside[4];
 const gates=marks.map((at,k)=>{
   const i=path.indexOf(at);
   return {at,dir:heading(path[i-1]||at,path[i+1]||at),kind:k===marks.length-1?'finish':'gate',open:true}; // a real arch stands over the line
 });
 return {path,marks,gates,name:useJoker?'Džokers':'Pamataplis',key:useJoker?'joker':'main',length:path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0)};
}
export const trials=[trial(false),trial(true)];
/** The race of 2 to 8 players (src/together.js). Its record is the time of all the laps together. */
export const gonka={key:'gonka',name:'Gonka · 5 apļi',laps:5};
export const tracks=[{p:route,w:12},{p:grid,w:16},{p:joker,w:10.8}];
// The access to the paddock and the continuation to Dārza iela.
const parkingLots=[
 [[2109,-1298],[2129,-1277],[2122,-1270],[2102,-1291]],
 [[2114,-1251],[2136,-1265],[2141,-1257],[2119,-1243]],
 [[2065,-1304],[2074,-1305],[2076,-1277],[2067,-1276]],
 [[2061,-1323],[2074,-1321],[2074,-1312],[2061,-1314]]
];
const drives=[
 [[1971.7,-1251],[1982,-1270],[1996,-1283],grid[0]],
 [[2018,-1193],[2050,-1201],[2090,-1208],[2123,-1228],[2142,-1237],knots[10]],
 [[2053,-1203],[2061,-1227],[2086,-1252],[2099,-1261],[2094,-1280],[2081,-1307],[2095,-1318],[2115,-1304],[2141,-1275],[2152,-1250],[2142,-1237]],
 [[1996,-1283],[2015,-1269],[2039,-1245],[2055,-1231],[2079,-1257],[2094,-1280]]
];
export const pools=[
 [[1999,-1422],[2008,-1428],[2016,-1426],[2028,-1410],[2034,-1396],[2032,-1387],[2025,-1391],[2012,-1403]],
 [[2150,-1449],[2171,-1458],[2182,-1472],[2195,-1469],[2189,-1442],[2194,-1416],[2184,-1410],[2173,-1415],[2155,-1433]],
 [[2209,-1401],[2217,-1426],[2250,-1415],[2236,-1395],[2223,-1393]],
 [[2188,-1487],[2217,-1534],[2230,-1554],[2244,-1545],[2230,-1507],[2211,-1473]]
];
export function addLigo(town){
 // The old OSM loop is a different circuit further up Dārza iela.
 const north=town.roads.find(r=>r.i===251816352);
 north.k='track';
 for(const [i,{p,w}] of [...tracks,...drives.map(p=>({p,w:4.7}))].entries()){
  town.roads.push({i:-3100-i,p,w,name:'',ref:'',circle:false,dirt:true,bridge:false,one:false,k:i<tracks.length?'raceway':'track'});
 }
 for(const p of parkingLots)town.zones.push(['parking',p]);
 for(const p of pools)town.zones.push(['water',spline([...p,p[0]],true)]);
}

// Offset the running line by metres, keeping an identical normal at the seam.
export function beside(p,i,side){
 const [x,z]=p[i],closed=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1];
 const [a,b]=p[i-1]||p[closed?p.length-2:0],[u,v]=p[i+1]||p[closed?1:i];
 const r=side/Math.hypot(u-a,v-b);
 return [x-(v-b)*r,z+(u-a)*r];
}
export function closeTo(at,path,r){
 // Hundreds of thousands of times while loading, so no pair is taken apart.
 const x=at[0],z=at[1];
 for(let i=1;i<path.length;i++){
  const a=path[i-1][0],b=path[i-1][1],dx=path[i][0]-a,dz=path[i][1]-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  if((x-a-dx*t)**2+(z-b-dz*t)**2<r*r)return true;
 }
 return false;
}
export function clearOfLigo(x,z){
 if(x<1890||x>2250||z< -1460||z> -1160)return true;
 // The aerial view shows open grass between the forks, not the old canopy.
 if(x>2181&&x<2235&&z> -1250&&z< -1180)return false;
 const at=[x,z];
 return !tracks.some(({p,w})=>closeTo(at,p,w/2+3.1))&&!drives.some(p=>closeTo(at,p,3.3));
}
// A continuous collision line under each row. Omit whole spans at the start,
// paddock exit and both ends of the joker. Check between samples as well.
export const edges=[];
const jokerEdges=[];
for(const {p,w} of tracks)for(const side of [-1,1]){
 let strip=null;
 const open=at=>tracks.some(t=>t.p!==p&&closeTo(at,t.p,t.w/2+.63))||closeTo(at,drives[1],5);
 const offset=w/2+.92;
 let a=beside(p,0,side*offset);
 for(let i=1;i<p.length;i++){
  const b=beside(p,i,side*offset),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const bank=side===1&&p!==grid&&(mid[1]<-1371||mid[0]<1958||mid[0]>2199||p===joker);
  if(open(a)||open(mid)||open(b))strip=null;
  else{
   if(!strip||strip.bank!==bank){
    strip={bank,side,line:[a]};
    (p===joker?jokerEdges:edges).push(strip);
   }
   strip.line.push(b);
  }
  a=b;
 }
}
// Omitting whole spans leaves up to one sample between the ends at each
// fork. Join the outside bank as one slope, without a collision stop in it.
for(const edge of jokerEdges){
 const {line,side}=edge;
 const before=edges.find(e=>distance(e.line.at(side>0?-1:0),line[0])<3);
 const after=edges.find(e=>distance(e.line.at(side>0?0:-1),line.at(-1))<3);
 if(side>0){
  if(before)before.line.push(line[0]);
  if(after){
   line.push(...after.line);
   edges.splice(edges.indexOf(after),1);
  }
 }else{
  if(before)line.unshift(before.line[0]);
  if(after)line.push(after.line.at(-1));
 }
}
edges.push(...jokerEdges);
// Height of the banks at each point of their line, for the picture and for the wheels.
export const bankTops=line=>line.map(([x,z],i)=>.89+.23*Math.abs(Math.sin(x*12.9+z*78.2))+.21*Math.sin(i*.48));
for(const e of edges)e.tops=bankTops(e.line);
// Positions of the two humps from the club diagram. Heights and gradients
// are approximate. These broad crests affect suspension, shadows and grip.
const HUMPS=[{x:2184,z:-1317,c:.62,s:.785},{x:2080,z:-1416,c:.81,s:.586}];
// Asked for every blade of grass and grain of dust there: numbers handed on one by one would each be an object.
const hump=(x,z,h)=>{const a=x-h.x,b=z-h.z,u=a*h.c+b*h.s,v=a*h.s-b*h.c;return Math.exp(-(u*u/98+v*v/156))};
export function ligoRise(x,z){
 if(x<2050||x>2215||z< -1434||z> -1280)return 0;
 return 1.05*hump(x,z,HUMPS[0])+.93*hump(x,z,HUMPS[1]);
}
