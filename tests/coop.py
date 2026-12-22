"""Two real game tabs, local signaling stub, BroadcastChannel transport."""
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    context = browser.new_context(viewport={'width':540,'height':560})
    errors=[]
    def join(owner,name):
        page=context.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script('window.raf=[];window.requestAnimationFrame=f=>raf.push(f)')
        page.goto("http://localhost:3000/")
        page.evaluate("""async owner=>{
          const {renderer}=await import('./core.js')
          renderer.render=()=>{}
          window.Peer=class{
            constructor(){this.handlers={};setTimeout(()=>owner?this.handlers.open():this.handlers.error({type:'unavailable-id'}),30)}
            on(k,f){this.handlers[k]=f}
            destroy(){}
          }
          let time=500
          window.frame=()=>raf.splice(0).forEach(f=>f(time+=80))
        }""",owner)
        page.get_by_text('Cooperativo · 2 jugadores').click()
        page.get_by_placeholder('Nombre público (opcional)').fill(name)
        page.locator('.rooms button').first.click()
        return page

    a=join(True,'Luna')
    a.locator('#hud header').wait_for(state='visible')
    b=join(False,'Nico')
    b.locator('#hud header').wait_for(state='visible')
    c=join(False,'Sol')
    c.get_by_text('Mapa completo',exact=False).wait_for(timeout=5000)
    b.keyboard.press('l')
    b.keyboard.press('k')
    b.keyboard.press('g')
    for i in range(9):
        for p in (a,b):
            p.evaluate('frame()')
            p.wait_for_timeout(25)
    assert 'ms' in a.locator('#farmName').text_content(),errors
    assert b.locator('#beacon').evaluate("e=>e.classList.contains('on')")
    b.evaluate('dispatchEvent(new Event("pagehide"))')
    a.wait_for_function("document.querySelector('#roomInfo').textContent.includes('1/2')",polling=100)
    c.locator('.rooms button').first.click()
    c.locator('#hud header').wait_for(state='visible')
    assert not errors,errors
    print('OK: local host, guest, room limit, latency, beacon, rejoin')
    browser.close()
