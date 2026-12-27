# açılış uçuşunu oyunun kendi sahnelerinden kare kare çeker. ucus.py deneme | tam
import asyncio,sys,base64,time
from playwright.async_api import async_playwright
TAM=sys.argv[1]=='tam'; FPS=60; RS=[int(a) for a in sys.argv[2].split(',')] if len(sys.argv)>2 else [3,2,1,0]
SH=[('sin',3,'gunbatimi',3.5,0),('dag',3,'safak',2.6,0),('kap',2,'gunbatimi',2.7,5),('kar',1,'gunduz',2.7,5),('tur',0,'gunbatimi',2.6,1)]
JS="""([ad,vi,sure])=>{const T=COR.T,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),sm=(a,b,t)=>{t=cl((t-a)/(b-a),0,1);return t*t*(3-2*t)},mx=(a,b,t)=>a+(b-a)*t,H=(x,z)=>T.heightAt(cl(x,-500,500),cl(z,-500,500));
 if(ad==='sin'){const O=COR.jobs.SN,a=O.cam,b=O.perdeP,l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,y0=O.orta;window.YOLC=t=>{const u=t/sure,e=sm(0,1,u),f=mx(-4,l+34,Math.pow(e,1.5)),y=y0-1.5+sm(.18,.72,u)*17+sm(.6,1,u)*6;const ly=mx(y0+.5,y0+20,sm(.22,.85,u));return [a[0]+dx*f,y,a[1]+dz*f,a[0]+dx*(f+46),ly,a[1]+dz*(f+46),mx(50,58,e)]};return [O.y,O.orta,l]}
 const v=T.VISTAS[vi],p=T.pointAt(v.s),yw=v.yaw,V={dag:34,kap:26,kar:30,tur:30}[ad],h={dag:15,kap:12,kar:13,tur:12}[ad],N=60,S=[],sx=Math.sin(yw),cz=Math.cos(yw),b0=-V*sure*.45;for(let i=0;i<=N;i++){const d=b0+V*sure*i/N;let m=0;for(let k=-3;k<=5;k++)m=Math.max(m,H(p.x+sx*(d+k*7),p.z+cz*(d+k*7)));S.push(m)}for(let q=0;q<60;q++)for(let i=1;i<N;i++)S[i]=(S[i-1]+2*S[i]+S[i+1])/4;
 const dn={dag:-.10,kap:.12,kar:-.10,tur:.10}[ad];window.YOLC=t=>{const u=t/sure,i=cl(u*N,0,N-.001),k=i|0,y=mx(S[k],S[k+1],i-k)+h,d=b0+V*t,a=yw+dn*(u-.5)*2,x=p.x+sx*d,z=p.z+cz*d;return [x,y,z,x+Math.sin(a)*60,y-7,z+Math.cos(a)*60,56]};return [v.s,yw]}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    cx=await b.new_context(viewport={'width':1280,'height':720});g=await cx.new_page();g.set_default_timeout(600000);g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    await g.add_init_script("window.__test=1;localStorage.setItem('cor.ders','9')");await g.goto('file://'+__import__('os').path.abspath('dist/uccek.html'));await g.wait_for_function('window.COR&&document.body.classList.contains("ready")')
    await g.evaluate("(()=>{COR.HL.kamera=()=>{const c=COR.cam,p=window.CP;if(!p)return;c.up.set(0,1,0);c.position.set(p[0],p[1],p[2]);c.lookAt(p[3],p[4],p[5]);if(Math.abs(c.fov-p[6])>.01){c.fov=p[6];c.updateProjectionMatrix()}};window.KARE=(t,n)=>{window.CP=YOLC(t);for(let i=0;i<n;i++)COR.tick(1/60);COR.draw();return COR.ren.domElement.toDataURL('image/jpeg',.94)}})()")
    son=-1
    for i,(ad,r,sk,su,vi) in enumerate(SH):
      if r not in RS: continue
      if r!=son: await g.evaluate(f"(COR.play(0,{r}),COR.setTier(0),COR.hava(0,0),0)");son=r
      await g.evaluate(f"(COR.sky.set('{sk}',true),COR.HL.on=true,0)");print(ad,await g.evaluate(JS,[ad,vi,su]),flush=True);await g.evaluate("(()=>{KARE(0,40);KARE(0,30)})()")
      n=int(su*FPS); K=range(n) if TAM else [0,int(n*.33),int(n*.66),n-1]; t0=time.time()
      for k in K:
        d=await g.evaluate("([t,n])=>KARE(t,n)",[k/FPS,1 if TAM else 20]);open(f'/tmp/uc/{i}_{k:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
      print(ad,len(K),'kare',round(time.time()-t0,1),'sn',flush=True)
    await b.close()
asyncio.run(main())
