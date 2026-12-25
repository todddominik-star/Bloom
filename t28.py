import time, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={'width':360,'height':780}, device_scale_factor=2); pg.set_default_timeout(240000)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8766/dist/index.html'); time.sleep(1)
    dup={'sector':2,'planets':[{'seed':11,'name':'Lumen','look':'dusk','type':'delivery','tool':'pick','landmark':False,'amount':80},{'seed':12,'name':'Nimbra','look':'dusk','type':'relic','tool':'suit','landmark':False},{'seed':13,'name':'Quill','look':'dusk','type':'help','tool':'bag','landmark':False,'critter':'Wim'},{'seed':14,'name':'Lumen','look':'teal','type':'help','tool':'axe','landmark':False,'critter':'Bo'}],'landmark':{'seed':15,'name':'Nimbra','look':'dusk','type':'relic','tool':'suit','landmark':True}}
    st={'planet':9,'seed':4711,'gen':4,'crew':[],'tools':{'pick':2,'axe':2,'bag':3,'suit':2},'skills':{},'relics':{},'plans':{'2':dup},'course':'Lumen','lmHistory':['relic','delivery'],'visited':['Orrin','Kalo','Pella']}
    pg.evaluate("localStorage.clear(); localStorage.setItem('bloom-game-v3', %s)" % json.dumps(json.dumps(st))); pg.reload(); time.sleep(2); pg.click('#go'); pg.evaluate('__bloom.step(5)')
    print('A offers', pg.evaluate("__bloom.offers().map(o=>o.name+'/'+o.type).join(' | ')"), '| landmark', pg.evaluate("__bloom.sectorPlan(2).landmark.name"), '| course', pg.evaluate("__bloom.game.course"))
    print('  blocked nodes', pg.evaluate("__bloom.nodes.filter(n=>n.blocked).length"), 'of', pg.evaluate("__bloom.nodes.length"))
    # B: two-item run updates the tray
    r=pg.evaluate("""(()=>{const B=__bloom; const rf=B.refiners[0]; rf.repaired=true; B.refreshRefiner(rf);
       for (const [m,n] of Object.entries(rf.inputs)) rf.loaded[m]=n*2; rf.outs={}; B.player.x=rf.x; B.player.z=rf.z+6; B.step(30*(rf.secs*2+2));
       return [JSON.stringify(rf.outs), rf.outSite.el.innerText.replace(/\\n/g,' '), rf.outSite.el.querySelector('.prog') ? 'bar still shown' : 'no bar']})()""")
    print('B tray', r)
    # C: unneeded machine returns leftovers
    r=pg.evaluate("""(()=>{const B=__bloom; const rf=B.refiners[0]; const m=Object.keys(rf.inputs)[0]; rf.outs={}; rf.loaded={[m]:5}; B.retired.add(rf.output); B.step(2);
       const before=B.bag[m]||0; B.player.x=rf.outX; B.player.z=rf.z; B.step(30*3); return [before, B.bag[m]||0, JSON.stringify(rf.loaded), JSON.stringify(rf.site.cost()), rf.site.el.innerText.replace(/\\n/g,' ').slice(0,90)]})()""")
    print('C leftovers', r)
    # D: rocket only at the circle
    r=pg.evaluate("""(()=>{const B=__bloom; B.rocket.done=false; B.give('fuelCell',3); B.player.x=B.P.rocket.x-2.6; B.player.z=B.P.rocket.z; B.step(60); const side=B.bag.fuelCell;
       B.player.x=B.P.rocket.x+0.75; B.player.z=B.P.rocket.z+2.35; B.step(60); return [side, B.bag.fuelCell||0, JSON.stringify(B.rocket.paid)]})()""")
    print('D rocket side/circle', r)
    print('errors', errs[:4]); b.close()
