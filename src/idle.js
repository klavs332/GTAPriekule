/** Work that no frame has to wait for: it comes between two frames, after `timeout` milliseconds at the latest.
 *  Safari does not tell when it is idle, there a timer comes after the frame. */
export const idle=(work,timeout=2000)=>globalThis.requestIdleCallback?requestIdleCallback(work,{timeout}):setTimeout(work,16);
