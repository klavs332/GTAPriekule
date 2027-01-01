// Door edges measured on the sides of the cars (metres, +z towards the tail).
// Front, centre, rear at the sill, rear at the window. Coupés have one long door.
const golf3=[-.86,.22,.82,1.21],bmw=[-.69,.37,.98,1.38];
export const doors={
 zigulis:[-.63,.28,.88,1.13],twingo:[-.80,.41,.41,.46],
 golf3,golf3t:golf3,golf:[-.81,.24,.79,1.28],bora:[-.82,.20,.80,1.30],
 passat:[-.89,.21,.92,1.15],b6:[-.90,.20,.80,1.18],
 a4:[-.87,.20,.90,1.18],s4:[-.70,.28,.90,1.14],audi80:[-.85,.205,.89,1.08],
 superb:[-.92,.21,.96,1.19],xc60:[-.94,.13,.90,1.02],
 bmw,e46t:[-.70,.32,.98,1.25],e36ti:[-.70,.61,.99,1.33],e36:[-.70,.38,.99,1.33],e39:[-.81,.28,.98,1.38],
 e90:[-.77,.30,.96,1.40],e91:[-.77,.30,.96,1.33],e91d:[-.77,.30,.96,1.33],
 cls500:[-.83,.21,.92,1.29],g63:[-.74,.26,.88,1.13],
 gsx:[-.81,.55,.55,.59],gc8:[-.80,.18,.84,1.08],c5:[-.78,.63,.54,.64],
 civic:[-.80,.52,.52,.53],tt:[-.73,.53,.42,.53],m4:[-.80,.61,.49,.61],m5e60:[-.86,.29,1.00,1.42]
};

// Window line, width of half the bonnet and width of half the boot lid.
const sizes={zigulis:[.92,.66,.66],twingo:[.89,.60,.60],gsx:[.88,.68,.67],gc8:[.9,.68,.65],c5:[.76,.75,.73],g63:[1.28,.68,.78],xc60:[1.12,.73,.68],tt:[.94,.65,.63],civic:[.90,.69,.63],
 golf:[.95,.71,.64],golf3:[.93,.69,.61],golf3t:[.93,.69,.61],b6:[1.02,.71,.66]};
export function panels(kind,ends,colours){
 const [belt,hood,boot]=sizes[kind]||[.98,.70,.65];
 return {
  key:'-harlequin',uniforms:{cuts:{value:doors[kind]},panels:{value:[belt,hood,boot]},bumpers:{value:ends},tones:{value:colours}},
  declare:'uniform vec4 cuts,bumpers;uniform vec3 panels,tones[4];',
  draw:`
    float x=abs(liveryAt.x),y=liveryAt.y,z=liveryAt.z;
    float high=smoothstep(.35,panels.x-.10,y);
    float rear=mix(cuts.z,cuts.w,high);
    vec3 drawn=tones[0]; // roof, pillars, sills and rear quarters
    if(z < -bumpers.x && y < bumpers.z)drawn=tones[0];
    else if(z > bumpers.y && y < bumpers.w)drawn=tones[1];
    else if(z < cuts.x+.035*high){
     drawn=x<panels.y && y>bumpers.z ? tones[3] : tones[1];
    }else if(z > bumpers.y && x<panels.z)drawn=tones[2];
    else if(y>.235 && y<panels.x+.035*z && z<rear && x>.52){
     drawn=z<cuts.y ? tones[2] : tones[3];
    }`
 };
}
