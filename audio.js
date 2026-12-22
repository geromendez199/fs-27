import {specs} from "./vehicleCatalog.js"
let ctx,master,bass,pulse,air,cut,previous="",raised,alarm=0,bird=0,blink=0
let levels={master:1,engine:1,ambient:1}, muted=false
export const soundMap = {
  engine: { source: null, procedural: true },
  implement: { source: null, procedural: true },
  ambience: { source: null, procedural: true },
  rain: { source: null, procedural: true },
};
export function setAudioLevels(next={}) { levels={...levels,...next}; if(master) master.gain.value=muted?0:levels.master; }
export function toggleMute(){ muted=!muted; if(master) master.gain.setTargetAtTime(muted?0:levels.master,ctx.currentTime,.03); return muted; }
function voice(type,source){
 const node=source||ctx.createOscillator(),level=ctx.createGain()
 if(!source) node.type=type
 level.gain.value=0
 node.connect(level).connect(master)
 node.start()
 return (hz,gain)=>{
 const t=ctx.currentTime
 if(!source)node.frequency.setTargetAtTime(hz,t,.06)
 level.gain.setTargetAtTime(gain,t,.055)
 }
}
export function enableAudio(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 if(!ctx){
 ctx=new Audio()
 master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
 bass=voice("sine");pulse=voice("triangle")
 const noise=ctx.createBufferSource(),buf=ctx.createBuffer(1,2*ctx.sampleRate,ctx.sampleRate)
 const data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 noise.buffer=buf;noise.loop=true
 cut=ctx.createBiquadFilter();noise.connect(cut);noise.start()
 air=ctx.createGain();cut.connect(air).connect(master)
 }
 if(ctx.state!=="running")ctx.resume().catch(()=>{})
}
function note(a,b,d,g,type="sine"){
 if(!ctx)return
 const o=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime
 o.type=type;o.frequency.value=a;o.frequency.exponentialRampToValueAtTime(b,t+d)
 amp.gain.value=0;amp.gain.linearRampToValueAtTime(g,t+.015);amp.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(amp).connect(master);o.start();o.stop(t+d+.01)
}
export function horn(){note(332,330,.52,.21,"sawtooth");note(415,409,.54,.14,"triangle")}
export function engine(amount,v){
 if(!ctx)return
 const t=ctx.currentTime
 master.gain.setTargetAtTime(muted?0:(amount/100)*levels.master,t,.045)
 if(!amount||!v){previous="";return}
 const id=v.walking?"":v.current,m=specs[id],run=m&&!v.off&&v.fuel>0
 const road=["pickup","car"].includes(m?.kind)
 const cylinders=id==="ih1468"?8:id==="mf135"?3:road||m?.hp<130?4:6
 const hz=(v.rpm||800)*cylinders/120
 if(previous!==id&&id){note(36,112,.69,.16,"sawtooth");raised=v.active}
 previous=id
 if(raised!==v.active&&id)note(v.active?600:220,v.active?170:680,.59,.11,"triangle")
 raised=v.active
 const harvest=v.attached&&v.power&&v.active&&m?.kind==="combine"
 const cold=id&&v.cold>0
 bass(cold?43:hz/2,cold?.09+.08*Math.sin(23*t):run?(.17+.08*(v.effort||0))*levels.engine:0)
 pulse(cold?79:hz,cold?.05:run?((road?.052:.11)+.045*(v.effort||0))*levels.engine:0)
 cut.frequency.setTargetAtTime(harvest&&run?1850:390+140*Math.sin(t),t,.2)
 air.gain.setTargetAtTime((harvest&&run?.155:.073)*levels.ambient,t,.12)
 if(t>bird){const day=v.hour>6&&v.hour<19;note(day?1750:3650,day?2980:3730,.26,.034);bird=t+(day?4+Math.random()*6:.9)}
 if(id&&(v.stall||v.heat>103||v.battery<12)&&t>alarm){note(880,875,.28,.15);alarm=t+1.25}
 if(id&&v.beacon&&t>blink){note(1250,320,.08,.08);blink=t+.55}
}
