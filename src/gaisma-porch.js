// Gaisma, from the street. Heights are relative to the paving by the door.
export function porch({box,lit},x,y){
  const white=0xf5f2e9,steel=0xc6c7bd,roof=0x343838;
  box(x,y-.04,.82,2.28,.34,1.66,0x776f64);
  box(x,y+.15,.83,2.32,.04,1.69,0xf5e2ce,4);

  // Single white door with a solid kick panel and hours painted on the pane.
  box(x,y+1.29,.045,1.09,2.24,.11,white);
  box(x,y+1.28,.106,.98,2.18,.024,0x625e56);
  box(x,y+1.28,.119,.956,2.15,.036,white);
  box(x,y+1.62,.142,.763,1.31,.018,0x27323e,6);
  lit(x,y+1.93,.155,.69,.42,'Gaismas darba laiks','transparent','#d2d1c7',(c,text)=>{
    c.scale(2.5,1);
    text('Darba laiks',102,25,32,'italic bold','serif',185);
    c.fillRect(12,44,180,2);
    text('8⁰⁰ – 20⁰⁰',102,78,43,'bold','Arial',191);
  });
  // A small notice and the aluminium kick strip.
  box(x-.17,y+1.41,.157,.21,.15,.01,0xe3dbc9);
  for(const h of [1.38,1.42,1.46])box(x-.17,y+h,.166,.16,.012,.007,0x645f56);
  box(x,y+.23,.145,.92,.063,.029,steel);
  for(const h of [.39,1.31,2.13])box(x+.49,y+h,.155,.056,.084,.055,steel);
  for(const h of [1.01,1.3])box(x-.431,y+h,.18,.027,.028,.11,steel);
  box(x-.431,y+1.155,.233,.035,.317,.036,steel);

  // Open gable on two square posts. The seams follow the fall of the sheet.
  box(x,y+2.505,1.46,2.1,.07,.07,steel);
  for(const s of [-1,1]){
    box(x+s*.88,y+1.32,1.46,.076,2.3,.076,white);
    box(x+s*.94,y+2.57,.79,.07,.084,1.58,steel);
    const tilt=-s*Math.atan(.5);
    box(x+s*.6,y+2.85,.83,1.35,.052,1.68,roof,0,0,tilt);
    for(const z of [.12,.61,1.1,1.59]){
      box(x+s*.6,y+2.796,z,1.32,.055,.036,steel,0,0,tilt);
      box(x+s*.6,y+2.886,z,1.344,.026,.024,0x242928,0,0,tilt);
    }
  }
  box(x,y+3.163,.83,.089,.036,1.7,roof);
}
