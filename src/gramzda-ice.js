// Gramzdas karjers. Each cubic continues in the direction in which the previous
// one ended. The long southern sweep carries the grid, facing west.
export const iceWidth=20,PACKED_ICE=5;
const start=[1350,4250],bends=[
 [[1284,4226],[1245,4215],[1195,4204]],
 [[1150,4194.1],[1138,4167],[1151,4113]],
 [[1161,4071],[1175,4041],[1205,4041]],
 [[1247,4041],[1247,4108],[1280,4155]],
 [[1322.1,4207],[1340,4206],[1392,4182]],
 [[1441.4,4159.2],[1475,4186],[1476,4232]],
 [[1476.9,4274],[1452,4287],[1418,4275]],
 [[1398,4268],[1372,4258],start]
];
export const iceLoop=[start];
for(const [[a,b],[c,d],end] of bends){
 const [x,z]=iceLoop.at(-1),[e,f]=end;
 for(let i=1;i<48;i++){
  const t=i/48,s=1-t;
  iceLoop.push([x*s**3+3*a*t*s*s+3*c*t*t*s+e*t**3,z*s**3+3*b*t*s*s+3*d*t*t*s+f*t**3]);
 }
 iceLoop.push(end); // lapOf recognises the shared point at the seam
}
