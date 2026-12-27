// Install before the game's data imports. Only a self-contained page needs to inflate data in the browser.
import {inflateSync} from 'three/examples/jsm/libs/fflate.module.js';
globalThis.inflatePart=inflateSync;
