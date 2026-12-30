// Metres from the model origin, excluding mirrors. The T5's load and tow
// hitch extend farther behind the origin than the bonnet does in front.
// The lamps are in lamp-places.js.
function shape(front,rear,half,height){
 // Overlapping circles from the front bumper to the back of the vehicle.
 const span=front+rear-2*half;
 const offsets=Array.from({length:4},(_,i)=>front-half-span*i/3);
 return {front,rear,half,height,offsets};
}
export const dimensions={
 scania:shape(4.62,4.62,1.3,3.52),
 fabia:shape(2.025,1.935,.823,1.451),
 vespa:shape(.835,.995,.38,1.66),
 vespa70:shape(.835,.995,.38,1.66),
 gc8:shape(2.11,2.23,.86,1.38),gsx:shape(2.21,2.06,.885,1.29),c5:shape(2.39,2.32,.935,1.21),
 civic:shape(2.12,1.95,.848,1.35),
 a4:shape(2.253,2.291,.883,1.428),
 getz:shape(1.93,1.95,.83,1.495),
 xc60:shape(2.34,2.44,.94,1.73),
 g63:shape(2.33,2.50,.97,1.95),
 cls500:shape(2.50,2.46,.94,1.44),
 t5vp:shape(2.65,2.65,.952,2.10),
 t5:shape(2.64,3.14,1.04,2.68)
};
