// The asphalt in front of the old station of Priekule as a road: four lanes from the building towards Raiņa iela and one
// across them. They cover the yard, so it has a name, one can jump to it from the map and the way to a goal leads over it.
// They are not in town.roads, as the axes of the airfield are not: nothing is painted or planted along them, and only a race with `lanes` takes them, see routes.js.
const W=9,FROM=5,TO=40,AT=[3.5,13,22.5,32];
/** Metres along the front of the station from its west corner, and away from it. */
const spot=(a,b)=>[425.04+a*.901+b*.434,-451.89+a*.434-b*.901];
const lane=p=>({i:-7,k:'service',w:W,real:W,name:'Stacijas laukums',ref:'',circle:false,dirt:false,bridge:false,one:false,p});
export const yardLanes=[...AT.map(a=>lane([spot(a,FROM),spot(a,TO)])),lane(AT.map(a=>spot(a,FROM)))];
/** Where the gravel lane from Baznīcas iela comes onto the yard. */
export const yardGate=[424.3,-454.73];
