/** `make` that works only the first time for each `key`. So the start page can do it ahead, see ahead.js, and the town finds it done. */
export const once=make=>{const made=new Map();return key=>{if(!made.has(key))made.set(key,make(key));return made.get(key)}};
