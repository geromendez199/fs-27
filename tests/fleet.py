from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':810,'height':550})
    errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.on('console',lambda m:errs.append(m.text[:250]) if m.type=='error' else None)
    p.add_init_script('window.raf=[];window.requestAnimationFrame=f=>raf.push(f)')
    p.goto('http://localhost:3000')
    def click(name):
        p.get_by_role('button',name=name,exact=True).click(timeout=5000)
    click('Nueva partida')
    p.fill('[name=farm]','Campo Sur')
    p.fill('[name=player]','Ana')
    p.select_option('[name=mode]',index=3)
    click('Crear partida')
    p.keyboard.press('p')
    click('Tractores')
    card=p.locator('#dealer .card').filter(has_text='Quadtrac')
    card.get_by_text('Vista 3D').click(timeout=15000)
    card.locator('canvas').screenshot(path='/tmp/showroom.jpg',timeout=30000)
    card.get_by_text('Comprar').click(timeout=5000)
    click('Especializados')
    p.locator('#dealer .card').filter(has_text='ExactEmerge').get_by_text('Comprar').click(timeout=5000)
    click('×')
    p.evaluate('''async()=>{const {renderer}=await import('./core.js');raf.splice(0).forEach(f=>f(50));renderer.getContext().finish();renderer.render=()=>{}}''')
    p.screenshot(path='/tmp/quad.jpg')
    print(p.evaluate("""async()=>{
      const {transfer,mix,perform}=await import('./harvest.js'),{cells}=await import('./field.js'),{machine,newFarm}=await import('./gameState.js')
      const v=newFarm({player:'A',farm:'B',avatar:1},3)
      v.bags=[];v.bales=[]
      const p={x:0,z:10}
      function check(x,msg){if(!x)throw Error(msg)}
      v.fleet.pauny={...machine('pauny'),attached:true,tool:7,position:[2,0,10],capacity:14000}
      v.load=400;transfer(v,p,2);check(v.fleet.pauny.load===400,'cart')
      v.current='mtz';v.tool=9;transfer(v,p,2);check(v.bags[0][3]===400,'bag')
      v.fleet.truck={...machine('truck'),position:[2,0,11]}
      v.tool=11;transfer(v,p,2);check(!v.bags.length&&v.fleet.truck.load===400,'extract')
      v.tool=13;cells.find(c=>c.x===1&&c.z===13).state=0;perform(v,p,0)
      v.goods.silage=20;v.stock[0]=10;mix(v,p);check(v.goods.feed===60,'TMR')
      return 'Cart → bag → truck, bale → TMR OK'
    }"""))
    p.keyboard.press('z')
    p.evaluate('raf.splice(0).forEach(f=>f(100));dispatchEvent(new Event("pagehide"))')
    data=p.evaluate('JSON.parse(localStorage["fs27-save-1"]).v')
    assert data['walking'] and data['current']=='quad' and data['tool']==6
    p.keyboard.press('z')
    p.evaluate('raf.splice(0).forEach(f=>f(200));dispatchEvent(new Event("pagehide"))')
    assert not p.evaluate('JSON.parse(localStorage["fs27-save-1"]).v.walking')
    assert not errs,errs
    print('WebGL Quadtrac, walking OK')
    b.close()
