// The disk page calls dati() synchronously from game imports. Install the
// decoder before those imports run, outside the small start page bundle.
import {inflateSync} from 'three/examples/jsm/libs/fflate.module.js';
globalThis.inflatePart=inflateSync;
