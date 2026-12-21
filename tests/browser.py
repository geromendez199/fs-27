from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':900,'height':580})
 p.on('pageerror',lambda e: print('ERROR',e))
 p.on('console',lambda m:print(m.type,m.text[:600]))
 p.add_init_script('window.raf=[];window.requestAnimationFrame=f=>raf.push(f)')
 p.goto('http://localhost:3000')
 p.set_viewport_size({'width':390,'height':844})
 p.evaluate('window.dispatchEvent(new Event("resize"));raf.splice(0).forEach(f=>f(16))')
 p.evaluate('''async()=>{const {renderer}=await import('./core.js');renderer.getContext().finish()}''')
 p.screenshot(path='/tmp/mobile.jpg')
 print(p.evaluate("""async()=>{
 const {renderer}=await import('./core.js'),{work,grow,cells}=await import('./field.js'),{rig}=await import('./vehicle.js')
 renderer.render=()=>{}
 let now=16
 function run(n){while(n--)raf.splice(0).forEach(f=>f(now+=50))}
 function check(cond,msg){if(!cond)throw Error(msg)}
 const snapshot=()=>{dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage['fs27-v1']).v}
 const press=type=>dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}))
 press('keydown');run(95);press('keyup');run(40)
 let v=snapshot();check(v.load>0,'harvest')
 rig.position.set(23,0,14);run(130)
 let sold=snapshot();check(!sold.load&&sold.money>250,'sell')
 const key=code=>dispatchEvent(new KeyboardEvent('keydown',{code,key:code.slice(-1)}))
 key('KeyQ');check(!snapshot().attached,'detach')
 key('KeyE');key('KeyV');key('Space');check(snapshot().power&&snapshot().active,'attach')
 key('Digit3');run(1);check(snapshot().camera===2,'cab')
 key('Tab');check(snapshot().camera===0,'orbit')
 key('KeyG');run(20);check(rig.position.z<14&&Math.abs(rig.position.x-23)<.01,'gps')
 key('KeyP');run(30);check(snapshot().speed===0,'park')
 key('KeyC');run(15);check(snapshot().speed>0,'cruise')
 key('KeyP');run(30)
 let c=cells[0];work(c.x,c.z,1,0);check(c.state==1,'plow')
 work(c.x,c.z,2,0);check(c.state==2,'seed')
 for(let i=3;i<=5;i++){grow(9,0,0);check(c.state==i,'grow')}
 document.querySelector('#menu').click();document.querySelector('#buy').click()
 check(snapshot().capacity===900,'buy')
 return [v.load,sold.money,snapshot().capacity]
 }"""))
 p.reload()
 print(p.evaluate("raf.splice(0).forEach(f=>f(16));document.getElementById('load').textContent"))
 p.evaluate("document.getElementById('menu').click();document.getElementById('mode').value='2';document.getElementById('switch').click()")
 p.wait_for_function("localStorage['fs27-slot']==='2'",polling=100)
 p.wait_for_load_state('load')
 print(p.evaluate('''()=>{dispatchEvent(new Event('pagehide'));let v=JSON.parse(localStorage['fs27-mode-2']).v;if(v.owned||v.money!==100)throw Error('mode');return 'Mode OK'}'''))
 b.close()
