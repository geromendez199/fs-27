import {T,renderer,scene,camera} from '../core.js'
import {model} from '../fleetArt.js'
const studio=new T.Scene(),eye=new T.PerspectiveCamera(41,2,.1,80)
studio.environment=scene.environment
studio.background=new T.Color(0x233936)
const key=new T.DirectionalLight(0xffecd2,3)
key.position.set(5,8,-4)
studio.add(key,new T.HemisphereLight(0xe7f7ff,0xb6a281,1.7))
const library=new Map()
export function inspect(card,m,paint,status){
 const badge=document.createElement('span')
 badge.className='tag';badge.textContent=status
 card.prepend(badge)
 const bars=document.createElement('div');bars.className="bars"
 for(const [label,value,fraction] of [['Potencia',m.hp+' HP',m.hp/800],['Fiabilidad',m.reliability+'%',m.reliability/100],['Tracción',m.traction,m.traction==='Orugas'?1:m.traction==='4x4'?.8:.45],['Consumo',m.burn+' L/h',m.burn/110]]){
 const row=document.createElement('div'),line=document.createElement('i')
 row.textContent=label+' · '+value
 line.style.setProperty('--n',Math.min(100,100*fraction)+'%')
 row.append(line);bars.append(row)
 }
 const button=document.createElement('button')
 button.textContent='Vista 3D'
 card.append(bars,button)
 button.onclick=()=>{
 if(card.querySelector('canvas')){card.querySelector('canvas').remove();button.textContent='Vista 3D';return}
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=320;canvas.className='displayModel'
 canvas.setAttribute('aria-label',m.model+' · Arrastrá para girar')
 bars.before(canvas);button.textContent="Ocultar vista"
 let angle=.78,queued=false
 function draw(){
 queued=false
 if(!canvas.isConnected||!canvas.closest('dialog[open]'))return
 if(!library.has(m.id))library.set(m.id,model(m.id,true))
 const o=library.get(m.id)
 studio.add(o.g)
 o.update({paint:paint||m.paint,dirt:0},0,false)
 const k=o.g.scale.x
 eye.position.set(Math.sin(angle)*8*k,4.25*k,-Math.cos(angle)*8*k)
 eye.lookAt(0,1.58*k,0)
 const src=renderer.domElement,w=Math.floor(Math.min(src.width,2*src.height,640)/2)*2
 const d=renderer.getPixelRatio()
 renderer.setViewport(0,0,w/d,w/2/d)
 renderer.render(studio,eye)
 canvas.getContext('2d').drawImage(src,0,src.height-w/2,w,w/2,0,0,640,320)
 studio.remove(o.g)
 renderer.setViewport(0,0,src.width/d,src.height/d)
 renderer.render(scene,camera)
 }
 let x
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.018;x=e.clientX;if(!queued){queued=true;requestAnimationFrame(draw)}}}
 draw()
 canvas.scrollIntoView({block:'nearest'})
 }
}
