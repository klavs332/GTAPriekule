// The game footprint for Ķieģeļu 3 includes the narrow two-storey 3A
// on its west side. Keep its long roof aligned with this cadastral strip
// and its red facing separate from the pale workshop adjoining it.
export function brickWing({b,frame,ground:g,top,shell,facade,near},e){
  const {pt,length:w}=e,depth=25.44;
  const edge=top+b.measure.height-b.measure.eaves+.18;
  const ridge=edge+1.49,red=0xad5745,dark=0x59413a,slate=0x414951;
  const vertex=(x,y,d)=>pt(x,y,d,x/3.15,(g-y)/3.15);
  for(const d of [.09,-depth-.09]){
    const end=[vertex(-.08,g,d),vertex(w+.08,g,d),vertex(w+.08,edge,d),
      vertex(w/2,ridge,d),vertex(-.08,edge,d)];
    shell.face(d>0?end:end.reverse(),3,red);
  }
  const point=(x,d)=>{const [u,,v]=pt(x,0,d);return [u,v]};
  for(const x of [-.08,w+.08]){
    const ends=[point(x,.09),point(x,-depth-.09)];
    const side=frame(...(x<0?ends.reverse():ends));
    const {box,panel,length:L}=side;
    const wall=(s,y)=>side.pt(s,y,0,s/3.15,(g-y)/3.15);
    shell.face([wall(0,g),wall(L,g),wall(L,edge),wall(0,edge)],3,red);
    box(facade,L/2,edge-.21,.008,L,.23,.17,dark);
    for(let i=0;i<7;i++){
      const s=L*(i+.58)/7.16;
      box(facade,s,edge-2.46,.008,1.19,1.72,.05,0x854235);
      panel(facade,s,edge-2.33,.07,.94,1.49,23,0xba997b);
      box(near,s,edge-2.42,.09,1.22,.11,.14,0xbf8163);
    }
  }
  for(const [a,y,c,z] of [[-.26,edge,w/2,ridge+.08],[w/2,ridge+.08,w+.26,edge]]){
    const roof=(x,h,d)=>pt(x,h,d,d/4,x/3.7);
    shell.face([roof(a,y,.32),roof(c,z,.32),roof(c,z,-depth-.33),roof(a,y,-depth-.33)],16,slate);
    shell.face([pt(a,y-.17,.32),pt(c,z-.17,.32),pt(c,z,.32),pt(a,y,.32)],0,dark);
  }
  e.box(facade,w/2,edge-.19,.105,w+.1,.17,.1,dark);
}
