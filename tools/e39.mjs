// Black Snow (BlackSnow02), BMW E39 Free (CC BY 4.0).
// https://sketchfab.com/3d-models/bmw-e39-free-531a5a93da5d493d9918eb36f011c20d
//   node tools/car_model.mjs .work/e39/e39.glb e39 && node tools/car_ao.mjs e39
// The body, lamps and what shows of the cabin through the glass are kept. The M5 badge, its
// four tailpipes, the wheels and the brakes are left out: src/bmw-e39.js has those of a 540i.
const roles={body:'paint',window:'glass',glass:'clear',detail_glass_clear:'clear',detail_glass_red:'tail',lights_glass:'lens',
 tail_light_lod0:'stop',reverse_light_lod0:'reverse',head_light:'headlight',reflector:'reflector',textured_reflector:'reflector',
 chrome:'chrome',chrome_2:'chrome',black_chrome:'black',mirrorRight:'mirror',mirrorMiddle:'mirror',
 black:'black',black_glass:'gloss',bumper_frame:'black',bottom:'black',frame:'black',misc:'black',matte_colors:'black',plastic2:'black',
 rubber_trim:'black',weatherstrip:'black',undercarriage:'black','matte_colors.002':'black',
 bump_leather:'seat','bump_leather.003':'seat',cloth:'trim',plastic:'trim',mottled:'trim',solid:'trim',metal:'trim',bump_leather2:'trim',bump_plastic2:'trim',
 'bump_leather.001':'trim','bump_leather.002':'trim','bump_leather.004':'trim'};
const inside=new Set(['seat','trim']);
/** {group,role}, or null for a part the game does not need. */
export function e39Role({name:n,material}){
 if(/^Object_(24|39|4)\.00\d_(texture_2|tire|Scene)/.test(n)||/chrome\.001|black\.001|matte_colors\.001|emblem|gauge|reflector\.00/.test(material))return null;
 // The bars and dots of the M5 badge, the side mouldings and the wood have materials without a usable name.
 if(/^Object_44_/.test(n))return {role:'black'};
 if(/^Object_14\.002_/.test(n))return {group:'cabin',role:'wood'};
 const role=roles[material];
 if(!role)return null;
 if(inside.has(role)||role==='glass'||role==='gloss'||role==='mirror')return {group:'cabin',role};
 return {role}; // split at the belt line
}
// The source has the factory's size: 4.775 x 1.800 m on a wheelbase of 2.830 m. `drop` moves
// its ground to the tread of 235/40 R18 tyres, which are a little lower than the ones it came with.
export const e39={
 belt:.945,cabin:[-1.0,1.90],pictures:{},scale:[1,1,1],drop:-.166,radius:.323,track:.759,hub:/brakedisc/,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[.70,.0006,.24,.009],glass:[1,0,.5,.008],gloss:[1,0,.3,.01],clear:[1,0,.3,.01],tail:[.8,.001,.12,.012],lens:[1,0,.15,.012],trim:[.2,.01,.05,.05],seat:[.45,.006,.06,.05],wood:[.6,.004,.1,.03],
  reflector:[.5,.002,.08,.02],headlight:[.8,.002,.1,.02],black:[.36,.003,.1,.02],chrome:[.8,.0015,.1,.012]}
};
