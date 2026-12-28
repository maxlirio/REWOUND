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
     if(key==='film:d2'){
       await watch(1.58);await shot('stalker-crossing')
     }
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
     if(['assassin','shot','wreck','command','bomb','lance','verdict','terror','w6','r10','p2','f2','d8','p4','f7'].includes(name)){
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
 const offered=k=>p.locator('[data-a="film:'+k+'"]').isVisible()
 await p.selectOption('#preview-unit','luther')
 assert.ok(await offered('d4'))
 assert.ok(await offered('p4'))
 for(const k of ['terror','verdict','f9','r7'])assert.equal(await offered(k),false)
 await p.selectOption('#preview-unit','armor')
 await click('film:d4')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>1.65)
 await shot('stasis-armor')
 await p.locator('.skip').click()
 await p.selectOption('#preview-unit','fighter')
 assert.ok(await offered('w3'))
 assert.equal(await offered('terror'),false)
 await p.selectOption('#preview-unit','f9')
 assert.equal(await offered('f9'),false)
 assert.ok(await offered('terror'))
 await p.selectOption('#preview-unit','f6')
 await click('film:f9')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>1.54)
 await shot('napoleon-olympe')
 await p.locator('.skip').click()
 await p.selectOption('#preview-unit','c5')
 assert.equal(await offered('terror'),false)
 assert.ok(await offered('verdict'))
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
 await p.selectOption('#preview-unit','')
 await p.click('.filmsettings summary')
 // Compare actual decoded gallery frames against the resolved cast.
 await p.selectOption('#film-chief','c4')
 for(const k of ['c4','d6']){
   await p.selectOption('#preview-unit',k)
   await click('film:command')
   await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.34)
   const self=k==='c4'
   await shot(self?'commander-alone':'commander-order')
   await p.waitForFunction(()=>{
     const video=document.querySelector('.theater video')
     if(!video||video.currentTime<2.22)return false
     video.pause()
     return true
   })
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   const blue=await p.locator('.theater canvas').evaluate((canvas,self)=>{
     const data=canvas.getContext('2d').getImageData(self?445:736,185,330,340).data
     let count=0
     for(let i=0;i<data.length;i+=4)if(data[i+2]>data[i]+32&&data[i+1]>data[i]+20)count++
     return count
   },self)
   assert.ok(blue>4500,'Expected blue phase on '+k+', counted '+blue+' pixels')
   await shot(self?'commander-self-phase':'commander-target-phase')
   await p.locator('.theater video').evaluate(video=>video.play())
   // After all wisps clear, the only difference between the two
   // views is Soren on the left. Both use the same Paris background.
   await p.waitForFunction(()=>{
     const video=document.querySelector('.theater video')
     if(!video||video.currentTime<3.27)return false
     video.pause()
     return true
   })
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   const hasCommander=await p.locator('.theater canvas').evaluate(async canvas=>{
     const image=new Image()
     image.src='films/cast/settings.webp'
     await image.decode()
     const bg=document.createElement('canvas')
     bg.width=1280;bg.height=720
     const ctx=bg.getContext('2d')
     ctx.drawImage(image,5,4,image.width/2-10,image.height/2-8,0,0,1280,720)
     const read=c=>c.getImageData(100,150,400,500).data
     const a=read(ctx),b=read(canvas.getContext('2d'))
     let changed=0
     for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>15)changed++
     return changed>5000
   })
   assert.equal(hasCommander,!self)
   await shot(self?'commander-empty':'commander-remains')
   await p.locator('.theater video').evaluate(video=>video.play())
   await p.waitForSelector('.theater',{state:'hidden',timeout:3500})
 }
 await p.selectOption('#preview-unit','')
 await p.selectOption('#film-setting','p')
 await p.selectOption('#preview-unit','d6')
 await p.selectOption('#film-seat','1')
 await click('film:d4')
 await p.waitForFunction(()=>document.querySelector('video')?.currentTime>1.56)
 await shot('stasis-informant-reformation')
 await p.locator('.skip').click()
 await p.selectOption('#preview-unit','f6')
 assert.equal(await p.locator('#film-setting').inputValue(),'')
 assert.ok(await p.locator('#film-seat').isDisabled())
 await p.selectOption('#preview-unit','')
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
