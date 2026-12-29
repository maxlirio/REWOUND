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
   else await p.waitForSelector('.board-actions [data-a="cancel-pick"]')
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
 assert.equal(await p.locator('.erahead .control-crest').count(),0)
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
 assert.equal(await p.locator('dialog[open]').count(),0)
 await tap('cancel-pick')
 // Activate the actual Informant in a seeded practice duel on a touch screen.
 const turn=()=>p.waitForFunction(()=>{
   const q=JSON.parse(window.render_game_to_text()).view.prompt
   return q.i===0&&q.kind==='turn'
 },null,{timeout:16000})
 async function spend(op,k,e){
   await turn()
   const {view}=await state()
   const n=view.prompt.opts.findIndex(o=>o.op===op&&(!k||o.k===k)&&(e==null||o.e===e))
   assert.ok(n>=0,op)
   await tap('hand:'+view.prompt.opts[n].hand)
   await p.locator('.board-actions [data-a="choose:'+n+'"]').tap()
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
 // The Fifth scenario goes straight from the deck to play on both screen sizes.
 await tap('archive')
 await tap('filter:Shard')
 const plates=p.locator('.library img.face')
 assert.equal(await plates.count(),12)
 await plates.evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
 await tap('read:s5')
 await p.waitForSelector('dialog.detail[open]')
 assert.match(await p.locator('dialog.detail').innerText(),/opposing Funding/)
 await shot('crowd')
 await tap('close')
 for(const width of [390,1440]){
   await p.setViewportSize({width,height:width===390?844:900})
   await tap('practice')
   await tap('scenario:s')
   assert.equal(await p.locator('.scenario').count(),5)
   assert.equal(await p.locator('.scenario.picked .scenario-index').textContent(),'V')
   await p.waitForTimeout(450)
   await shot('shards-'+width)
   await tap('begin')
   await tap('ready')
   await p.waitForSelector('.stock.supply')
   await p.waitForTimeout(600)
   const {mode,view}=await state()
   assert.equal(mode,'s')
   assert.equal(view.reserve.funding,15)
   assert.deepEqual(view.P.map(player=>player.rew),[[],[]])
   assert.match(await p.locator('.stock.supply').textContent(),/15\/15/)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   await shot('shard-table-'+width)
   await p.locator('.stock.supply').tap()
   await p.waitForSelector('.shard-score')
   assert.match(await p.locator('dialog[open]').textContent(),/Profiting Off Time/)
   await tap('close')
   await tap('menu')
   await tap('leave')
 }
 // Secure the Theses in I, advance to II and leave our Commander in
 // the Command Zone. Check the same Action from hand, board and Era view.
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>{crypto.getRandomValues=a=>a.fill(42);Math.random=()=>.1})
 for(const key of ['practice','scenario:p','begin','ready','rewind:4','lockrewind','menu','speed:fast','close'])await tap(key)
 const crests=p.locator('.timeline .erahead .control-crest')
 const firstCrest=p.locator('.era[data-era="0"] .erahead .control-crest')
 assert.equal(await crests.count(),0,'An empty Reformation board has no majorities')
 await spend('play','d6')
 await spend('play','d7')
 await p.locator('.targetable[data-pick="0"]').tap()
 await spend('play','d9')
 await spend('discard')
 await spend('discard')
 await p.waitForFunction(()=>{
   const v=JSON.parse(window.render_game_to_text()).view
   return v.round===2&&v.prompt?.i===0&&v.prompt.kind==='turn'
 },null,{timeout:24000})
 const remote=(await state()).view
 assert.equal(remote.cur,1)
 assert.equal(remote.P[0].deployed,-1)
 const action=remote.prompt.opts.findIndex(o=>o.op==='action'&&o.k==='p2')
 assert.ok(action>=0)
 const {actionId,hand}=remote.prompt.opts[action]
 assert.deepEqual(remote.E[0].flags,[1,0])
 assert.equal(remote.side,0)
 assert.equal(await firstCrest.getAttribute('data-faction'),'pam')
 assert.ok(await firstCrest.isVisible())
 await shot('luther-rose')
 assert.ok(!remote.prompt.opts.some(o=>o.op==='play'&&o.e===0))
 const pick='[data-a="choose:'+action+'"]'
 await tap('hand:'+hand)
 assert.match(await p.locator('.board-actions '+pick).textContent(),/Theses/)
 await tap('cancel-pick')
 await tap('era:0')
 assert.match(await p.locator('dialog.era-view .era-control').textContent(),/Protestant control · 1 Pamphlet · 0 Bulls/)
 const line=p.locator('dialog.era-view [data-a="piece:'+actionId+'"]')
 assert.match(await line.textContent(),/Activate/)
 await line.tap()
 assert.match(await p.locator('dialog h4').textContent(),/Era I · Discard/)
 await shot('remote-action')
 await tap('close')
 assert.equal((await state()).view.serial,remote.serial)
 const source=p.locator('[data-hand="'+hand+'"]')
 const targetCard=p.locator('[data-piece="'+actionId+'"]')
 await targetCard.locator('.abilitymark').waitFor()
 await source.scrollIntoViewIfNeeded()
 const from=await source.boundingBox(),to=await targetCard.boundingBox()
 await p.mouse.move(from.x+from.width/2,from.y+from.height/2)
 await p.mouse.down()
 await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:12})
 assert.equal(await targetCard.getAttribute('data-drop'),String(action))
 await p.mouse.up()
 // This remote Era has no alternative Play option, so the drop itself
 // pays for the Action and the flag can be picked on the board.
 assert.equal(await p.locator('dialog[open]').count(),0)
 await p.locator('[data-flag="0-0"].targetable').tap()
 const used=(await state()).view
 assert.ok(used.P[0].discard.some(x=>x.id===hand))
 assert.deepEqual(used.E[0].flags,[0,1])
 assert.equal(await firstCrest.getAttribute('data-faction'),'bull')
 assert.equal(await crests.count(),used.E.filter(b=>b.flags[0]!==b.flags[1]).length)
 assert.equal(used.scene.sourceId,actionId)
 assert.equal(used.scene.e,0)
 console.log('Activated the Theses in Era I while II was current and the Commander was undeployed')
 // The Archivist's next play replaces the timeline. Inspect the mobile
 // header after it settles so WebKit keeps the same node during the tap.
 await turn()
 await p.setViewportSize({width:390,height:844})
 assert.ok(await firstCrest.isVisible())
 await p.locator('.era[data-era="0"] .erahead').tap()
 assert.match(await p.locator('dialog.era-view .era-control').textContent(),/Papal control · 0 Pamphlets · 1 Bull/)
 await tap('close')
 await shot('papal-seal')
 // Start a fresh, seed-zero duel with Revise History in the opening hand.
 // The two cards in Era I must stay in their original order until confirmation.
 await p.goto(target)
 for(const key of ['practice','scenario:f','begin','quick:d17','swap:d17:d2','ready','rewind:4','lockrewind'])await tap(key)
 await spend('play','d17')
 const noModal=async()=>assert.equal(await p.locator('dialog[open]').count(),0)
 const queue=v=>v.E[0].q.map(x=>x.id)
 const cards=p.locator('[data-era="0"] .queue [data-queue]')
 const draft=()=>cards.evaluateAll(els=>els.map(el=>Number(el.dataset.queue)))
 const before=(await state()).view
 assert.equal(before.prompt.source,'d17')
 const original=queue(before),reversed=[...original].reverse()
 assert.equal(original.length,2)
 await noModal()
 assert.deepEqual(await draft(),original)
 await cards.locator('.face').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
 await cards.first().press('ArrowRight')
 assert.deepEqual(await draft(),reversed)
 assert.deepEqual((await state()).view,before)
 await tap('reset-order')
 assert.deepEqual(await draft(),original)
 // The full-size draft is still available on demand.
 await tap('options')
 await p.locator('dialog.queue-order[open]').waitFor()
 assert.deepEqual(await p.locator('dialog .order-card').evaluateAll(els=>els.map(el=>Number(el.dataset.id))),original)
 await tap('close')
 await noModal()
 // Chromium exposes native touch dragging. Keep the WebKit mouse path
 // on the same visible card centers to cover both pointer types.
 async function dragCard(from,to,over,byTouch=false){
   const center=async el=>{
     const r=await el.boundingBox()
     const x=r.x+r.width/2,y=r.y+r.height/2
     assert.ok(x>0&&x<p.viewportSize().width&&y>0&&y<p.viewportSize().height,JSON.stringify(r))
     return {x,y}
   }
   const a=await center(from),b=await center(to)
   const session=byTouch?await p.context().newCDPSession(p):null
   const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
   if(session)await send('touchStart',[a])
   else{await p.mouse.move(a.x,a.y);await p.mouse.down()}
   try{
     if(session){
       for(let i=1;i<=12;i++)await send('touchMove',[{x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12}])
     }else await p.mouse.move(b.x,b.y,{steps:12})
     await over()
   }finally{
     if(session){await send('touchEnd',[]);await session.detach()}
     else await p.mouse.up()
   }
 }
 const nativeTouch=browser.browserType().name()==='chromium'
 await dragCard(cards.first(),cards.last(),async()=>assert.deepEqual((await state()).view,before),nativeTouch)
 assert.deepEqual(await draft(),reversed)
 assert.deepEqual((await state()).view,before)
 await shot('revise-history')
 await tap('apply-order')
 await p.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,before.serial)
 assert.deepEqual(queue((await state()).view),reversed)
 await noModal()
 console.log('Revise History reordered the board draft without mutating the live Queue until confirmation')
 // Both effects can reach Era II in the same opening hand. The first
 // swap makes the Informant's target a card that started in Era III.
 await p.setViewportSize({width:1440,height:900})
 await p.goto(target)
 await p.evaluate(()=>{crypto.getRandomValues=a=>a.fill(54);Math.random=()=>.1})
 for(const key of ['practice','scenario:p','begin','quick:d5','swap:d5:d2','ready','rewind:4','lockrewind'])await tap(key)
 await spend('deploy')
 await spend('move')
 const queues=v=>v.E.map(b=>b.q.map(x=>x.id))
 const expected=queues((await state()).view)
 const queued=id=>p.locator('[data-queue="'+id+'"]')
 await spend('play','d5',1)
 const swap=(await state()).view
 assert.equal(swap.prompt.queueEra,1)
 assert.deepEqual(swap.prompt.opts.map(o=>o.cardId),[expected[0][0],expected[2][0],expected[1][1]])
 await noModal()
 const held=queued(expected[1][0]),adjacent=queued(expected[2][0])
 const checkSwap=async()=>{
   await p.waitForSelector('.holding')
   const legal=await p.locator('.legal[data-queue]').evaluateAll(els=>els.map(el=>Number(el.dataset.queue)))
   assert.deepEqual(legal,[expected[0][0],expected[1][1],expected[2][0]])
   assert.deepEqual((await state()).view,swap)
 }
 // The adjacent bottom card is never a valid destination.
 await dragCard(held,queued(expected[2][1]),checkSwap)
 assert.deepEqual((await state()).view,swap)
 await noModal()
 await dragCard(held,adjacent,async()=>{
   await checkSwap()
   assert.ok(await adjacent.evaluate(el=>el.classList.contains('under')))
   await shot('concealer')
 },nativeTouch)
 ;[expected[1][0],expected[2][0]]=[expected[2][0],expected[1][0]]
 assert.deepEqual(queues((await state()).view),expected)
 await spend('play','d6',1)
 const transfer=(await state()).view
 assert.equal(transfer.prompt.queueEra,1)
 assert.deepEqual(transfer.prompt.opts.map(o=>o.label),['Move card','Keep here'])
 await noModal()
 await tap('options')
 await p.locator('dialog.queue-choice[open]').waitFor()
 await tap('close')
 assert.deepEqual((await state()).view,transfer)
 const previous=p.locator('[data-era="0"] .queue')
 await dragCard(queued(expected[1][0]),previous,async()=>{
   await p.waitForSelector('.holding')
   assert.ok(await previous.evaluate(el=>el.matches('.legal.under')))
   assert.deepEqual((await state()).view,transfer)
   await shot('informant')
 })
 expected[0].unshift(expected[1].shift())
 assert.deepEqual(queues((await state()).view),expected)
 console.log('Concealer and Informant moved the actual top cards directly on the board')
 // Temporal Manipulation offers two units. Drag the Stalker straight to
 // Era II. Only that card moves and no second destination prompt appears.
 await p.goto(target)
 await p.evaluate(()=>Math.random=()=>.1)
 for(const key of ['practice','scenario:f','begin','ready','rewind:4','lockrewind'])await tap(key)
 await spend('play','d2')
 await spend('play','d8')
 const moving=(await state()).view
 const actor=moving.prompt.opts.find(o=>o.k==='d2')
 assert.deepEqual(actor.destinations,[1,2,3,4])
 await noModal()
 const stalker=p.locator('[data-piece="'+actor.cardId+'"]')
 await dragCard(stalker,p.locator('[data-era="1"] .lane[data-seat="0"]'),async()=>{
   await p.waitForSelector('.holding')
   assert.deepEqual(await p.locator('.era.legal').evaluateAll(els=>els.map(el=>Number(el.dataset.era))),actor.destinations)
   assert.deepEqual((await state()).view,moving)
   await shot('transfer')
 })
 const moved=(await state()).view
 assert.equal(moved.serial,moving.serial+1)
 assert.equal(moved.scene.source,'d8')
 assert.ok(moved.E[1].rows.some(x=>x.id===actor.cardId))
 assert.ok(!moved.E[0].rows.some(x=>x.id===actor.cardId))
 await noModal()
 // With initiative already ours, False Dawn goes directly to the shared
 // Purged area. Let the opponent finish before inspecting the rebuilt board.
 await p.goto(target)
 await p.evaluate(()=>{crypto.getRandomValues=a=>a.fill(54);Math.random=()=>.1})
 for(const key of ['practice','scenario:p','begin','ready','rewind:4','lockrewind'])await tap(key)
 const stock=p.locator('.stocks [data-a="purged"]')
 const pile=p.locator('dialog.purge-view[open]')
 assert.match(await stock.locator('small').textContent(),/Purged · 0/)
 await stock.tap()
 assert.ok((await pile.textContent()).includes('No cards have been purged.'))
 await tap('close')
 const dawn=(await state()).view.P[0].hand.find(x=>x.k==='d19')
 await spend('play','d19')
 await turn()
 const afterPurge=(await state()).view
 assert.deepEqual(afterPurge.ban.map(x=>x.id),[dawn.id])
 for(const width of [390,1440]){
   await p.setViewportSize({width,height:width===390?844:900})
   assert.match(await stock.locator('small').textContent(),/Purged · 1/)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   // A trial tap can still trigger the pointerup fallback in WebKit.
   await stock.scrollIntoViewIfNeeded()
   assert.ok(await stock.isVisible())
   await shot('purged-board-'+width)
   await stock.tap()
   const found=pile.locator('[data-a="purged-card:'+dawn.id+'"]')
   await found.waitFor()
   await pile.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
   await pile.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
   await shot('purged-open-'+width)
   await found.tap()
   const detail=p.locator('dialog.detail[open]')
   assert.equal(await detail.locator('h2').textContent(),'False Dawn')
   await detail.locator('[data-a="purged"]').tap()
   await found.waitFor()
   await tap('close')
 }
 assert.equal((await state()).view.serial,afterPurge.serial)
 console.log('The Purged area opens the card just purged on phone and desktop')
 assert.deepEqual(errors,[])
 console.log('Touch, keyboard, lost clicks, duplicate prevention, blocked storage and drag interruption passed')
} catch(e){
 await shot('error');throw e
} finally{await browser.close()}
