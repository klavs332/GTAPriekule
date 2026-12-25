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
    [126,21],[129,28],[129,45],[131.5,51],[134.5,59],[135.5,66]]),
  // The road cuts across the northeastern edge of the apron.
  outline([[117,69],[117,89],[110,98],[116,102],[191,102],[209,105],
    [211,100],[211,69],[208.5,64],[204.5,58.5],[199,55],[191,55],[181,57.5],[174,64],[168,69]]),
  // The weathered strip on the far side of the road ends at the ditch.
  outline([[162,100],[168,109],[180,168],[200,168],[192,112],[192,100]]),
  // Bulges where the drawn drift track runs wide. Only in the game: on both sides of the runway
  // and along the road.
  outline([[60,-21],[64,-23.2],[72,-24.8],[85,-24.8],[90,-23],[92,-21]]),
  outline([[81,21],[87,27],[93,31.3],[103,33.4],[121,33.4],[128,30.4],[133,25],[137,21]]),
  outline([[126,-21],[128.5,-26],[134,-31],[143,-35],[159,-38.4],[187,-38.4],[197,-32.5],[204,-24.5],[207,-21]]),
  outline([[114,100],[122,104.5],[128,109.5],[152,109.5],[163,105],[163,100]])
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
