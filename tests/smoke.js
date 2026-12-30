// Two fresh browser contexts. No saved profile data, no mock network.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {historic,unit} from '../engine.js'
import {mkdirSync} from 'node:fs'
import {playFromHand} from './hand-input.js'
mkdirSync('shots',{recursive:true})
let browser=await chromium.launch(), errors=[]
const target=process.env.TARGET||'http://127.0.0.1:4371/'
async function tab(width,height){
 let p=await browser.newPage({viewport:{width,height}})
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
 await p.goto(target);await p.waitForSelector('#create');await p.evaluate(()=>document.fonts.ready)
 return p
}
const state=p=>p.evaluate(()=>JSON.parse(window.render_game_to_text()))
const click=(p,key)=>p.locator('[data-a="'+key+'"]:visible').first().click({timeout:5000})
const shot=(p,key)=>p.screenshot({path:'shots/'+key+'.jpg',quality:84})
async function prepare(p,n,preview){
 await click(p,'ready')
 const options=p.locator('dialog.rewind-picker[open] .rewind-option')
 assert.equal(await options.count(),4)
 assert.equal(await p.locator('.rewind-option[aria-pressed=true]').count(),0)
 assert.equal(await p.locator('[data-a="lockrewind"]').isDisabled(),true)
 await click(p,'rewind:'+n)
 assert.equal(await p.locator('.rewind-option[aria-pressed=true]').count(),1)
 assert.equal(await p.locator('[data-a="lockrewind"]').isDisabled(),false)
 await p.locator('.rewind-option .face').evaluateAll(els=>Promise.all(els.map(el=>el.decode())))
 const picker=p.locator('dialog.rewind-picker')
 assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1))
 if(preview){await p.waitForTimeout(350);await shot(p,preview)}
 await click(p,'lockrewind')
}
async function drag(p,id,era,preview){
 const from=typeof id==='string'?p.locator(id):p.locator('[data-hand="'+id+'"]'),dest=p.locator('[data-era="'+era+'"] .lane').last()
 await from.scrollIntoViewIfNeeded()
 const a=await from.boundingBox(), b=await dest.boundingBox()
 await p.mouse.move(a.x+a.width/2,a.y+a.height/2)
 await p.mouse.down()
 await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:14})
 if(preview)await shot(p,preview)
 await p.mouse.up()
}
async function checkReadingSize(page,selector,label){
 const card=page.locator(selector).first()
 await card.hover()
 await page.waitForSelector('.reading-card',{timeout:2500})
 await page.waitForTimeout(180)
 const zoom=await page.locator('.reading-card').boundingBox()
 const width=await card.locator('img.face').evaluate(img=>img.offsetWidth)
 assert.ok(Math.abs(zoom.width/width-1.5)<.02,label)
 const vp=page.viewportSize()
 assert.ok(zoom.x>=0&&zoom.y>=0&&zoom.x+zoom.width<=vp.width&&zoom.y+zoom.height<=vp.height)
 await shot(page,label)
 await page.mouse.move(1,1)
 await page.waitForSelector('.reading-card',{state:'detached',timeout:2000})
}
let host,guest
try{
 host=await tab(1440,900);guest=await tab(390,844)
 await host.waitForTimeout(850);await shot(host,'home');await shot(guest,'phone')
 // A revised face must also be visible to a returning player with the old images cached.
 await click(host,'archive')
 for(const [section,keys] of Object.entries({Deck:['d1','d11','d15','d16','d20'],Commanders:['c4'],Rome:['r2','r10'],Reformation:['bull','p2','p6','p10','pA','pB']})){
   await click(host,'filter:'+section)
   for(const key of keys){
     const img=host.locator('.library [data-a="read:'+key+'"] img')
     assert.equal(await img.getAttribute('src'),'faces/'+key+'.webp?v=2')
     await img.evaluate(face=>face.decode())
   }
 }
 await click(host,'read:p10')
 await host.waitForSelector('dialog.detail img.face')
 await host.waitForTimeout(250);await shot(host,'peace-of-augsburg')
 await click(host,'close')
 await click(guest,'practice');await click(guest,'scenario:p');await click(guest,'begin');await prepare(guest,2)
 await shot(guest,'solo');assert.equal((await state(guest)).view.P[0].deck,6)
 await click(guest,'menu');await click(guest,'leave')
 // Pin the shuffle only in a separate local practice tab to check the opening backs and then Borrowed Time.
 const solo=await tab(390,844)
 await solo.evaluate(()=>{crypto.getRandomValues=a=>a.fill(0)})
 for(const action of ['practice','scenario:p','begin','ready','rewind:2','lockrewind'])await click(solo,action)
 await solo.waitForSelector('.history-count')
 assert.equal(await solo.locator('.history-count').innerText(),'1 Historical')
 await solo.waitForTimeout(800);await shot(solo,'mobile-history')
 await solo.locator('.history-count').click()
 assert.equal(await solo.locator('.hand-backs img').count(),5)
 await click(solo,'close')
 await solo.setViewportSize({width:1440,height:900})
 await solo.waitForSelector('.rival img[src="faces/back-p.webp"]')
 for(const selector of ['.rival','.hand-backs']){
   if(selector==='.hand-backs')await solo.locator('.rival').click()
   assert.equal(await solo.locator(selector+' img[src="faces/back-p.webp"]').count(),1)
   assert.equal(await solo.locator(selector+' img[src="faces/back1.webp"]').count(),4)
   await solo.waitForTimeout(350);await shot(solo,selector==='.rival'?'history':'history-piles')
 }
 await click(solo,'close');await click(solo,'menu');await click(solo,'leave')
 await solo.setViewportSize({width:390,height:844})
 for(const action of ['practice','scenario:f','begin','ready','rewind:3','lockrewind'])await click(solo,action)
 const opts=(await state(solo)).view.prompt.opts
 const idx=opts.findIndex(o=>o.k==='d3'&&o.op==='play')
 await solo.waitForTimeout(800)
 await click(solo,'menu')
 await click(solo,'films:off')
 assert.equal(await solo.locator('[data-a="films:off"]').getAttribute('aria-pressed'),'true')
 await click(solo,'speed:fast')
 await click(solo,'close')
 for(const tap of [true,false]){
   if(tap)await solo.locator('[data-special="deploy"]').click()
   else await drag(solo,'[data-special="deploy"]',0)
   await solo.waitForSelector('.hand .targetable[data-pick]')
   assert.equal(await solo.locator('.hand .targetable[data-pick]').count(),5)
   assert.equal(await solo.locator('dialog[open], .eventbar aside button').count(),0)
   if(tap)await solo.locator('[data-special="deploy"]').click()
   else await solo.keyboard.press('Escape')
   assert.equal(await solo.locator('.hand .targetable').count(),0)
 }
 await drag(solo,opts[idx].hand,0,'mobile-drag')
 await solo.waitForSelector('.flight',{state:'attached'})
 await solo.waitForTimeout(115);await shot(solo,'animation')
 await solo.waitForSelector('.targetable')
 await solo.waitForTimeout(400);await shot(solo,'direct')
 await click(solo,'options')
 await solo.waitForTimeout(300);await shot(solo,'cards')
 assert.equal(await solo.locator('dialog[open] .pickcard img.face').count(),6)
 await click(solo,'close')
 await solo.locator('.hand .targetable').first().click()
 assert.equal((await state(solo)).view.P[0].hand.length,5)
 await solo.close()
 await click(host,'create');await host.waitForTimeout(700);await shot(host,'scenarios');await click(host,'begin');await host.waitForTimeout(650);await shot(host,'setup')
 await host.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Room open',null,{timeout:20000})
 let code=(await state(host)).code
 await click(guest,'join');await guest.fill('#room',code);await guest.click('#joinform button')
 await guest.waitForSelector('.chiefs',{timeout:28000})
 await prepare(host,1,'rewind-picker');await prepare(guest,4,'rewind-phone')
 await Promise.all([host,guest].map(p=>p.waitForSelector('.timeline',{timeout:13000})))
 for(const p of [host,guest])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('header').scrollWidth<=innerWidth))
 for(const p of [host,guest])assert.deepEqual((await state(p)).view.P.map(v=>v.rew),[[1],[4]])
 assert.equal(await guest.locator('.held-rewind img[src="faces/x4-red.webp"]').count(),1)
 await host.waitForTimeout(800)
 await shot(host,'match');await shot(guest,'mobile')
 await checkReadingSize(host,'.handcard','hover-hand')
 await checkReadingSize(host,'.queued','hover-queue')
 for(const p of [host,guest]){
   const mobile=p===guest
   const {me,view}=await state(p)
   const hand=view.P[me].hand[0]
   await click(p,'hand:'+hand.id)
   if(view.prompt.i===me){
     assert.equal(await p.locator('dialog[open], .eventbar aside button').count(),0)
     await shot(p,'hand-selected')
     await p.locator('.handcard[data-hand="'+hand.id+'"]').click({button:'right'})
   }
   await p.waitForTimeout(260)
   const w=(await p.locator('.handfocus>.face').boundingBox()).width
   assert.ok(w>=(mobile?285:460),'Hand inspection width '+w)
   await shot(p,mobile?'mobile-read':'read')
   await click(p,'close')
   if(await p.locator('.handcard.picked').count())await p.keyboard.press('Escape')
   assert.equal(await p.locator('.handcard.picked, .targetable').count(),0)
   assert.equal((await state(p)).view.serial,view.serial)
 }
 await click(host,'era:0');await host.waitForTimeout(280);await shot(host,'queue');await click(host,'zoom:0:0')
 await host.waitForTimeout(250)
 assert.ok((await host.locator('.detail .inspect>.face').boundingBox()).width>=330)
 await shot(host,'inspect');await click(host,'close')
 let sawMenu=false,stages=[]
 for(let t=0;t<30;t++){
  let a=await state(host),b=await state(guest)
  assert.equal(a.view.serial,b.view.serial);assert.deepEqual(a.view.E,b.view.E)
  assert.equal(typeof b.view.P[0].hand,'number');assert.equal(typeof a.view.P[1].hand,'number')
  assert.equal(a.view.P[1].historicalInHand,b.view.P[1].hand.filter(historic).length)
  assert.equal(b.view.P[0].historicalInHand,a.view.P[0].hand.filter(historic).length)
  assert.deepEqual(a.view.scene,b.view.scene)
  if(a.view.scene)await Promise.all([host,guest].map(async page=>{
    const slot=page.locator('.era[data-era="'+a.view.scene.e+'"] .queue .queue-film')
    await slot.waitFor({timeout:1700})
    assert.equal(await page.locator('dialog.theater[open]').count(),0)
    await slot.locator('.skip').click({timeout:1700})
  }))
  if(a.view.round>1)break
  for(const page of [host,guest]){
    const ids=await page.locator('[data-queue]').evaluateAll(els=>els.map(el=>+el.dataset.queue))
    assert.deepEqual(ids,a.view.E.flatMap(b=>b.q.map(x=>x.id)))
  }
  if(a.view.prompt.kind==='queue'){
    const r=a.view.resolution
    assert.deepEqual(r,b.view.resolution)
    stages.push([r.id,r.stage])
    console.log('Queue',r.k,r.stage,r.outcome||r.reason)
    const peers=[host,guest]
    if(stages.length===1){
      await click(guest,'pace:pause')
      await Promise.all(peers.map(p=>p.waitForSelector('.queue-step.stopped')))
      await host.waitForTimeout(1950)
      assert.equal((await state(host)).view.serial,a.view.serial)
      await shot(host,'reveal')
      await click(host,'pace:next')
    }else if(stages.length===2){
      await host.waitForSelector('.queue-step')
      assert.equal(await host.locator('.time-fx,.time-gate,.fracture').count(),0)
      await guest.waitForTimeout(120)
      await shot(guest,'mobile-result');await shot(host,'resolved')
      await click(guest,'pace:resume')
    }else if(r.stage==='result'){
      await click(guest,'pace:next')
    }
    for(const page of peers)await page.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,a.view.serial,{timeout:10800})
    continue
  }
  let p=a.view.prompt.i?guest:host, prompt=(await state(p)).view.prompt
  let index=prompt.opts.findIndex(o=>o.op==='play');if(index<0)index=0
  let opt=prompt.opts[index];console.log('Turn',t,prompt.title,index,opt.label)
  if(opt.op==='play'&&t<2){
    if(p===host){
      await drag(p,opt.hand,4)
      assert.equal((await state(p)).view.serial,a.view.serial)
      await p.waitForTimeout(220)
    }
    await drag(p,opt.hand,opt.e,p===host?'drag':null)
    await p.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,a.view.serial)
    const {scene,prompt:next}= (await state(p)).view
    if(unit(opt)||!scene&&next?.source!==opt.k)assert.equal(await p.locator('.flight.play').count(),0)
  }else if(prompt.kind!=='turn'&&!await p.locator('dialog[open]').count()&&await p.locator('[data-pick="'+index+'"]').count()){
    await p.locator('[data-pick="'+index+'"]').first().click()
  }else if(prompt.kind==='turn'&&opt.hand){
    await playFromHand(p,opt,index)
  }else{
    if(prompt.kind!=='turn'){
      if(!await p.locator('dialog[open]').count())await click(p,'options')
      await p.waitForSelector('dialog.decision[open]')
      if(!sawMenu){
        await p.waitForTimeout(230);await shot(p,'choice')
        await click(p,'close');await click(p,'options')
        sawMenu=true
      }
    }
    const where=prompt.kind!=='turn'?'dialog[open] ':'aside '
    await p.locator(where+'[data-a="choose:'+index+'"]').click({timeout:6000})
  }
  await Promise.all([host,guest].map(p=>p.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,a.view.serial,{timeout:6500})))
 }
 assert.ok((await state(host)).view.round>=2)
 assert.ok(stages.length>=4)
 for(let n=0;n<stages.length;n+=2)assert.deepEqual(stages.slice(n,n+2),[[stages[n][0],'reveal'],[stages[n][0],'result']])
 await host.waitForTimeout(1350);await shot(host,'round2');console.log('Remote room advanced to round two')
 await click(guest,'menu');await click(guest,'confirm');await click(guest,'end:resign')
 await host.waitForSelector('dialog[open]');assert.equal((await state(host)).view.win,0)
 assert.equal(await host.locator('.won-shard').count(),1)
 assert.equal(await host.evaluate(()=>localStorage.getItem('rwShard.f')),'1')
 assert.equal(await guest.evaluate(()=>localStorage.getItem('rwShard.f')),null)
 // Rematch with Idris as the remote, phone-sized player. Both seats must
 // observe the same payment, erased Commander and optional movement.
 await host.waitForTimeout(1250);await shot(host,"epilogue");assert.match(await host.locator("dialog.epilogue").innerText(),/Has Rewritten History/i)
 await click(host,'again')
 await guest.waitForSelector('.chiefs')
 await click(guest,'chief:c2')
 for(const key of ['shards','shard-view:f','equip:f'])await click(host,key)
 await prepare(guest,3);await prepare(host,2)
 const peers=[host,guest]
 await Promise.all(peers.map(p=>p.waitForSelector('.timeline',{timeout:13000})))
 for(const p of peers)assert.deepEqual((await state(p)).view.P.map(v=>v.rew),[[2],[3]])
 const advanceBoth=async serial=>Promise.all(peers.map(p=>p.waitForFunction(
   n=>JSON.parse(window.render_game_to_text()).view.serial===n+1,serial,{timeout:6000})))
 const start=(await state(guest)).view
 assert.equal(start.P[0].shard,'f')
 assert.ok(!start.P[1].shard)
 const idris=start.P[1].chief.id,enemy=start.P[0].chief.id
 for(let step=0;step<4+Number(start.init===0);step++){
   const {serial,prompt}= (await state(host)).view
   const page=peers[prompt.i]
   const op=step<2?'deploy':step===2+start.init?'move':'discard'
   const {opts}=(await state(page)).view.prompt
   if(step===2&&prompt.i===1){
     await click(guest,'piece:'+idris)
     await guest.waitForSelector('dialog .unavailable',{timeout:3000})
     await click(guest,'close')
   }
   const idx=opts.findIndex(o=>o.op===op)
   assert.ok(idx>=0,op)
   await playFromHand(page,opts[idx],idx)
   await advanceBoth(serial)
 }
 const before=(await state(guest)).view
 assert.equal(before.prompt.i,1)
 await click(guest,'piece:'+idris)
 const costs=guest.locator('.hand .targetable[data-pick]')
 await costs.first().waitFor()
 assert.equal(await guest.locator('dialog[open], .eventbar aside button').count(),0)
 const paidId=Number(await costs.first().getAttribute('data-hand'))
 assert.ok(before.prompt.opts.some(o=>o.op==='action'&&o.actionId===idris&&o.hand===paidId))
 await costs.first().click()
 await advanceBoth(before.serial)
 const victim=guest.locator('.targetable[data-piece="'+enemy+'"]')
 await victim.waitFor()
 assert.equal(await guest.locator('dialog[open]').count(),0)
 assert.deepEqual((await state(guest)).view.prompt.opts.map(o=>o.cardId),[enemy])
 await guest.waitForTimeout(350);await shot(guest,'idris-target')
 await click(guest,'options')
 assert.equal(await guest.locator('dialog.decision[open] [data-a^="choose:"]').count(),1)
 await click(guest,'close')
 await victim.click()
 await advanceBoth(before.serial+1)
 for(const page of peers){
   assert.equal((await state(page)).view.scene.source,'c2')
   await page.waitForSelector('.era[data-era="1"] .queue-film canvas',{timeout:2400})
 }
 await guest.waitForSelector('.queue-film',{state:'detached',timeout:8000})
 await guest.waitForTimeout(350);await shot(guest,'idris-move')
 assert.equal(await guest.locator('dialog[open]').count(),0)
 assert.deepEqual((await state(guest)).view.prompt.opts.map(o=>o.label),['Move','Stay'])
 assert.match(await guest.locator('[data-a="choose:1"]:visible').first().textContent(),/Stay/)
 await guest.locator('.targetable[data-pick="0"]').first().click()
 await advanceBoth(before.serial+2)
 for(const page of peers){
   const {view}=await state(page)
   assert.ok(view.P[0].zone)
   assert.equal(view.P[1].deployed,1)
   assert.equal(view.P[1].discard.length,before.P[1].discard.length+1)
   assert.equal(view.P[1].discard.at(-1).id,paidId)
   assert.deepEqual(view.E[1].rows.map(x=>x.id),[idris])
 }
 await guest.waitForTimeout(650);await shot(guest,'idris-result')
 // Connect a fresh room with the opposite of the regular host color.
 // Check the guest's selected side changes before they lock their deck.
 await Promise.all(peers.map(p=>p.close()))
 host=await tab(1440,900);guest=await tab(390,844)
 for(const key of ['create','scenario:b','begin','chief:bp'])await click(host,key)
 await host.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Room open',null,{timeout:20000})
 await click(guest,'join');await guest.fill('#room',(await state(host)).code);await guest.click('#joinform button')
 await guest.waitForSelector('.black-sides',{timeout:28000})
 assert.equal((await state(guest)).chief,'bn')
 assert.ok((await state(guest)).picks.includes('d9'))
 assert.equal(await guest.locator('.black-sides button:disabled').count(),2)
 await click(host,'chief:bn')
 await guest.waitForSelector('[data-a="chief:bp"][aria-pressed="true"]')
 assert.ok((await state(guest)).picks.includes('d19'))
 await prepare(guest,1)
 await host.waitForSelector('.black-sides button:disabled')
 await prepare(host,4)
 const blackPeers=[host,guest]
 for(const p of blackPeers){
   await p.waitForSelector('.table[data-campaign="b"]',{timeout:12000})
   const {view,me}=await state(p)
   assert.deepEqual(view.P.map(player=>player.chief.k),['bn','bp'])
   assert.deepEqual(view.P.map(player=>player.rew),[[4],[1]])
   assert.equal(typeof view.P[1-me].hand,'number')
   assert.equal(view.P[me].hand.length,5)
   assert.equal(view.side,0)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 await host.waitForTimeout(600)
 await shot(host,'black-room');await shot(guest,'black-room-mobile')
 for(let i=0;i<2;i++){
   const {prompt,serial}=(await state(host)).view
   const p=blackPeers[prompt.i],{opts}=(await state(p)).view.prompt
   const deploy=opts.findIndex(o=>o.op==='deploy')
   assert.ok(deploy>=0)
   await playFromHand(p,opts[deploy],deploy)
   await Promise.all(blackPeers.map(page=>page.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,serial,{timeout:5000})))
 }
 assert.deepEqual((await state(host)).view.E,(await state(guest)).view.E)
 assert.deepEqual((await state(host)).view.P.map(v=>v.deployed),[0,0])
 console.log('Remote Black Death room played both Commanders')
 assert.deepEqual(errors,[])
} catch(err){
 for(let [i,p] of [host,guest].entries())if(p){console.log((await state(p))?.status);await shot(p,'error'+i)}
 throw err
}finally{await browser.close()}
