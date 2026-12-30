// Where the lamps are on the model of each car, in metres: [distance from the centre line, height, distance from
// the origin], on the glass itself. Halos, beams on the road and glints in the wet all start here.
// Measured by tools/lamp_places.js from what lights up. `stop` is the middle of what lights up for the brakes.
const place=(head,tail,stop=tail)=>({head,tail,stop});
const places={
 fabia:place([.521,.647,1.937],[.646,.746,1.83],[.626,.860,1.833]),
 vespa:place([0,.944,.456],[0,.448,.906]),
 vespa70:place([0,.944,.456],[0,.448,.906]),
 gc8:place([.5,.609,1.971],[.539,.746,2.061]),
 gsx:place([.489,.588,2.01],[.487,.789,1.91]),
 c5:place([.62,.512,2.06],[.54,.743,2.151]),
 golf:place([.624,.688,1.936],[.631,.749,1.871],[.614,.878,1.859]), // the tail bulb is below the smoked band, the stop bulb above
 zigulis:place([.567,.679,1.752],[.43,.67,2.20],[.43,.67,2.20]),
 twingo:place([.500,.675,1.66],[.640,.70,1.50],[.640,.70,1.50]),
 golf3:place([.506,.644,1.918],[.681,.789,1.825],[.568,.789,1.85]),
 bora:place([.549,.597,1.937],[.599,.751,2.094],[.607,.703,2.093]),
 passat:place([.62,.668,2.037],[.626,.799,2.203],[.627,.791,2.203]),
 b6:place([.648,.675,2.012],[.573,.88,2.283],[.637,.871,2.262]),
 civic:place([.506,.575,1.893],[.568,.766,1.833],[.569,.739,1.835]),
 getz:place([.493,.63,1.868],[.661,.734,1.804]),
 a4:place([.556,.682,2.018],[.669,.84,2.112]),
 s4:place([.535,.661,2.091],[.654,.668,2.113],[.615,.84,2.102]),
 audi80:place([.55,.657,2.115],[.558,.742,2.21],[.557,.741,2.211]),
 tt:place([.632,.665,1.86],[.602,.754,1.743],[.636,.75,1.721]),
 superb:place([.589,.712,2.192],[.649,.871,2.43],[.688,.879,2.407]),
 bmw:place([.585,.621,1.852],[.542,.747,2.197],[.608,.873,2.199]),
 e46t:place([.592,.649,1.906],[.627,.751,2.19],[.666,.753,2.184]),
 e36:place([.583,.599,1.908],[.638,.725,2.176],[.618,.725,2.182]),
 e39:place([.635,.596,2.08],[.644,.763,2.351],[.598,.761,2.359]),
 e90:place([.598,.641,1.926],[.571,.842,2.219],[.598,.78,2.215]),
 e91:place([.608,.647,1.93],[.592,.792,2.231],[.67,.767,2.205]),
 m4:place([.687,.636,1.935],[.595,.84,2.276],[.583,.846,2.279]),
 m5e60:place([.643,.681,2.054],[.627,.826,2.355],[.595,.828,2.377]),
 g63:place([.634,.924,2.116],[.712,.764,2.192],[.7,.736,2.206]),
 xc60:place([.756,.817,2.163],[.759,1.23,1.985],[.757,1.235,1.982]),
 cls500:place([.695,.59,2.141],[.618,.788,2.305],[.627,.784,2.299]),
 t5:place([.771,.956,2.377],[.675,.519,2.981]),
 t5vp:place([.771,.956,2.377],[.848,.925,2.542])
};
places.golf3t=places.golf3;places.e91d=place([.613,.641,1.926],[.597,.78,2.234],[.69,.781,2.184]);places.audi80r=places.audi80; // the rally car carries covers where the lamps of the 80 are
const PLAIN=place([.6,.66,2.15],[.62,.80,2.2]);
export const lampPlaces=kind=>places[kind]??PLAIN;
/** Every car with places of its own. */
export const placed=Object.keys(places);
