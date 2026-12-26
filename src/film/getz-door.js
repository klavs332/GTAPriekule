// The exterior Getz has opaque glass and no cabin. Give the camera a view in through the driver's open window.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cutPanel} from './props.js';

export function driverDoor(car){
 const body=car.group.getObjectByName('Hyundai Getz'),role=body.geometry.attributes.surface;
 const hinge=new T.Group(),front=-.74;
 hinge.position.set(-.8,0,front);car.chassis.add(hinge);
 const walls=[q=>-q[0]-.56,q=>q[1]-.204,q=>1.363-q[1],q=>q[2]-front,q=>.352-q[2]-.1*Math.max(0,q[1]-.89),
  q=>q[2]+.954-1.42*(q[1]-.9)];
 // Car body coordinates are already in metres around the chassis. 2.3 is the left side glazing (parked-body.js).
 cutPanel(body,hinge,new T.Matrix4(),walls,(y,z)=>z<-.97||z>.8||y<.15,i=>Math.abs(role.getX(i)-2.3)<.01);
 const cloth=new T.MeshPhongMaterial({color:0x303338}),rubber=new T.MeshPhongMaterial({color:0x191b1d});
 function pad(parent,x,y,z,w,h,d,m=cloth,tilt=0){
  const q=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.045),m);
  q.position.set(x,y,z);q.rotation.x=tilt;parent.add(q);return q;
 }
 // Door card, armrest and the rolled lip around the opening.
 pad(hinge,.07,.53,.54,.097,.59,1.08,rubber);
 pad(hinge,.125,.63,.54,.095,.086,.63);
 pad(hinge,.104,.846,.54,.056,.042,1.05,rubber,-.047);
 const rim=(a,b)=>{
  const d=b.clone().sub(a),center=a.clone().lerp(b,.5);
  const bar=pad(hinge,...center.toArray(),.039,.039,d.length()+.036,rubber);
  bar.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
 };
 const left=new T.Vector3(.18,1.36,.98),right=new T.Vector3(.18,1.36,.45);
 rim(new T.Vector3(.063,.87,1.045),left);rim(left,right);rim(right,new T.Vector3(.063,.85,.015));
 pad(car.chassis,0,.19,-.12,1.52,.07,2.1,rubber);
 pad(car.chassis,0,.55,-.83,1.48,.67,.45,rubber);
 pad(car.chassis,.72,.56,0,.07,.62,1.84,rubber);
 for(const side of [-1,1]){
  const x=.37*side;
  pad(car.chassis,x,.355,.05,.51,.17,.56);
  pad(car.chassis,x,.78,.34,.51,.72,.14,cloth,.14);
  pad(car.chassis,x,1.18,.39,.29,.2,.14);
 }
 const wheel=new T.Mesh(new T.TorusGeometry(.18,.018,8,32),rubber);
 wheel.position.set(-.37,.91,-.39);wheel.rotation.x=-.38;car.chassis.add(wheel);
 pad(wheel,0,0,0,.34,.049,.036,rubber);pad(wheel,0,0,0,.156,.121,.09);
 return angle=>{hinge.rotation.y=-angle};
}
