// How an opponent handles his car on the road, by the season and the driven wheels. Plain data for limits() and pilot() in rivals.js.
// The figures were found by tools/tehnika.mjs, which drives whole races without a screen and keeps every change that makes them
// shorter and leaves the car on the road. By hand only a new one is worse than these. After a change of the physics run it again.
//
// Before the race, what he plans: `top` and `share`: how much of the grip the best driver uses in a bend, `knee`: m/s from which a bend is a
// fast sweep and `over` how much of the rest he dares there, `narrow`: how much slower on a road with no room for an error,
// `brake`: how hard, `trail` and `used`: how much of the brakes is left while he turns in.
// At the wheel: `look`: metres ahead he aims at, for the speed and its square, `feed`: more lock with speed, `damp`: against a car that turns
// faster than it should, `tail`: against a slide, `past`: how far beyond the peak of the tyres he turns the wheel, `wide`: how he comes back to his line,
// `loose`: the slide at which he lifts, `full`: the lock at which front drive lifts, `early`: seconds he looks ahead for his speed.
// At the pedals: `press`: how much too fast he brakes and how the pedal grows, `soft`: the slide at which he eases off the brake, `hang`: m/s
// before he is on the throttle again, `part` and `least`: how the throttle grows with the speed that is missing, `turned` and `slid`: how he
// takes it back with the wheel far round and with the tail out.
export const SKILL={
 dry:{
  front:{top:1.002,share:.88,knee:20.265,over:1.208,brake:1.147,trail:1.615,used:.8453,look:[5.714,.2523,.0018],feed:.0038,damp:.0926,tail:.4688,past:.3977,loose:.0885,hang:.4308,early:.1422,wide:.3,press:[.1823,.3515],soft:[.024,.0644],full:.9455,part:.4529,least:.3487,turned:[.5088,.8996],slid:[.2328,.3597],narrow:.0534},
  rear:{top:.8176,share:1,knee:60.533,over:.5877,brake:1.113,trail:.908,used:.8115,look:[6.504,.4224,.0027],feed:.0041,damp:.1426,tail:.6388,past:.4152,loose:.214,hang:.1164,early:.0824,wide:.1766,press:[.3064,.5269],soft:[.0388,.1136],full:1.058,part:.7455,least:.4206,turned:[.3905,1.67],slid:[.0798,.2479],narrow:.0734},
  all:{top:.86,share:.9088,knee:34.205,over:.9247,brake:1.284,trail:2.052,used:.8999,look:[6.638,.2691,.0054],feed:.0046,damp:.1095,tail:.5164,past:.3263,loose:.0642,hang:.2127,early:.1518,wide:.3444,press:[.2801,.3835],soft:[.0192,.0312],full:.7078,part:.8501,least:.5916,turned:[.4116,1.649],slid:[.1373,.2605],narrow:.05}
 },
 snow:{
  front:{top:1.128,share:.9201,knee:42.909,over:.5619,brake:.9971,trail:1.083,used:.7965,look:[3.714,.2559,.0051],feed:.0138,damp:.1599,tail:.5643,past:.5577,loose:.0368,hang:.3286,early:.0718,wide:.6264,press:[.0966,.638],soft:[.041,.106],full:.4978,part:.404,least:.344,turned:[.8741,1],slid:[.1843,.1772],narrow:.12},
  rear:{top:1.301,share:1,knee:24.636,over:.7353,brake:.935,trail:1.033,used:.92,look:[5.56,.5834,.0018],feed:.009,damp:.1666,tail:.5,past:.6111,loose:.1808,hang:.4509,early:.12,wide:.1288,press:[.2884,.5954],soft:[.0343,.0733],full:.8881,part:.5714,least:.1466,turned:[.9622,.9915],slid:[.054,.1467],narrow:.12},
  all:{top:.95,share:1.117,knee:20.294,over:.907,brake:.8993,trail:1.321,used:.9208,look:[6.64,.4844,.0024],feed:.0082,damp:.2754,tail:.3696,past:.4018,loose:.205,hang:.2709,early:.0982,wide:.5675,press:[.2996,.6764],soft:[.043,.0973],full:.5113,part:.4524,least:.25,turned:[1.347,1.016],slid:[.0883,.1537],narrow:.12}
 }
};
