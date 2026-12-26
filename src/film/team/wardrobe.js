// Each row is a starting outfit. The shirt follows style.top, the trousers
// and shoes follow style.pants. The actor keeps his own build and stance.
export const wardrobe=[
 {
  name:'Polo krekls',polo:true,opening:2.45,topColor:0xfaf5e9,
  pantsName:'Taisnas bikses',pantsColor:0x23252a,belt:0x231e1a,fit:.87,cuff:.018,
  shoeColor:0x251e19,sole:0x161414,roughness:.48
 },
 {
  name:'Sporta jaka',track:true,opening:.98,topColor:0x1d2128,
  pantsName:'Šauri džinsi',pantsColor:0x20232b,belt:0x242222,fit:.74,cuff:.035,
  shoeColor:0x27282c,sole:0x938e86,roughness:.76
 },
 {
  name:'Stepēta jaka',quilt:true,opening:.30,topColor:0x23252c,
  pantsName:'Plēsti džinsi',torn:true,pantsColor:0x7895b1,belt:0x513524,fit:.72,cuff:.041,
  shoeColor:0x181a20,sole:0x131318,roughness:.9
 },
 {
  name:'Veste ar kreklu',vest:true,opening:.68,topColor:0x293039,
  pantsName:'Ikdienas džinsi',pantsColor:0x2a2a2f,belt:0x32271f,fit:.80,cuff:.028,
  shoeColor:0x39322f,sole:0x262428,roughness:.72
 },
 {
  name:'Klasisks krekls',dress:true,opening:2.14,topColor:0xc3d3e6,
  pantsName:'Uzvalka bikses',pantsColor:0x1d2128,belt:0x141416,fit:.83,cuff:.021,
  shoeColor:0x16171b,sole:0x100f10,roughness:.39
 },
 {
  name:'Divslāņu polo',polo:true,contrast:true,opening:2.66,topColor:0x243450,
  pantsName:'Čino bikses',pantsColor:0x91836b,belt:0x443020,fit:.80,cuff:.028,buckle:0x967649,
  shoeColor:0x624638,sole:0x35312d,roughness:.61
 }
].map((outfit,index)=>({...outfit,top:index,pants:index,tucked:!!(outfit.polo||outfit.dress)}));

// Changing a dye only updates materials, even with a colour picker open.
export function recolor(shirt,arms,legs,style){
 for(const part of [shirt,arms,legs])part.userData.recolor(style);
}
