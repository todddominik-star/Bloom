import time, json
from playwright.sync_api import sync_playwright
T=lambda pg: pg.evaluate("document.getElementById('toast').textContent")
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={'width':360,'height':780}, device_scale_factor=2); pg.set_default_timeout(240000)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8766/dist/index.html'); time.sleep(1); pg.evaluate("localStorage.clear()"); pg.reload(); time.sleep(2); pg.click('#go'); pg.evaluate('__bloom.step(5)')
    ofs=lambda: pg.evaluate("__bloom.offers().map(o=>[o.name,o.type,o.tool,o.mat||'',o.landmark?'LM':''].join('/')).join(' | ')")
    for hop in range(6):
        print(f'planet {pg.evaluate("__bloom.game.planet")} {pg.evaluate("__bloom.P.name")} mats={pg.evaluate("__bloom.P.materials.join(\",\")")} course={pg.evaluate("__bloom.game.course")}')
        print('   offers:', ofs())
        if hop==0:
            pg.evaluate("__bloom.openGalaxy(false)"); time.sleep(0.4); pg.screenshot(path='shots/v20_gal0.png'); pg.evaluate("document.getElementById('galclose').click()")
        if hop==3:
            pg.evaluate("__bloom.openGalaxy(true)"); time.sleep(0.4); pg.screenshot(path='shots/v20_gal3.png')
        target=pg.evaluate("__bloom.offers()[__bloom.offers().length-1].name")
        pg.evaluate("__bloom.flyTo(__bloom.offers().length-1)"); time.sleep(3); pg.wait_for_function('window.__bloom && __bloom.P'); time.sleep(3.5)
        landed=pg.evaluate("__bloom.P.name"); print('   flew to', target, '-> landed', landed, 'OK' if landed==target else 'MISMATCH', '| toast:', T(pg)[:60])
    print('lmHistory', pg.evaluate("JSON.stringify(__bloom.game.lmHistory)"))
    pg.evaluate("__bloom.openMap()"); time.sleep(0.3); print('legend', pg.evaluate("document.querySelector('.maplegend').innerText.replace(/\\n/g,' ')"))
    print('errors', errs[:4]); b.close()
