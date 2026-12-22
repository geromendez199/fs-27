import {T,mesh,group,box,cylinder,mat,contact,halo,grain} from './core.js'
const black=0x242829,aluminium=mat(0xb5c5c7,.23,.7),seat=mat(0x383f42,.96,0,{map:grain})
const arch=new T.CylinderGeometry(1,1,.67,24,1,true,-1.24,2.48).rotateZ(Math.PI/2).rotateX(-Math.PI/2)
const rim=new T.TorusGeometry(.215,.027,7,24)
export function interior(parent,y,z){
 const seatGroup=group(parent,0,y,z)
 box(seatGroup,0,-.4,0,.64,.14,.56,seat)
 box(seatGroup,0,-.1,.28,.64,.67,.13,seat).rotation.x=.12
 const wheel=mesh(seatGroup,rim,black,0,.04,-.47)
 wheel.rotation.x=-.65
 cylinder(seatGroup,0,-.17,-.53,.043,.45,aluminium).rotation.x=.32
 box(seatGroup,.49,-.1,-.45,.33,.23,.09,black).rotation.y=-.36
 box(seatGroup,.49,-.1,-.39,.24,.14,.02,0x79c5c0).rotation.y=-.36
}
export function trim(g,deck,cab,m,paint,road){
 const tractor=m.kind==="tractor",high=road?1.49:2.42
 interior(cab,road?1.33:2.28,0)
 const flash=halo(cab,.65,road?2.1:3.29,0,1.25,0xff9b19)
 contact(g,0,0,5.1,7)
 for(const s of [-1,1]){
 box(cab,s*.97,high+.23,-.49,.64,.046,.053,black)
 box(cab,s*1.25,high+.13,-.49,.21,road?.14:.36,.08,black)
 box(cab,s*1.25,high+.13,-.44,.17,road?.1:.31,.02,aluminium)
 if(!road){
 for(let k=0;k<3;k++)box(deck,s*1.01,.54+.25*k,-.31,.45,.055,.54,aluminium)
 box(deck,s*1.22,1.3,-.58,.045,1.58,.045,black)
 box(deck,s*.48,.7,2.28,.1,.1,1.42,black).rotation.x=.32
 box(deck,s*.34,1.05,2.15,.08,.11,1.11,aluminium).rotation.y=-s*.49
 box(cab,s*.59,3.05,-.91,.37,.083,.055,0xfff4da)
 }
 if(m.traction!=="Orugas")for(const f of [-1,1]){
 const r=road?(m.id==="raptor"?.5:m.id==="yaris"?.33:.43):tractor?(f===1?.94:.68):.84
 const shell=mesh(g,arch,paint,s*(road?.94:1.14),r,f*(m.id==="yaris"?1.21:1.42))
 shell.scale.set(road?.62:1,r+.13,r+.13)
 }
 }
 if(tractor){
 const nose=box(deck,0,2.11,-1.27,1.32,.21,2.07,paint)
 nose.rotation.x=m.id==="fendt"?-.15:-.056
 for(const s of [-1,1])box(deck,s*.685,1.85,-1.32,.045,.105,1.85,m.id==="jd8r"?0xfbd038:0xe7e8dc)
 cylinder(deck,.64,3.18,-.7,.091,.4,black).rotation.x=-.39
 }
 return flash
}
