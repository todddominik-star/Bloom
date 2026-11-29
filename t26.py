import time, json
from playwright.sync_api import sync_playwright
def boot(pg, state=None):
    pg.goto('http://localhost:8766/dist/index.html'); time.sleep(1)
    pg.evaluate("localStorage.clear()")
    if state: pg.evaluate("localStorage.setItem('bloom-game-v3', %s)" % json.dumps(json.dumps(state)))
    pg.reload(); time.sleep(2); pg.click('#go'); pg.evaluate('__bloom.step(5)')
T=lambda pg: pg.evaluate("document.getElementById('toast').textContent")
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={'width':360,'height':780}, device_scale_factor=2); pg.set_default_timeout(240000)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    shots=0
    for i,(sd,avoid) in enumerate([(1000+31337*1,{'mats':['wood','stone','redCrystal','gold'],'look':'ember'}),(1000+31337*3,None),(1000+31337*5,None),(1000+31337*13,None),(1000+31337*2,None)]):
        st={'planet':i+1 if i<4 else 2,'seed':sd,'gen':4,'crew':[],'tools':{'pick':2,'axe':2,'bag':3,'suit':2},'skills':{},'relics':{},'avoid':avoid}
        if i==1: st['planet']=3
        if i==2: st['planet']=5
        if i==3: st['planet']=13
        boot(pg, st)
        mats=pg.evaluate("__bloom.P.materials"); print(i, pg.evaluate("__bloom.P.name"), mats, '|', T(pg)[:90])
        for m in mats:
            if m in ('slate','reed','starQuartz','basalt','sunstar','cactus','moonstone'):
                ok=pg.evaluate("(m)=>{const n=__bloom.nodes.find(n=>n.mat===m); if(!n) return false; __bloom.player.x=n.x; __bloom.player.z=n.z+3; __bloom.step(4); return true}", m)
                if ok: time.sleep(0.3); pg.screenshot(path=f'shots/n_{m}.png')
    # circle: stand on it
    pg.evaluate("__bloom.player.x=__bloom.P.rocket.x+0.75; __bloom.player.z=__bloom.P.rocket.z+2.35; __bloom.step(10)")
    print('on circle at', pg.evaluate("[+(__bloom.player.x-__bloom.P.rocket.x).toFixed(2), +(__bloom.player.z-__bloom.P.rocket.z).toFixed(2)]"), 'hold open', pg.evaluate("!document.getElementById('hold').classList.contains('gone')"))
    pg.evaluate("__bloom.player.x=__bloom.P.rocket.x-0.9; __bloom.player.z=__bloom.P.rocket.z+2.3; __bloom.step(10)")
    print('front of body, off circle: hold open', pg.evaluate("!document.getElementById('hold').classList.contains('gone')"))
    print('errors', errs[:4]); b.close()
