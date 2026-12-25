import {kings} from './places.js';
import {streetStyle} from './neighbourhoods.js';

// The paint and the tyres use these same widths and splits. Keep the
// uncut centre lines for street names, navigation and spawn points.
// The address register also has axes without a drivable OSM way. Pļavu
// has a pair of wheel ruts visible from both ends. At Kanālu only the
// entrance is visible, bending around the trees on Brīvības iela.
export const extraPaths=[
 [-100364068,'Pļavu iela',[[673.25,-1067.28],[670.63,-1069.05],[642.68,-1091.63],
   [617.8,-1111.5],[601.94,-1123.3],[590.8,-1129.4],[574.55,-1144.05]]],
 [-100363941,'Kanālu iela',[[127.09,-1416.6],[131.3,-1421.7],[137.74,-1427.6],[152.9,-1452.65]]]
].map(([i,name,p])=>({i,name,p,w:2.55,track:true,dirt:true}));
// Dambja iela has a grey block-paved entrance and a red walk on its
// north side. Beyond no. 1 only the red pedestrian path continues.
function damPath(r){
 const p=r.p.slice(0,12);
 const walk=p.map(([x,z],i)=>{
   const [a,b]=p[Math.max(0,i-1)],[u,v]=p[Math.min(i+1,p.length-1)];
   const k=3.1/Math.hypot(u-a,v-b);
   return [x+(v-b)*k,z-(u-a)*k];
 });
 // A small R/G difference selects block paving. The blue channel
 // separates the red and grey blocks without a second texture.
 const paved={...r,dirt:false,edge:'grass',paving:true};
 return [{...paved,p,shade:'#bdb59c'},
   {...paved,p:walk,w:1.55,shade:'#b6ae7e'},
   {...paved,p:[walk.at(-1),...r.p.slice(12)],w:2.08,shade:'#b6ae7e'}];
}
function roadPaint(r,{road,roadWidth,gravel,edge,track=r.track},dirt){
 let shade=dirt?gravel:road;
 if(dirt&&shade){
   // The ground shader identifies gravel by the red-green difference.
   // Keep pale grey gravel in that range even below the tyre marks.
   const red=parseInt(shade.slice(1,3),16),green=parseInt(shade.slice(3,5),16);
   shade=shade.slice(0,3)+Math.min(green,red-34).toString(16).padStart(2,'0')+shade.slice(5);
 }
 return {...r,dirt,edge,shade,track,real:!dirt&&roadWidth||r.real,
   w:track?2.55:!dirt&&roadWidth?roadWidth+r.w-(r.real||r.w):r.w};
}
export function roadParts(r,aabb){
 // Both station lanes share one continuous paved surface.
 if(kings.drives.includes(r.i))return [];
 if(!r.name||r.outside||r.w<3.4&&!r.track)return r;
 const street=streetStyle(r.name),section=street.sections?.[r.i];
 const style=section?{...street,...section}:street;
 // Its blocks and walk are laid along the whole line, also when the road comes in pieces.
 if(r.i===170649656&&style.paving)return !r.whole?damPath(r):r.p[0]===r.whole[0]?damPath({...r,p:r.whole,w:r.real,box:aabb(r.whole)}):[];
 // These northbound ways change material between mapped junctions.
 // Share the interpolated endpoint so the halves meet at every zoom.
 const {gravelNorth,gravelSouth}=style,z=gravelNorth??gravelSouth;
 if(z!==undefined){
   const j=r.p.findIndex(q=>q[1]<=z);
   if(j>0){
     const [a,b]=r.p[j-1],[u,v]=r.p[j],cut=[a+(u-a)*(z-b)/(v-b),z];
     const south=[...r.p.slice(0,j),cut],north=[cut,...r.p.slice(v===z?j+1:j)];
     if(north.length>1)return [roadPaint({...r,p:south},style,z===gravelSouth),
       roadPaint({...r,p:north},style,z===gravelNorth)];
   }
   // A piece wholly on one side of the change.
   if(r.whole?.findIndex(q=>q[1]<=z)>0){
     const above=(r.p[0][1]+r.p.at(-1)[1])/2<=z;
     return roadPaint(r,style,above?z===gravelNorth:z===gravelSouth);
   }
 }
 return roadPaint(r,style,style.dirt??r.dirt);
}
