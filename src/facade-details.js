import {H} from './height.js';

// Only the photographed elevations in survey-b. Side numbers follow
// the original footprints. Other walls keep their normal openings.
export function addressDetails(parts,e,side,front){
  const {b,ground:g,top,facade,near}=parts;
  if(!(b.i===659791988&&side===3||b.i===653641232&&side===7||b.i===660320452&&side===0))return false;
  const {pt,panel,box,length:L}=e;
  function windowAt(x,sill,w,h,frame,tile=10){
    panel(facade,x,sill-.055,.027,w+.12,h+.12,0,frame);
    panel(facade,x,sill,.049,w,h,tile);
    box(near,x,sill-.074,.02,w+.19,.064,.148,frame);
  }
  if(b.i===653641232){
    // Liepu 4. The entrance is on the other side of the house.
    for(const x of [.29*L,.7*L])windowAt(x,g+.48,1.56,1.37,0x704734,12);
    box(near,L/2,top-.14,.035,L,.11,.14,0x544d42);
    box(near,L-.135,g-.28,.052,.085,top-g+.19,.092,0x514b44);
    return true;
  }
  if(b.i===660320452){
    // Ķieģeļu 18. Silvered siding changes to vertical boards at the door.
    const door=L*.73;
    panel(facade,L*.865,g,.013,L*.27,top-g,6,0x66584e);
    panel(facade,door,g-.13,.055,1.26,2.18,9,0x935e3f);
    for(const f of [.49,.62,.855])windowAt(L*f,g+.61,1.16,1.34,0xd1c9b9);
    if(front){
      const [x,,z]=pt(door,0);
      b.doorPoint=[x,z];
    }
    return true;
  }

  // Ganību 16. The narrow window, raised entrance and square window
  // share a lintel. Preserve the measured entrance and the garden path.
  const door=L*(b.entry?.t??.563),level=g+.77,brick=0xa6533a;
  const [x,,z]=pt(door,0),[u,,v]=pt(door,0,2.53);
  b.doorPoint=[x,z];
  if(b.gate&&!b.path)b.path=[...b.gate,[u,v]];
  box(facade,L/2,g-.07,.006,L,.84,.042,0x918778);
  for(const [a,w,h] of [[.31*L,1.38,.83],[.77*L,1.41,1.43]]){
    const sill=level+2.17-h;
    windowAt(a,sill,w,h,0xe3ded3);
    for(const s of [-1,1])box(facade,a+s*(w/2+.116),sill-.08,.012,.19,h+.16,.035,brick);
  }
  panel(facade,door,level,.056,1.21,2.23,8,0x713e30);
  for(const s of [-1,1]){
    box(facade,door+s*.72,level,.012,.21,2.25,.04,brick);
    for(let i=0;i<17;i++){
      const w=i%2?.24:.34;
      const h=(top-level-.2)/17;
      panel(near,s<0?w/2:L-w/2,level+i*h,.028,w,h-.012,0,brick);
    }
  }
  const foot=H(u,v),rise=(level-foot)/7;
  box(facade,door,level-.17,0,1.92,.17,.92,0x978e81);
  for(const s of [-1,1])box(near,door+s*.74,foot-.22,.06,.22,level-foot+.05,.71,0x7d7368);
  for(let i=0;i<6;i++)box(near,door,foot-.22,.92+i*.26,1.19,.22+(6-i)*rise,.26,0x948a7b);
  for(const a of [door-.59,door+.59]){
    for(let i=0;i<=6;i+=2)box(near,a,level-i*rise-.13,.87+i*.26,.044,.94,.045,brick,true);
    near.face([pt(a,level+.76,.89),pt(a,level+.76-6*rise,2.45),
      pt(a,level+.82-6*rise,2.45),pt(a,level+.82,.89)],0,brick);
  }
  box(near,L*.14,g-.24,.29,.135,top-g+1.57,.14,0x90999a,true);
  return true;
}
