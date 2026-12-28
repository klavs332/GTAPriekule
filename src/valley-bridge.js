// The gravel road between the end of Baznīcas iela and Pumpura iela, with a wooden bridge over the stream. In Priekule
// only a footpath leads across. The mapped stream ran along the slope beside it, here it lies in the bottom of the valley.
export const WIDE=5,DECK=6;
const from=[748.17,-124.37],to=[761.21,-98.79],middle=[755,-111],HALF=7;
const L=Math.hypot(to[0]-from[0],to[1]-from[1]),ax=(to[0]-from[0])/L,az=(to[1]-from[1])/L;
/** Both ends of the bridge. The ground between the banks is raised to its deck, see local-height.js. */
export const bridgeEnds=[-HALF,HALF].map(s=>[middle[0]+ax*s,middle[1]+az*s]);
/** Metres from the middle of the bridge. */
export const fromBridge=(x,z)=>Math.hypot(x-middle[0],z-middle[1]);
const valley=[[772.6,-141.1],[768.6,-135],[767.4,-124.5],[764.3,-117.3],[760.2,-113.4],[755,-111],[749.4,-109.2],[741.7,-109.9],[735,-110],[728.8,-108.9],[723.6,-105.9],[718.9,-102.1],[713.7,-99.1]];
/** Before widenRoads(). */
export function joinPumpura(town){
 const path=town.roads.find(r=>r.i===1424860116),fork=town.roads.find(r=>r.i===1424860128);
 const lane={...path,k:'track',dirt:true,w:WIDE};
 Object.assign(path,lane,{p:[fork.p[0],[743.15,-138],[744.4,-131.9],from,bridgeEnds[0]]});
 town.roads.push({...lane,w:DECK,bridge:true,planks:true,p:bridgeEnds},{...lane,p:[bridgeEnds[1],to]});
 fork.p=fork.p.slice(1);
 const stream=town.streams.find(([p])=>p.some(([x,z])=>x===748.92&&z===-122.86));
 stream[0]=stream[0].flatMap(p=>p[0]===748.92?valley:[p]);
 // Trees that would stand in the road or in the water.
 for(const [x,z,u,v] of [[750.5,-124.5,753.6,-126.2],[760.5,-112.5,763.5,-109.4],[765.5,-117.5,769.6,-116.6],[767.5,-125.5,771.4,-125.8],[767.5,-132.5,763.9,-131.4],[748.5,-108.5,747.2,-105.6],[770.5,-139.5,773.6,-137],[715.5,-101.5,714.3,-103.4]]){
  const t=town.trees.find(t=>t[0]===x&&t[1]===z);if(t){t[0]=u;t[1]=v}
 }
}
