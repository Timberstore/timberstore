import asyncio,json,os,sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
base='https://www.timberstore.sk/'
css=Path(__file__).with_name('prototype.css').read_text()
imgdir=Path(os.environ.get('TIMBER_APOLLO_SCREENSHOTS', '/tmp/timber-apollo-screenshots'))
imgdir.mkdir(parents=True,exist_ok=True)
probe="""(()=>{window.cx={l:[],s:[],e:[],t:[],before:null};for(const [type,k] of [['largest-contentful-paint','l'],['layout-shift','s'],['event','e'],['longtask','t']])try{new PerformanceObserver(o=>{for(const r of o.getEntries())cx[k].push({t:Math.round(r.startTime),d:r.duration,url:r.url,v:r.value,i:r.hadRecentInput,id:r.interactionId,n:r.name,s:r.sources?.map(x=>String(x.node?.className)).slice(0,4)})}).observe({type,buffered:true,durationThreshold:16})}catch{};window.cxGeo=()=>{const im=document.querySelector('#carousel .item.active img');if(!im)return; const h=im.closest('.before-carousel'),r=im.getBoundingClientRect();return {box:[r.x,r.y,r.width,r.height],hero:h.getBoundingClientRect().height,opacity:getComputedStyle(im.closest('.content-wrapper-in')).opacity,ready:document.body.classList.contains('apollo-hero-ready'),title:im.closest('.item').querySelector('.extended-banner-title')?.innerText,href:im.closest('a')?.pathname,overflow:document.documentElement.scrollWidth>innerWidth}};let i=setInterval(()=>{let a=cxGeo();if(!a)return;if(a.ready)clearInterval(i);else cx.before=a;},100);})();"""
async def pair(b,width,mode,slow,rep):
 c=await b.new_context(ignore_https_errors=True,viewport={'width':width,'height':920},is_mobile=width<500,has_touch=width<500)
 await c.add_init_script(probe)
 if mode=='hero':
  await c.add_init_script('(()=>{const add=()=>{if(!document.documentElement)return false;const el=document.createElement("style");el.textContent='+json.dumps(css)+';document.documentElement.append(el);return true};if(!add()){const o=new MutationObserver(()=>{if(add())o.disconnect()});o.observe(document,{childList:true})}})()')
 p=await c.new_page()
 cd=await c.new_cdp_session(p)
 await cd.send('Network.enable')
 if mode=='no-luigi': await cd.send('Network.setBlockedURLs',{'urls':['*://*.luigisbox.tech/*','*://*.luigisbox.com/*']})
 if slow:
  await cd.send('Fetch.enable',{'patterns':[{'urlPattern':'*/apollo.jakubtursky.sk/user/documents/assets/app.min.js*'}]})
  async def delay(e):
   await asyncio.sleep(2.5)
   await cd.send('Fetch.continueRequest',{'requestId':e['requestId']})
  cd.on('Fetch.requestPaused',delay)
 req={};errors=[]
 def net(e):
  u=urlsplit(e['request']['url'])
  if u.scheme in ('http','https'): req[e['requestId']]={'host':u.hostname,'path':u.path,'size':0,'status':None,'cache':False,'failed':False}
 def update(e,**changes):
  if e['requestId'] in req:req[e['requestId']].update(changes)
 cd.on('Network.requestWillBeSent',net)
 cd.on('Network.responseReceived',lambda e:update(e,status=e['response']['status'],cache=e['response'].get('fromDiskCache',False) or req.get(e['requestId'],{}).get('cache',False)))
 cd.on('Network.requestServedFromCache',lambda e:update(e,cache=True))
 cd.on('Network.loadingFinished',lambda e:update(e,size=int(e['encodedDataLength'])))
 cd.on('Network.loadingFailed',lambda e:update(e,failed=True))
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if 'postMessage' in m.text else None)
 for temp in ('cold','warm'):
  req.clear();errors.clear()
  out=dict(w=width,mode=mode,slow=slow,rep=rep,temp=temp)
  try:
   await p.goto(base,wait_until='commit',timeout=20000)
   if slow and rep==0 and temp=='cold' and mode in ('base','hero'):
    await p.wait_for_selector('#carousel img',state='attached',timeout=8000)
    await p.wait_for_timeout(650)
    await p.screenshot(path=str(imgdir/f'{width}-{mode}-loading.jpg'),type='jpeg',quality=78,timeout=5000)
   await p.wait_for_function('document.body?.classList.contains("apollo-hero-ready")',timeout=20000)
   await p.wait_for_timeout(450)
   out['geometry']=await p.evaluate('cxGeo()')
   if rep==0 and temp=='cold' and slow and mode in ('base','hero'):
    await p.screenshot(path=str(imgdir/f'{width}-{mode}-ready.jpg'),type='jpeg',quality=78,timeout=5000)
   snapshot=await p.evaluate("""()=>({metrics:cx,img:performance.getEntriesByName(document.querySelector('#carousel .item.active img').currentSrc).map(n=>n.responseEnd),qty:document.querySelectorAll('.ts-qty').length,products:document.querySelectorAll('.homepage-products-1 .product').length,nav:!!document.querySelector('#navigation')})""")
   out.update(snapshot)
   s=p.locator('#formSearchForm input[name=string]')
   if not await s.is_visible(): await p.locator('[data-target=search]').first.click(timeout=3500)
   await s.click(timeout=3500)
   await s.press_sequentially('turia nikel',delay=55)
   await p.locator('.search-whisperer.active').wait_for(timeout=4500)
   out['suggestions']=await p.locator('.search-whisperer.active a').count()
   out['events']=await p.evaluate('cx.e')
  except Exception as e:out['error']=str(e)
  out['errors']=errors.copy()
  vals=list(req.values());ok=[r for r in vals if r['status'] is not None]
  out['network']={'attempts':len(vals),'responses':len(ok),'bytes':sum(x['size'] for x in ok),'cache':sum(x['cache'] for x in ok),'vendor':[x for x in vals if 'luigisbox' in (x['host'] or '')]}
  print(json.dumps(out,ensure_ascii=False),flush=True)
 await c.close()
async def main():
 async with async_playwright() as a:
  b=await a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  if 'quick' in sys.argv:
   for w in [390,768,1440]:await pair(b,w,'hero',True,0)
  else:
   for rep in range(2):
    for w in [390,768,1440]:
     for m in ['base','hero','no-luigi']:
      await pair(b,w,m,False,rep)
     for m in ['base','hero']:
      await pair(b,w,m,True,rep)
asyncio.run(main())
