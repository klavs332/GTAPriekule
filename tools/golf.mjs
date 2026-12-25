// Tahminayeasminmony's Volkswagen Golf 4 Custom (CC BY 4.0).
// https://sketchfab.com/3d-models/volkswagen-golf-4-custom-fff6e25cc4f44fb9bfce09568cfd3d64
// Keep the sheet metal and lamp housings. The game supplies its own wheels,
// interior, registration plates, optics and lettering.
export const golf={
 base:2.511,belt:.952,cabin:[-1.10,1.90],pictures:{},
 role:{
  CarPaint_golf_2__Untitled:'paint',CarPaint_golf__Untitled:'paint',
  GolfDecorLines:'black',BlackDiffuse:'black',BlackDiffuse__Untitled:'black',
  Chrome_Rough0_15__Untitled:'alloy',Chrome_Rough0_135:'alloy',
  mIRROR:'mirror',Windows:'glass',
  FrontLampInside:'alloy',FrontGlasses:'clear'
 }
};

export function golfRole({name,material}){
 if(name.startsWith('VW_Body_000'))return null; // diffuser
 if(material.includes('tire2u1oc_png'))return 'tyre';
 if(name.startsWith('Mirror_holder'))return material==='mIRROR'?'mirror':'black';
 return golf.role[material]??null;
}

// Remove the deep custom skirts and diffuser before adding the stock trim.
// The rear cut follows the bottom of the number plate recess.
export function golfFit(g,material){
 const p=g.attributes.position,indices=g.index.array,kept=[];
 for(let i=0;i<indices.length;i+=3){
  const tri=indices.subarray(i,i+3);
  if(tri.every(j=>p.getZ(j)>1.53&&p.getY(j)<.406))continue;
  kept.push(...tri);
 }
 g.setIndex(kept);
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i);
  // The custom car has rectangular light pockets. Extend the original sheet
  // metal into them, leaving room for the tapered edges of the stock hatch.
  if(material==='CarPaint_golf_2__Untitled'&&z>1.75&&y>.63&&y<.946){
   const x=Math.abs(p.getX(i)),s=Math.sign(p.getX(i)),n=g.attributes.normal;
   const clamp=t=>Math.max(0,Math.min(1,t));
   const width=clamp((x-.499)/.018)*clamp((.729-x)/.212);
   const height=clamp((y-.63)/.062)*clamp((.946-y)/.066);
   const dx=(.085+(y-.69)*.248)*width*height;
   if(dx>0){
    p.setX(i,s*(x+dx));
    p.setZ(i,z-dx*(.197+1.42*(x+dx*.5-.48)+.22*(y-.74)));
    const nx=n.getX(i)+s*dx*1.42*n.getZ(i),ny=n.getY(i),nz=n.getZ(i);
    const len=Math.hypot(nx,ny,nz);
    n.setXYZ(i,nx/len,ny/len,nz/len);
   }
  }
  if(z>1.53&&y<.406)p.setY(i,.406);
  else if(z< -1.5&&y<.26){
   p.setY(i,.26-(.26-y)*.44);
   p.setZ(i,z+(.26-y)*.64);
  }else if(y<.3&&Math.abs(z)<1)p.setY(i,.3-(.3-y)*.6);
 }
}
