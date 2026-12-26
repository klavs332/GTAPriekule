// Every acted scene. tools/aina.mjs adds a new one here; film_test.mjs checks each of them.
import * as scene00 from './scene00.js';
import * as scene01 from './scene01.js';
import * as scene02 from './scene02.js';
import * as scene03 from './scene03.js';

export const all=Object.fromEntries([scene00,scene01,scene02,scene03].map(s=>[s.id,s]));
