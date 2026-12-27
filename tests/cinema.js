import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.goto(process.env.TARGET||'http://127.0.0.1:4371/')
 const click=k=>p.locator('[data-a="'+k+'"]').click()
 const shot=k=>p.screenshot({path:'shots/'+k+'.jpg'})
 await click('gallery')
 await p.waitForTimeout(500)
 await shot('gallery')
 const keys=await p.locator('.gallery .reels button').evaluateAll(list=>list.map(b=>b.dataset.a))
 assert.equal(keys.length,82)
 assert.equal(new Set(keys).size,keys.length)
 for(const key of keys){
   await click(key)
   await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.08,null,{timeout:6000})
   // Watch in real time. The CI static server has no range support.
   const watch=t=>p.waitForFunction(t=>document.querySelector('video')?.currentTime>=t,t,{timeout:16000})
   if(await p.locator('.theater canvas').count()){
     if(key==='film:assassin'){
       await watch(1.28);await shot('projectile')
     }
     if(key==='film:lance'){
       await watch(.74);await shot('lance-flight')
       await watch(1.99);await shot('lance-contact')
     }
     if(key==='film:bomb'){
       await watch(1.38);await shot('first-target')
     }
     const name=key.slice(5)
     if(['assassin','shot','wreck','command','bomb','lance','verdict','terror','w6','r10','p2','f2','d8'].includes(name)){
       await watch(name==='command'?1.96:name==='terror'?1.19:2.31)
       await shot(name)
     }
     assert.ok(await p.locator('.theater canvas').evaluate(c=>c.getContext('2d').getImageData(590,315,1,1).data[3]===255))

     if(key==='film:shot'){
       assert.match(await p.locator('.theater video').getAttribute('src'),/assassin-hit-right/)
       await p.waitForSelector('.theater',{state:'hidden',timeout:3200})
       continue
     }
   }
   if(key==='film:c5'){
     await watch(7.55)
     await p.waitForTimeout(250);await shot('noor')
     await watch(10.31)
     await p.waitForSelector('.blackout',{timeout:900})
     await shot('blackout')
     await p.waitForSelector('.theater',{state:'hidden',timeout:3500})
     continue
   }

   await p.locator('.skip').click()
 }
 assert.equal(await p.locator('#preview-unit option').count(),41)
 await p.selectOption('#preview-unit','c5')
 await click('film:lance')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.23)
 const muted=await p.locator('video').evaluate(v=>v.muted)
 await p.locator('.theater .volume').click()
 assert.equal(await p.locator('video').evaluate(v=>v.muted),!muted)
 await p.locator('.theater .volume').click()
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>2.06)
 await shot('noor-lance')
 await p.locator('.skip').click()
 await p.selectOption('#preview-unit','d6')
 await click('film:terror')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.9)
 await shot('informant-escort')
 await p.locator('.skip').click()
 await p.click('.filmsettings summary')
 await p.selectOption('#flag-side','Axis')
 await p.selectOption('#attrition','artillery-engineer')
 await p.fill('#search-film','Stalingrad')
 assert.equal(await p.locator('.reels button:visible').count(),1)
 await click('film:w6')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.55)
 assert.match(await p.locator('video').getAttribute('src'),/field.mp3/)
 await shot('barrage')
 await p.waitForFunction(()=>document.querySelector('video')?.src.includes('capture.mp3')&&document.querySelector('video').currentTime>.35)
 await shot('flag-axis')
 await p.locator('.skip').click()
 await click('close')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
