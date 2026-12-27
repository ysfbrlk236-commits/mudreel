# açılış filmi. film2.py deneme|tam sahne,sahne
import asyncio,sys,base64,time,os
from playwright.async_api import async_playwright
TAM=sys.argv[1]=='tam';FPS=60;AD=sys.argv[2].split(',');G=(1280,720) if TAM else (800,450)
async def main():
  os.makedirs('/tmp/uf',exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=await (await b.new_context(viewport={'width':G[0],'height':G[1]})).new_page();g.set_default_timeout(600000);g.on('pageerror',lambda e:print('ERR',str(e)[:400],(e.stack or '')[:300]))
    await g.add_init_script("window.__test=1;localStorage.setItem('cor.ders','9')");await g.goto('file://'+__import__('os').path.abspath('dist/uccek.html'));await g.wait_for_function('window.COR&&document.body.classList.contains("ready")')
    await g.evaluate(open('film2.js',encoding='utf8').read())
    # motor sahnesinin ilk kamera duruşu
    AC=await g.evaluate("""async()=>{window.__acilis=1;document.getElementById('new').click();for(let i=0;i<60;i++){COR.tick(1/60)}const c=COR.cam,d=new COR.THREE.Vector3();c.updateMatrixWorld();c.getWorldDirection(d);return window.AC0={p:c.position.toArray(),d:d.toArray(),f:c.fov,q:c.quaternion.toArray()}}""");print('AC',AC)
    AD.sort(key=lambda a:a!='son')
    for ad in AD:
      L,su,bi=await g.evaluate("a=>kur(a)",ad);print(ad,round(L),su,bi,flush=True);await g.evaluate("(()=>{KARE(0,40);KARE(0,20)})()")
      n=int((1.75 if ad=='deg' and TAM else su)*FPS);K=range(n) if TAM else [int(n*f) for f in (0,.2,.4,.6,.8,.97)];t0=time.time()
      for k in K:
        d=await g.evaluate("([t,n])=>KARE(t,n)",[k/FPS,1 if TAM else 12]);open(f'/tmp/uf/{ad}_{k:04d}.jpg' if TAM else f'/tmp/uf/d_{ad}_{list(K).index(k)}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
      print(ad,len(K),'kare',round(time.time()-t0,1),flush=True)
    await b.close()
asyncio.run(main())
