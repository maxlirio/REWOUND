import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('shots',{recursive:true})
const target=process.env.TARGET||'http://127.0.0.1:4371/'
const browser=await (process.env.WEBKIT?webkit:chromium).launch()
const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
p.setDefaultTimeout(6000)
let errors=[]
p.on('pageerror',error=>{console.error(error);errors.push(error.message)})
const control=key=>p.locator('[data-a="'+key+'"]:visible').first()
const tap=key=>control(key).tap()
const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()))
const shot=name=>p.screenshot({path:'shots/controls-'+browser.browserType().name()+'-'+name+'.jpg'})
try{
 await p.addInitScript(()=>{
   for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{get(){throw new Error('Storage denied')}})
   crypto.getRandomValues=a=>a.fill(0)
   // Simulate an embed swallowing one native click after pointerup.
   window.addEventListener('click',e=>{
     if(window.dropNext&&e.isTrusted&&e.detail){
       window.dropNext=false;e.stopImmediatePropagation();e.preventDefault()
       // WebKit can deliver the name field's final scroll after release.
       if(e.target.closest('[data-a="begin"]'))window.dispatchEvent(new Event('scroll'))
     }
   },true)
 })
 await p.goto(target)
 await p.waitForSelector('#create')
 async function drop(key){
   await p.evaluate(()=>window.dropNext=true)
   await tap(key)
   assert.equal(await p.evaluate(()=>window.dropNext),false)
   // WebKit can defer timers after focusing the name field. Wait for the
   // actual transition instead of sampling the page during that delay.
   const started=Date.now()
   if(key==='sound')await p.waitForSelector('[data-a="sound"][title="Enable sounds"]')
   else if(key==='close')await p.waitForSelector('dialog[open]',{state:'detached'})
   else if(key==='practice')await p.waitForSelector('.scenarios')
   else if(key==='begin')await p.waitForSelector('.chiefs')
   else if(key==='ready')await p.waitForSelector('dialog.rewind-picker[open]')
   else if(key==='lockrewind')await p.waitForSelector('.handcard')
   else await p.waitForSelector('dialog.move-picker[open]')
   console.log('Dropped tap recovered',key,Date.now()-started,'ms')
 }
 await drop('sound')
 assert.equal(await control('sound').getAttribute('title'),'Enable sounds')
 await control('sound').dispatchEvent('click',{detail:1})
 assert.equal(await control('sound').getAttribute('title'),'Enable sounds')
 await tap('sound')
 await p.waitForTimeout(200)
 assert.equal(await control('sound').getAttribute('title'),'Mute sounds')
 for(const key of ['guide','archive','join']){
   await tap(key);await p.waitForSelector('dialog[open]');await drop('close')
   assert.equal(await p.locator('dialog[open]').count(),0)
 }
 await control('create').press('Enter')
 await tap('home')
 await drop('practice')
 await tap('scenario:f')
 await p.fill('#name','Tester')
 await drop('begin')
 assert.equal((await state()).screen,'setup')
 await tap('chief:c2')
 await tap('detail:d2')
 await tap('toggle:d2')
 assert.equal(await control('ready').isDisabled(),true)
 await tap('preset')
 await drop('ready')
 assert.ok(await control('lockrewind').isDisabled())
 assert.equal(await p.locator('.rewind-option[aria-pressed=true]').count(),0)
 await tap('rewind:1')
 await tap('rewind:4')
 assert.equal(await p.locator('.rewind-option[aria-pressed=true]').count(),1)
 assert.equal(await control('rewind:4').getAttribute('aria-pressed'),'true')
 await tap('close')
 await tap('ready')
 assert.equal(await control('rewind:4').getAttribute('aria-pressed'),'true')
 await p.waitForTimeout(300)
 await shot('rewind')
 await drop('lockrewind')
 await p.waitForSelector('.handcard')
 assert.deepEqual((await state()).view.P.map(p=>p.rew),[[4],[1]])
 assert.equal(await p.locator('.held-rewind [src="faces/x4.webp"]').count(),1)
 assert.equal(await p.locator('[data-special="rewind"]').count(),0)
 await p.waitForTimeout(820)
 const card=p.locator('.handcard').first()
 const serial=(await state()).view.serial
 const b=await card.boundingBox()
 await p.mouse.move(b.x+b.width/2,b.y+b.height/2)
 await p.mouse.down()
 await p.mouse.move(b.x,b.y-35,{steps:4})
 await p.waitForSelector('.holding')
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await p.mouse.up()
 await p.waitForTimeout(250)
 assert.equal(await p.locator('.holding, .lifted, .legal, dialog[open]').count(),0)
 assert.equal((await state()).view.serial,serial)
 await drop(await card.getAttribute('data-a'))
 await p.waitForSelector('dialog.move-picker[open]')
 await tap('close')
 // Activate the actual Informant in a seeded practice duel on a touch screen.
 const turn=()=>p.waitForFunction(()=>{
   const q=JSON.parse(window.render_game_to_text()).view.prompt
   return q.i===0&&q.kind==='turn'
 },null,{timeout:16000})
 async function spend(op,k){
   await turn()
   const {view}=await state()
   const n=view.prompt.opts.findIndex(o=>o.op===op&&(!k||o.k===k))
   assert.ok(n>=0,op)
   await tap('hand:'+view.prompt.opts[n].hand)
   await tap('choose:'+n)
   await p.waitForFunction(v=>JSON.parse(window.render_game_to_text()).view.serial>v,view.serial)
 }
 await spend('deploy')
 await spend('play','d6')
 await spend('move')
 const watch=p.locator('.piece.watching')
 await watch.waitFor();await p.waitForSelector('.theater[open], .queue-film',{state:'hidden',timeout:5500})
 await p.waitForTimeout(750)
 assert.equal(await p.locator('dialog[open]').count(),0)
 await shot('watch-after')
 await p.locator('aside button.choice').filter({hasText:'End turn'}).tap()
 await turn()
 await watch.waitFor();await p.waitForSelector('.theater[open], .queue-film',{state:'hidden',timeout:5500})
 await p.waitForTimeout(500)
 await shot('watch-before')
 const prior=(await state()).view
 await watch.tap()
 await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).view.P[0].deployed===0)
 const revisited=(await state()).view
 assert.deepEqual(revisited.P[0].hand,prior.P[0].hand)
 assert.equal(revisited.prompt.i,0)
 assert.ok(revisited.prompt.opts.some(o=>o.op==='play'))
 assert.equal(await watch.count(),0)
 assert.equal(await p.locator('dialog[open]').count(),0)
 await tap('menu')
 await p.waitForTimeout(240);await shot('menu')
 await tap('leave')
 assert.equal((await state()).screen,'home')
 assert.deepEqual(errors,[])
 console.log('Touch, keyboard, lost clicks, duplicate prevention, blocked storage and drag interruption passed')
} catch(e){
 await shot('error');throw e
} finally{await browser.close()}
