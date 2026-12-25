// The lines of the story, spoken. Recorded once with ElevenLabs (model eleven_v4) as mono MP3, no key and
// no request in the game, but start1 is Gatis himself. The voices: Gatis is Callum, Tomass Will (here through a phone), Vija from the shop Lily.
// A changed line in story.js needs a new recording: the file is named after its scene and number there.
import {talk} from './story.js';
import start1 from './voices/start1.mp3';
import ditch1 from './voices/ditch1.mp3';
import ditch2 from './voices/ditch2.mp3';
import van1 from './voices/van1.mp3';
import pay1 from './voices/pay1.mp3';
import pay2 from './voices/pay2.mp3';
import mine1 from './voices/mine1.mp3';
const files={start1,ditch1,ditch2,van1,pay1,pay2,mine1};

/** The recording of a line of `talk`: the bytes of an MP3. */
export const spoken=new Map(Object.entries(talk).flatMap(([scene,list])=>list.map((line,i)=>[line,files[scene+(i+1)]])));
