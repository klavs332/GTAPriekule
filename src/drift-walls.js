// The walls of a drift contest, drawn as in arrow-wall.js. Where they stand is in drift-tracks.js.
import {roadHeight} from './height.js';
import {arrowWall,wallMaterial,wallShape} from './arrow-wall.js';

/** The pieces of wall put together again, and which way the contest passes them on their right and on their left. */
export function driftRuns({walls,track,heading}){
 const runs=[],ways=track.map((_,i)=>heading(i));let run=null,end=null;
 for(const {x,z,dx,dz} of walls){
  if(!end||Math.hypot(x-end[0],z-end[1])>.01)runs.push(run={points:[[x,z]],ways:[]});
  run.points.push(end=[x+dx,z+dz]);
  const u=x+dx/2,v=z+dz/2,length=Math.hypot(dx,dz),best=[Infinity,Infinity],way=[0,0];
  track.forEach(([a,b],i)=>{
   const off=((a-u)*-dz+(b-v)*dx)/length,s=off>.5?0:off<-.5?1:2;if(s===2)return;
   const d=(a-u)**2+(b-v)**2;if(d<best[s]){best[s]=d;way[s]=Math.sin(ways[i])*dx-Math.cos(ways[i])*dz<0?-1:1}
  });
  // Nobody drives behind an outer wall: there it shows the way of the lane before it.
  const near=best[0]<best[1]?0:1;if(best[1-near]>16**2)way[1-near]=way[near];
  run.ways.push(way);
 }
 return runs;
}
export function driftWalls(scene){
 const mesh=arrowWall(wallShape([],roadHeight()),wallMaterial(),'drift-walls');mesh.frustumCulled=false;scene.add(mesh);
 let shown=null,drawn=false;
 /** `track` of the contest that is going on, or null. Drawn once without one, so that the shader is ready before a contest. */
 return track=>{
  mesh.visible=!!track||!drawn;drawn=true;
  if(!track||track===shown)return;
  shown=track;mesh.geometry.dispose();mesh.geometry=wallShape(driftRuns(track),roadHeight());
 };
}
