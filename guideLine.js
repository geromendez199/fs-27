import {T,scene} from './core.js'
import {altitude} from './terrain.js'
const pts=new T.BufferAttribute(new Float32Array(81*3),3)
const path=new T.Line(new T.BufferGeometry().setAttribute('position',pts),new T.LineDashedMaterial({color:0xbaff83,dashSize:1,gapSize:.46,transparent:true,opacity:.85,depthTest:false,depthWrite:false}))
path.visible=false;path.frustumCulled=false;scene.add(path)
let last
export function guidanceLine(g){
 path.visible=!!g
 if(!g||last===g)return
 last=g
 for(let i=0;i<=80;i++){const x=g.x+(i-40)*Math.sin(g.a),z=g.z+(i-40)*Math.cos(g.a);pts.setXYZ(i,x,altitude(x,z)+.16,z)}
 pts.needsUpdate=true
 path.computeLineDistances()
}
