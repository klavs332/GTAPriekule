// The calls and messages of Marta, spoken. Recorded once with ElevenLabs (model eleven_v4) as mono MP3, the same
// native Latvian voice as in tour-voices.js. The file is named after the id of its message in marta.js.
import nauda from './marta-voices/nauda.mp3';
import uzlabot from './marta-voices/uzlabot.mp3';
import pirkt from './marta-voices/pirkt.mp3';
import bosi from './marta-voices/bosi.mp3';
import degviela from './marta-voices/degviela.mp3';
import garazas from './marta-voices/garazas.mp3';
import remonts from './marta-voices/remonts.mp3';
import policija from './marta-voices/policija.mp3';
import ziema from './marta-voices/ziema.mp3';

/** The recording of a message by its id: the bytes of an MP3. */
export const spokenMessages=new Map(Object.entries({nauda,uzlabot,pirkt,bosi,degviela,garazas,remonts,policija,ziema}));

/** Seconds it takes. The files are 48 kb/s, so a second is 6000 bytes. */
export const messageLasts=id=>spokenMessages.get(id).length/6000;
