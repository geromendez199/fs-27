import {T,scene,camera,group,box,halo,pack} from "./core.js"
import {avatars} from './gameState.js'
import {altitude} from './terrain.js'
const root=group(scene),header=group(root),name=document.createElement("div"),point=new T.Vector3()
name.id="partner"
document.getElementById("hud").append(name)
const lamps=[-1,1].map(s=>halo(root,s,2.4,-2.23,1.6,0xfff0b3))
const flash=halo(root,.68,3.69,-1.5,1.6,0xff8c23)
const bar=box(header,0,0,0,4.6,.42,1,0x277347)
for(let i=-10;i<=10;i++)box(header,i*.21,-.26,0,.046,.52,.85,0xc6b478)
pack(header)
export function partner(d,latency){
 root.visible=!!d;name.hidden=true
 if(!d)return
 const x=d.walk?d.parkX:d.x,z=d.walk?d.parkZ:d.z
 root.position.set(x,altitude(x,z),z)
 root.rotation.y=d.walk?d.parkA:d.a
 header.visible=d.attached
 header.position.set(0,d.lowered?.56:1.1,d.tool?3:-3.3)
 bar.material.color.set(d.power?0x277347:0x624439)
 bar.scale.x=[4.6,3,4,9][d.tool]
 for(const l of lamps)l.visible=d.lights
 flash.visible=d.beacon&&Math.sin(performance.now()*.011)>0
 point.set(d.x,altitude(d.x,d.z)+(d.walk?2.35:4.4),d.z).project(camera)
 if(Math.abs(point.x)>.9||Math.abs(point.y)>.93||Math.abs(point.z)>1)return
 name.hidden=false
 name.style.left=(point.x+1)*50+"%"
 name.style.top=(1-point.y)*50+"%"
 name.style.setProperty("--shirt",avatars[d.avatar][1])
 const text=d.name+(latency?" · "+latency+" ms":"")
 if(name.textContent!==text)name.textContent=text
}
