// ngmodels, 3D AUDI TT 2001 (CC BY 4.0).
// https://sketchfab.com/3d-models/3d-audi-tt-2001-dcc020506cc1410f8c9f55797fa85db8
//   node tools/car_model.mjs .work/tt/tt.glb tt && node tools/car_ao.mjs tt
// The source has true size but nothing inside: lamps and cabin are drawn in src/tt.js.
const parts={
 Plane:'paint',body:'paint','Plane.002':'glass','Plane.006':'glass','Plane.032':'glass','Plane.041':'glass',
 'Plane.019':'tail','Plane.027':'clear','Plane.028':'black','Plane.018':'black','Plane.020':'black','Plane.022':'black',
 'Cube.001':'mirror','Plane.030':'amber','Plane.042':'black','Plane.017':'black',Circle:'chrome','Circle.002':'fuel',
 'Plane.001':'black','Plane.023':'black','Plane.026':'black','Plane.029':'black','Plane.025':'black','Cube.009':'black',
 Cylinder:'chrome','Cylinder.001':'black','Plane.043':'chrome','Plane.044':'chrome','Plane.045':'chrome'
};
const roof=/^(Plane|Plane\.0(02|06|07|08|17|20|32|41|42)|Cube|Cube\.001|Cylinder\.001)$/;
/** {group,role}, or null for a part the game does not need. */
export function ttRole({name:n,material}){
 if(/^Tire/.test(n))return material==='chrome'?{group:'wheel',role:'rim'}:null;
 if(n==='Circle.001')return {group:'body',role:material==='chrome'?'chrome':'black'};
 const role=parts[n]||(material==='Material.004'?'paint':null);
 if(!role)return null;
 return {group:roof.test(n)?'cabin':undefined,role:role==='fuel'?'chrome':role};
}
export const tt={
 belt:.95,cabin:[-1.0,1.75],pictures:{},scale:[1,1,1],drop:0,radius:.317,
 // Share of the triangles to keep nearby and far away, and the error allowed in metres.
 ease:{paint:[1,0,.2,.006],glass:[1,0,.4,.008],clear:[1,0,.4,.01],tail:[1,0,.4,.01],mirror:[1,0,.3,.01],amber:[1,0,.3,.01],
  black:[.07,.004,.012,.03],chrome:[.12,.0012,.02,.02],rim:[.30,.001,.05,.012]}
};
