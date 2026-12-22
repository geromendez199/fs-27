"""Local integration test. Draw a real WebGL frame, then step simulation independently."""
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script('window.raf=[];window.requestAnimationFrame=f=>raf.push(f)')
    page.goto('http://localhost:3000')
    page.evaluate('''async()=>{const {renderer}=await import('./core.js');raf.splice(0).forEach(f=>f(16));renderer.getContext().finish()}''')
    page.screenshot(path='/tmp/fs-home.jpg')
    def click(label):
        page.get_by_role('button',name=label,exact=True).click(timeout=5000)
    def create(name,mode):
        click('Nueva partida')
        page.fill('[name=farm]',name)
        page.fill('[name=player]','Ana')
        page.select_option('select[name=mode]',index=mode)
        click('Deportivo')
        click('Crear partida')
    create('Las Rosas',0)
    assert page.locator('#home').is_hidden()
    page.evaluate("""async()=>{const {renderer}=await import("./core.js");raf.splice(0).forEach(f=>f(34));renderer.getContext().finish();renderer.render=()=>{}}""")
    page.screenshot(path="/tmp/fs-driving.jpg")
    page.evaluate("""async()=>{
    const {work,grow,cells}=await import('./field.js'),{rig}=await import('./vehicle.js')
    let now=34
    function run(n){while(n--)raf.splice(0).forEach(f=>f(now+=50))}
    function check(cond,msg){if(!cond)throw Error(msg)}
    const snapshot=()=>{dispatchEvent(new Event('pagehide'));return JSON.parse(localStorage['fs27-save-1']).v}
    const press=type=>dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}))
    press('keydown');run(95);press('keyup');run(40)
    let v=snapshot();check(v.load>0,'harvest')
    rig.position.set(23,0,14);run(130)
    let sold=snapshot();check(!sold.load&&sold.money>4500,'sell')
    const key=code=>dispatchEvent(new KeyboardEvent('keydown',{code,key:code.slice(-1)}))
    key('KeyQ');check(!snapshot().attached,'detach')
    key('KeyE');key('KeyV');key('Space');check(snapshot().power&&snapshot().active,'attach')
    key('Digit3');run(1);check(snapshot().camera===2,'cab')
    key('Tab');check(snapshot().camera===0,'orbit')
    key('KeyG');run(20);check(rig.position.z<14&&Math.abs(rig.position.x-23)<.01,'gps')
    key('KeyX');run(30);check(snapshot().speed===0,'park')
    key('KeyC');run(15);check(snapshot().speed>0,'cruise')
    key('KeyX');run(30)
    let c=cells[0];work(c.x,c.z,1,0);check(c.state==1,'plow')
    work(c.x,c.z,2,0);check(c.state==2,'seed')
    for(let i=3;i<=5;i++){grow(9,0,0);check(c.state==i,'grow')}
    }""")
    page.keyboard.press('Escape')
    click('Guardar partida')
    with page.expect_download() as result:
        click('Exportar JSON')
    result.value.save_as('/tmp/farm.json')
    click('Inicio')
    create('Los Pinos',1)
    click('Azul')
    page.locator('#dealer .card').last.get_by_text('Comprar').click(timeout=5000)
    click('Implementos')
    page.locator('#dealer .card').nth(1).get_by_text('Alquilar').click(timeout=5000)
    click('Campos')
    page.locator('#dealer .card').first.get_by_text('Comprar').click(timeout=5000)
    page.screenshot(path='/tmp/fs-dealer.jpg')
    click('Mis vehículos')
    click('Guardar partida')
    state=page.evaluate("JSON.parse(localStorage['fs27-save-2']).v")
    assert state['current']=='tractor' and state['land'][0] and state['assets']['plow']['rent']>0
    click('Inicio')
    click('Cargar partida')
    page.locator('input[type=file]').set_input_files('/tmp/farm.json')
    page.wait_for_function("!!localStorage['fs27-save-3']",polling=100,timeout=4000)
    page.reload()
    click('Continuar')
    assert page.locator('#farmName').text_content()=='Las Rosas'
    assert not errors,errors
    print('OK: WebGL, profile, driving, economy, dealer, export, import, continue')
    browser.close()
