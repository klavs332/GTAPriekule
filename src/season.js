import * as T from 'three';
// The season is fixed while the page is open: Priekule.html?ziema. Shaders and
// textures are built for one season, so the other costs nothing at run time.
export const winter=typeof location!=='undefined'&&/[?&]ziema\b/.test(location.search);
// The snow-free December view keeps the normal road physics and multiplayer rules.
export const december=!winter&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('decembris');
export const festive=winter||december;

// Snow settles on every upward facing surface that a lit material draws.
// Cars opt out with the NO_SNOW define, the ground has its own snow layer.
if(winter)T.ShaderChunk.normal_fragment_maps+=`
#ifndef NO_SNOW
 {
  float snowUp=dot(normalize(normal),vec3(viewMatrix[1].xyz));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.80,.87),.96*smoothstep(.26,.56,snowUp));
 }
#endif
`;

/** Page address for the same place in the other season. */
export function seasonLink(snow,hash='',morning=false){
 const query=new URLSearchParams(location.search);
 query.delete('ziema');
 query.delete('decembris');
 if(morning&&!snow)query.set('decembris','1');
 const rest=query.toString();
 return location.pathname+(snow?'?ziema'+(rest?'&'+rest:''):rest?'?'+rest:'')+hash;
}
