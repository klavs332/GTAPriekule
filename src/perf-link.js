// Who sees the switch of the performance record, see perf-panel.js. The start page asks as well, so nothing else of the game may be imported here.
/** 'ja' or 'nav' when the address says so, wherever in it, otherwise ''. */
export const askedLog=href=>{const m=/[?&#]zurnals(=nav)?(?=$|[&#=?])/.exec(String(href));return m?m[1]?'nav':'ja':''};
/** 'ja' shows the switch, 'sāk' also starts the record with the drive, once. */
export const logs=value=>value==='ja'||value==='sāk';
