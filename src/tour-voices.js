// The lines of the guide, spoken. Recorded once with ElevenLabs (model eleven_v4) as mono MP3, no key and
// no request in the game. The voice is Jessica of ElevenLabs, chosen by Klavs; she plays Marta.
// A changed line in tour.js needs a new recording: the file is named after the id of its line there.
import race from './tour-voices/race.mp3';
import van from './tour-voices/van.mp3';
import hello from './tour-voices/hello.mp3';
import gas from './tour-voices/gas.mp3';
import brake from './tour-voices/brake.mp3';
import camera from './tour-voices/camera.mp3';
import map from './tour-voices/map.mp3';
import garages from './tour-voices/garages.mp3';
import turbo from './tour-voices/turbo.mp3';
import parts from './tour-voices/parts.mp3';
import fuel from './tour-voices/fuel.mp3';
import gatis from './tour-voices/gatis.mp3';
import lots from './tour-voices/lots.mp3';
import mapEnd from './tour-voices/mapEnd.mp3';
import career from './tour-voices/career.mp3';
import next from './tour-voices/next.mp3';
import bosses from './tour-voices/bosses.mp3';
import races from './tour-voices/races.mp3';
import shops from './tour-voices/shops.mp3';
import careerEnd from './tour-voices/careerEnd.mp3';
import gogatis from './tour-voices/gogatis.mp3';
import goturbo from './tour-voices/goturbo.mp3';
import shop from './tour-voices/shop.mp3';
import missions from './tour-voices/missions.mp3';
import cars from './tour-voices/cars.mp3';
import end from './tour-voices/end.mp3';

/** The recording of a line of `lines` by its id: the bytes of an MP3. */
export const spokenTour=new Map(Object.entries({race,van,hello,gas,brake,camera,map,garages,turbo,parts,fuel,gatis,lots,mapEnd,career,next,bosses,races,shops,careerEnd,gogatis,goturbo,shop,missions,cars,end}));

/** Seconds a line takes, with the pause after it. The files are 48 kb/s, so a second is 6000 bytes. */
export const lasts=id=>spokenTour.get(id).length/6000+.5;
