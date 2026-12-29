// The turbo of the workshop on an engine that left the factory without one: what it makes to be heard. The power is counted
// in tuning.js. Without both of these such a car would stay silent, however big a turbo is on it. All of it is an estimate.
/** For the spec: boost in bar and the seconds to reach it, over a rev range that ends at `top` rpm. */
export const kitBoost=(top,bar=.58)=>({boost:[[1000,0],[top*.28,bar*.2],[top*.4,bar*.72],[top*.51,bar],[top*.85,bar],[top,bar*.9]],spool:[[1000,.7],[2000,.5],[3000,.3],[5000,.2]]});
/** For the sound: one wheel with a breathy whistle between `hz`, and a blow-off valve that lets go in one long pssh with a few
 *  flutters behind it. `open`: how much louder both are next to the straight pipe. */
export const kitSound=({turbo,valve,hz=[1000,4600],vent=[1900,4600],open=[1.3,2.2]})=>({
 turbo:{full:.6,hz,level:turbo,air:.30,tone:.07,width:.14,wake:[2000,2900],rush:.45,inertia:190,revs:6.2,open:open[0]},
 valve:{level:valve,from:.35,wait:.04,fall:.55,hold:.70,close:.05,beats:[11,8],hz:vent,open:open[1]}
});
