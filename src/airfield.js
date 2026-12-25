// Priekule, traced from the 2016–2018 LĢIA orthophoto in data/materials.
// One pixel per metre, with the upper left corner at (-1500, -2500).
export const runway=[[-743,968],[-442.5,1232]];
// In reality 30 m. The drift tracks need more room, so in the game it is wider.
export const runwayWidth=44;
const [[x,z],[endX,endZ]]=runway;
export const runwayLength=Math.hypot(endX-x,endZ-z);
const dx=(endX-x)/runwayLength,dz=(endZ-z)/runwayLength;

// From the northwestern end, positive offsets face the hangar and apron.
export function runwayPoint(d,t=0){
  return [x+dx*d+dz*t,z+dz*d-dx*t];
}

const outline=points=>points.map(([d,t])=>runwayPoint(d,t));
const half=runwayWidth/2;
export const airfieldPads=[
  outline([[0,half],[runwayLength,half],[runwayLength,-half],[0,-half]]),
  // The taxiway flares at the runway and more broadly at the apron. In reality it is 8 m wide.
  outline([[132,70],[176,70],[169,66],[164,58],[164,30],[166,25],[172,21],
    [127,21],[130.8,28],[130.8,45],[133.5,50],[136.5,58],[137,66]]),
  // The road cuts across the northeastern edge of the apron.
  outline([[117,69],[117,89],[110,98],[116,102],[191,102],[209,105],
    [211,100],[211,86],[208.5,74],[205,66],[201,62.2],[186,62.2],[172,66],[168,69]]),
  // The weathered strip on the far side of the road ends at the ditch.
  outline([[162,100],[168,109],[180,168],[200,168],[192,112],[192,100]]),
  // A bulge beside the runway where a drift track runs wide. Only in the game.
  outline([[194,-21],[203,-25],[211,-27.2],[225,-27.2],[232,-25],[239,-21]])
];

// From the centre of OSM way 170649899 to the runway centreline.
export const taxiPath=outline([[155,100.29],[155,69],[155,15],[155,0]]);

// Navigation and resets follow these axes. They do not form part of the
// public street network used for generating traffic, races or road paint.
const name='Priekules lidlauks';
export const airfieldAxes=[
  [runway,runwayWidth],
  [taxiPath,18],
  [outline([[121,84],[204,84]]),8],
  [outline([[179,84],[179,102],[190,163]]),7]
].map(([p,w],i)=>({i:-2-i,p,w,k:'airfield',name,dirt:false,one:false,ref:''}));

const [midX,midZ]=runwayPoint(runwayLength/2);
export const airfieldStart={
  name,x:midX,z:midZ,start:runwayPoint(runwayLength-16),dir:Math.atan2(-dx,dz)
};
