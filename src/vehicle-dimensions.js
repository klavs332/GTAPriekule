// Metres from the model origin, excluding mirrors. The T5's load and tow
// hitch extend farther behind the origin than the bonnet does in front.
// Lamps are [distance from centre line, height, distance from origin].
function shape(front,rear,half,height,head,tail){
 // Overlapping circles from the front bumper to the back of the vehicle.
 const span=front+rear-2*half;
 const offsets=Array.from({length:4},(_,i)=>front-half-span*i/3);
 return {front,rear,half,height,head,tail,offsets};
}
export const dimensions={
 civic:shape(2.12,1.95,.848,1.35,[.586,.569,2.038],[.62,.729,1.87]),
 a4:shape(2.253,2.291,.883,1.428,[.68,.71,2.10],[.65,.80,2.15]),
 getz:shape(1.93,1.95,.83,1.495,[.53,.64,1.80],[.65,.76,1.90]),
 xc60:shape(2.34,2.44,.94,1.73,[.72,.83,2.24],[.79,1.13,2.13]),
 g63:shape(2.33,2.50,.97,1.95,[.69,.93,2.18],[.80,.85,2.30]),
 cls500:shape(2.50,2.46,.94,1.44,[.70,.61,2.36],[.62,.73,2.34]),
 t5vp:shape(2.65,2.65,.952,2.10,[.77,.96,2.28],[.82,.91,2.57]),
 t5:shape(2.64,3.14,1.04,2.68,[.77,.96,2.28],[.68,.52,2.99])
};
