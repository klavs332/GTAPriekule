import {BOARD,CONCRETE} from './street-surface.js';
// The paved bay and kiosk approach on Aizputes, the two corners on
// Raiņa, and the extension of the old station square under its shelter.
export const centrePads=[
  [[-189.5,-785.1],[-189.9,-751.6],[-193.8,-757.2],[-195.1,-757.2],
    [-195.1,-759.2],[-201.2,-759.3],[-201.1,-764.4],[-195.2,-764.7],
    [-195.1,-778.9],[-192.8,-779.3]],
  [[-151.5,-714.2],[-142.2,-711.5],[-141.6,-713.9],[-145.1,-715.1],
    [-145.5,-719.7],[-147.9,-720.1],[-148.9,-716.5],[-150.9,-716.9]],
  [[-145.9,-706.8],[-133.8,-703],[-134.7,-700.4],[-146.7,-704.2]],
  [[461.2,-439.4],[466.5,-446.3],[470.2,-443],[469.6,-439.2],[464,-438.8]]
];

// Short backless seats on solid concrete feet, next to a square bin.
function seat({part,object},bin){
  object(-.86,1.22,.25,.56,()=>{
    for(const x of [-.774,.774]){
      part(x,.176,0,.172,.538,.424,0x817c70,CONCRETE);
      part(x,.406,0,.224,.082,.448,0x918b82,CONCRETE);
    }
    for(let i=0;i<3;i++)part(0,.462,(i-1)*.142,1.97,.071,.133,i===1?0x604536:0x503b32);
    part(1.206,.197,.014,.361,.525,.375,bin);
    part(1.206,.465,.014,.278,.014,.286,0x272e29);
  });
}

// The projecting roof at the centre stop belongs to a closed kiosk.
// Two glazed displays flank the recessed sales window.
function kiosk({part,object,glass}){
  const cladding=0x9caebb,trim=0x74828a,edge=0xd4d7d2;
  object(-1.32,1.32,.81,2.77,()=>{
    part(0,.01,0,3.35,.265,1.93,0x5c655c);
    part(0,1.266,-.19,3.36,2.282,1.51,cladding);
    part(0,2.442,.36,4.14,.122,2.94,0x5f6969);
    part(0,2.643,.36,4.166,.344,2.973,edge);
    for(let i=0;i<3;i++)part(0,2.5+i*.126,1.855,4.179,.023,.022,0x949e9f);
    for(const u of [-2.006,2.006])part(u,2.648,1.852,.143,.397,.05,0xbec5c3);
    part(0,1.728,.59,1.262,1.296,.084,trim);
    part(0,1.736,.65,1.134,1.142,.052,0xe1e0cf);
    part(0,2.025,.69,1.1,.551,.04,0x4c554f);
    for(let i=-2;i<=2;i++)part(i*.203,2.019,.72,.021,.573,.028,0x868575);
    part(0,2.04,.724,1.11,.023,.029,trim);
    part(0,1.111,.831,1.43,.082,.634,trim);
    const covers=[0xab6d5f,0x988fa1,0x789499,0xaf985c,0x77836a,0xc0ad9d,0x995267];
    for(const side of [-1,1]){
      const u=side*1.135;
      part(u,1.269,.837,1.091,2.284,.545,cladding);
      part(u,1.758,1.118,1.026,1.258,.066,trim);
      part(u,1.742,1.157,.923,1.16,.025,0x484644);
      for(let i=0;i<5;i++){
        for(let j=0;j<4;j++){
          const x=u+(j-1.5)*.216,h=1.307+i*.219;
          part(x,h,1.174,.196,.206,.014,covers[(i*3+j*5+side+1)%7]);
          part(x,h+.056,1.185,.151,.03,.012,0xd3cfc0);
        }
      }
      glass(u,1.745,1.203,.922,1.168);
      part(u,1.126,1.148,1.076,.054,.21,trim);
      for(let i=-2;i<=2;i++)part(u+i*.199,.625,1.109,.011,.957,.027,trim);
      part(side*1.682,1.134,.08,.028,.049,2.07,trim);
      for(let i=-4;i<=4;i++)part(side*1.681,1.27,.086+i*.227,.021,2.231,.012,0x889da8);
    }
  });
}

function stationShelter({part,object}){
  const steel=0x27483a;
  object(-1.728,1.728,.58,2.535,()=>{
    // The forecourt slopes down at the northern corner of the slab.
    part(0,-.061,0,4.298,.394,1.873,0x938e82,CONCRETE);
    part(0,2.482,0,4.305,.084,1.823,0x899387);
    for(const d of [-.851,.851])part(0,2.428,d,4.292,.117,.072,0xb8b8ac);
    for(const u of [-1.873,-.624,.624,1.873]){
      part(u,1.259,-.689,.069,2.394,.074,steel);
      part(u,2.357,0,.07,.095,1.736,steel);
    }
    for(const u of [-1.873,1.873]){
      part(u,1.262,.69,.068,2.378,.069,steel);
      part(u,.53,0,.056,.787,1.374,0x24583e);
    }
    part(0,.546,-.704,3.756,.839,.053,0x24583e);
    for(let i=0;i<24;i++)part((i-11.5)*.156,1.653,-.707,.149,1.426,.046,[0x493b32,0x574839,0x514539,0x443831][(i*5+(i>>2))%4],BOARD);
    for(const y of [.943,2.3])part(0,y,-.673,3.763,.073,.068,steel);
    for(const u of [-1.27,0,1.27])part(u,.337,-.295,.074,.412,.071,steel);
    for(let j=0;j<3;j++)part(0,.537,-.465+j*.146,3.31,.071,.134,0x705543);
  });
}

export function centreStops({site,stop}){
  stop(13379,-194.61,-768.95,3.125);
  seat(site(-195.01,-770.56,-1.59),0x837f74);
  kiosk(site(-199.21,-761.61,1.56));

  // Both posts stand behind the owner's paving.
  stop(15753,-134.5,-696.95,-1.944,{short:true});
  stop(15754,-148.95,-717.45,1.27,{timetable:true});
  seat(site(-147.61,-718.45,-1.906),0x395642);

  stop(1170,469.17,-442.38,-2.889,{timetable:true});
  stationShelter(site(467.21,-440.65,-2.889));
}
