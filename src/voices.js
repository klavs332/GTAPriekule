// The lines of the story, spoken. Recorded once with ElevenLabs (model eleven_v4) as mono MP3, no key and
// no request in the game. The voices: Gatis is Callum, the player Markus, Vija from the shop Lily.
// A changed line in story.js needs a new recording: the file is named after its scene and number there.
import {talk} from './story.js';
import start1 from './voices/start1.mp3';
import start2 from './voices/start2.mp3';
import start3 from './voices/start3.mp3';
import ditch1 from './voices/ditch1.mp3';
import ditch2 from './voices/ditch2.mp3';
import ditch3 from './voices/ditch3.mp3';
import ditch4 from './voices/ditch4.mp3';
import van1 from './voices/van1.mp3';
import pay1 from './voices/pay1.mp3';
import pay2 from './voices/pay2.mp3';
import pay3 from './voices/pay3.mp3';
import pay4 from './voices/pay4.mp3';
import mine1 from './voices/mine1.mp3';
import mine2 from './voices/mine2.mp3';
const files={start1,start2,start3,ditch1,ditch2,ditch3,ditch4,van1,pay1,pay2,pay3,pay4,mine1,mine2};

/** The recording of a line of `talk`: the bytes of an MP3. */
export const spoken=new Map(Object.entries(talk).flatMap(([scene,list])=>list.map((line,i)=>[line,files[scene+(i+1)]])));
