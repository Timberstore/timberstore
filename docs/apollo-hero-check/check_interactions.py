import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
base='https://www.timberstore.sk/'
css=Path(__file__).with_name('prototype.css').read_text()
async def run(browser,w,variant):
 c=await browser.new_context(ignore_https_errors=True,viewport={'width':w,'height':920},is_mobile=w<500,has_touch=w<500)
 if variant:
  await c.add_init_script('(()=>{const add=()=>{if(!document.documentElement)return false;const el=document.createElement("style");el.textContent='+json.dumps(css)+';document.documentElement.append(el);return true};if(!add()){const o=new MutationObserver(()=>{if(add())o.disconnect()});o.observe(document,{childList:true})}})()')
 p=await c.new_page()
 out={'width':w,'variant':variant,'errors':[]}
 p.on('pageerror',lambda e:out['errors'].append(str(e)))
 try:
  await p.goto(base,wait_until='domcontentloaded',timeout=20000)
  await p.wait_for_function('document.body.classList.contains("apollo-hero-ready")&&document.querySelector("#carousel.ts-carousel-swipe")',timeout=15000)
  reject=p.get_by_test_id('buttonCookiesReject')
  if await reject.is_visible(): await reject.click()
  out['slides']=await p.locator('#carousel .item').count()
  out['interval']=await p.locator('#carousel').get_attribute('data-interval')
  assert out['slides']>=2 and out['interval']=='9000'
  before=await p.locator('#carousel .item.active a').get_attribute('href')
  nextslide=p.locator('#carousel .carousel-indicators li:not(.active)').first
  if await nextslide.is_visible():
   await nextslide.click(timeout=5500)
   await p.wait_for_function('(old)=>document.querySelector("#carousel .item.active a")?.getAttribute("href")!==old',arg=before,timeout=5000)
   out['slideInteraction']='indicator'
  elif w<500:
   box=await p.locator('#carousel').bounding_box(); x=int(box['width']*.75+box['x']);y=int(box['y']+box['height']*.5)
   cd=await c.new_cdp_session(p)
   await cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   for dx in [26,54,94,140]:await cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-dx,'y':y}]})
   await cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   await p.wait_for_function('(old)=>document.querySelector("#carousel .item.active a")?.getAttribute("href")!==old',arg=before,timeout=5000)
   out['slideInteraction']='swipe'
  else:raise AssertionError('no indicators')
  out['newSlide']=await p.locator('#carousel .item.active a').get_attribute('href')
  await p.locator('.products-block form.pr-action:visible').first.wait_for()
  field=p.locator('.products-block form.pr-action:visible').first
  core=field.locator('[name=amount]')
  old=await core.input_value()
  await field.locator('.ts-qty__btn--plus').click(timeout=5500)
  new=await core.input_value()
  assert old!=new
  out['qty']=[old,new]
  out['navLinks']=await p.locator('#navigation a[href]').count()
  assert out['navLinks']>0
 except Exception as e:out['error']=str(e)
 finally: await c.close()
 return out
async def main():
 async with async_playwright() as a:
  b=await a.chromium.launch(executable_path='/usr/bin/chromium')
  for w in [390,768,1440]:
   for v in [False,True]:print(json.dumps(await run(b,w,v)),flush=True)
asyncio.run(main())
