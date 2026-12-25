// szymonpasterczyk (Merc_TV), Volkswagen Bora/Jetta MK4 2005 (CC BY 4.0).
// https://sketchfab.com/3d-models/volkswagen-borajetta-mk4-2005-cd7b81c9b9434216ab27d1ea198f236e
//   node tools/car_model.mjs .work/bora/bora.glb bora && node tools/car_ao.mjs bora
// Everything seen from outside is kept, with the seats and the dashboard behind the glass.
// The engine, the running gear and the V6 badges are left out.
const paint='BoraVR6';
const shell={[paint]:'paint',etk800:'black',BoraVR6_black:'black',BoraVR6_frame:'black',black:'black',BoraVR6_chrome:'chrome',BoraVR6_nodamage:'chrome',
 BoraVR6_mirrors:'mirror',etk800_glass:'glass',BoraVR6_interior:'trim',BoraVR6_interior2:'trim',BoraVR6_salon:'trim',BoraVR6_salon2:'trim',BoraVR6_salon3:'seat',BoraVR6_knopki:'trim',
 BoraVR6_lights_misc:'reflector'};
const lamps={BoraVR6_lights_misc:'reflector',BoraVR6_black:'black',etk800:'black',BoraVR6_signal_L:'amber',BoraVR6_signal_R:'amber',
 BoraVR6_headlight:'headlight',BoraVR6_highbeam:'headlight',BoraVR6_chmsl:'stop',BoraVR6_taillight:'stop',BoraVR6_reverselight:'reverse'};
const outside=/^BoraVR6_(body|hood|door_..|doorglass_..|bumper_[FR]|fender_.|trunk|mirror_.|windshield|backlight|roof_plain|dno)$/;
const inside=/^BoraVR6_(interior2?|steer2?|intmirror2?)$/;
/** {group,role}, or null for a part the game does not need. */
export function boraRole({name:n,material}){
 if(n==='BoraVR6_wheel_17x8')return {group:'wheel',role:'rim'};
 if(n==='BoraVR6_exhaust')return material==='BoraVR6_nodamage'?{group:'body',role:'chrome'}:null;
 if(/^BoraVR6_(head|tail)lightframe/.test(n))return {group:'body',role:lamps[material]};
 if(/^BoraVR6_headlightglass/.test(n))return {group:'body',role:'clear'};
 if(/^BoraVR6_taillightglass_.$/.test(n))return {group:'body',role:'tail'};
 if(/^BoraVR6_fender/.test(n)&&material!==paint)return material==='etk800_glass'?{group:'body',role:'clear'}:{group:'body',role:'amber'};
 if(inside.test(n))return {group:'cabin',role:material==='BoraVR6_chmsl'?'stop':shell[material]};
 if(!outside.test(n))return null;
 // European cars have no marker lamps in the corners of the front bumper.
 const role=/bumper_F/.test(n)&&material==='BoraVR6_lights_misc'?'paint':shell[material];
 if(role==='glass'||role==='trim'||role==='seat'||role==='mirror'||/mirror/.test(n))return {group:'cabin',role};
 if(n==='BoraVR6_dno')return role==='black'?{group:'body',role}:null;
 return {role}; // split at the belt line
}
// The source is a few per cent larger than the factory's 4.376 x 1.735 m. A stock car sits
// 45 mm higher: the drop is here and not in the suspension, so the wheels stay in the arches.
export const bora={
 hub:/^BoraVR6_brakedisc_..$/,
 belt:.945,cabin:[-1.13,1.80],pictures:{},scale:[.964,.982,.962],drop:.030,radius:.305,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[1,0,.26,.009],glass:[1,0,.5,.008],clear:[1,0,.35,.01],tail:[1,0,.12,.012],trim:[.34,.006,.035,.05],seat:[.42,.006,.05,.05],
  reflector:[.6,.002,.09,.02],headlight:[.6,.002,.1,.02],amber:[.25,.003,.02,.08],black:[.55,.003,.1,.02],chrome:[.6,.0015,.1,.012],rim:[1,0,.2,.01]}
};
