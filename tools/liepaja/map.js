// © OpenStreetMap contributors, ODbL 1.0, via Protomaps. See README.md.
// Metres along the long shop window (+x towards Kungu iela) and across the road.
export const kurzeme=[[32.8,-19],[35.2,-19.1],[35.3,-1.5],[23.4,-1.4],[23.3,0],[-23.3,0],[-23.2,-12.3],[-26.8,-12.2],[-26.7,-25.9],[-25.4,-25.9],[-25.3,-38],[-4.6,-38],[-4.3,-36.5],[-1.7,-36.4],[-1.6,-38],[32.2,-35.3]];
export const square=[[-145.2,-9.6],[-61.1,-55.9],[-55,-58.9],[-50.4,-55.2],[-46.1,-55.1],[-42.4,-12.7],[-48.7,-11.1],[-54,-7.1],[-57.4,-.6],[-141.3,3.7],[-146.4,2.5],[-149.5,-4.1]];
export const centre=[[-143.7,12.7],[-55.1,7.8],[26.2,8.4],[29.8,8.9],[51.8,15.8],[73.5,26],[179.1,75.6],[187,76.7]];
export const rails=[
 [[-138.2,19.7],[-131.9,20.6],[-29.2,18.7],[29,18.7],[37.6,20.4],[42.8,22.4],[91.7,43.5],[187.3,90.5]],
 [[-137.9,18],[-131.5,18.8],[-55.1,16.1],[23.4,16.1],[34.3,17.1],[43.5,19.8],[92.7,40.8],[181.4,84.5]]
];

// Cubic Hermite segments keep the heading continuous as the driver turns.
export function roadAt(x){
 const slope=(i,j)=>(centre[j][1]-centre[i][1])/(centre[j][0]-centre[i][0]);
 let i=0;
 while(i<centre.length-2&&x>centre[i+1][0])i++;
 const [a,y]=centre[i],[b,z]=centre[i+1],t=(x-a)/(b-a);
 const left=slope(Math.max(0,i-1),i+1),right=slope(i,Math.min(i+2,centre.length-1));
 return y+(z-y)*t*t*(3-2*t)+(b-a)*t*(1-t)*((1-t)*left-t*right);
}
export const roadAngle=x=>Math.atan((roadAt(x+.05)-roadAt(x-.05))/.1);
