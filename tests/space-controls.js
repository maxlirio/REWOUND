import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

mkdirSync('shots',{recursive:true})
const target=process.env.TARGET||'http://127.0.0.1:4371/'
const browser=await (process.env.WEBKIT?webkit:chromium).launch()
const desktop={width:1440,height:900},phone={width:390,height:844}
const p=await browser.newPage({hasTouch:true,viewport:desktop,reducedMotion:'reduce'})
p.setDefaultTimeout(8000)
const errors=[]
p.on('pageerror',error=>{console.error(error);errors.push(error.message)})
const control=key=>p.locator('[data-a="'+key+'"]:visible').first()
const tap=key=>control(key).tap()
const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()))
const view=async()=>(await state()).view
const shot=name=>p.screenshot({path:'shots/space-'+browser.browserType().name()+'-'+name+'.jpg'})
const funds=v=>v.E.flatMap(era=>era.rows).filter(x=>x.k==='funding'&&x.i===0).length
const turn=()=>p.waitForFunction(()=>{
 const q=JSON.parse(window.render_game_to_text()).view.prompt
 return q?.i===0&&q.kind==='turn'
},null,{timeout:24000})

async function spend(op,k){
 await turn()
 const v=await view()
 const index=v.prompt.opts.findIndex(o=>o.op===op&&(!k||o.k===k&&o.e===v.cur))
 assert.ok(index>=0,'Expected '+op+' '+(k||''))
 await tap('hand:'+v.prompt.opts[index].hand)
 await p.locator('.board-actions [data-a="choose:'+index+'"]').tap()
 await p.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,v.serial)
}

async function center(el){
 await el.waitFor()
 const r=await el.boundingBox()
 const x=r.x+r.width/2,y=r.y+r.height/2
 assert.ok(x>0&&x<p.viewportSize().width&&y>0&&y<p.viewportSize().height,
   'Drag endpoint outside viewport '+JSON.stringify(r))
 return {x,y}
}

// Exercise touch capture on Chromium, plus WebKit's real mouse pointer path.
// The actual rocket must remain unchanged until the player lets go.
async function drag(from,to,name){
 const a=await center(from),b=await center(to)
 const prior=await view()
 const touch=browser.browserType().name()==='chromium'&&p.viewportSize().width===phone.width
 const session=touch?await p.context().newCDPSession(p):null
 const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 if(touch)await send('touchStart',[a])
 else{await p.mouse.move(a.x,a.y);await p.mouse.down()}
 try{
   if(touch){
     for(let n=1;n<=12;n++)await send('touchMove',[{x:a.x+(b.x-a.x)*n/12,y:a.y+(b.y-a.y)*n/12}])
   }else await p.mouse.move(b.x,b.y,{steps:12})
   await p.waitForSelector('.holding')
   assert.ok(await to.evaluate(el=>el.matches('.legal.under')),'The highlighted destination receives the drag')
   assert.deepEqual(await view(),prior)
   await shot(name)
 }finally{
   if(touch){await send('touchEnd',[]);await session.detach()}
   else await p.mouse.up()
 }
 await p.waitForFunction(n=>JSON.parse(window.render_game_to_text()).view.serial>n,prior.serial)
}

try{
 // Both players can fund and install engines, then contest the launch.
 await p.addInitScript(()=>{
   if(!location.protocol.startsWith('http'))return
   crypto.getRandomValues=a=>a.fill(14)
   Math.random=()=>.1
   localStorage.setItem('rwQuick','1')
   localStorage.setItem('rwFilms','off')
   localStorage.setItem('rwMute','1')
 })
 await p.goto(target)
 await tap('archive')
 await tap('filter:Space')
 const archive=p.locator('.library')
 for(const id of ['a1','a4','a10','aA','aB'])await archive.locator('[data-a="read:'+id+'"]').waitFor()
 assert.equal(await archive.locator('img.face').count(),24)
 assert.equal(await archive.locator('img[src*="space-funding.webp"]').count(),1)
 await archive.locator('img.face').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
 await shot('archive')
 await tap('plans')
 const preview=p.locator('dialog[open] .rockets')
 await preview.waitFor()
 assert.deepEqual(await preview.locator('.launch-column h3').allTextContents(),['Saturn V','N1'])
 for(const model of ['saturn-v','n1']){
   const panels=preview.locator('.rocket-piece.fitted img[src*="/'+model+'-"]')
   assert.equal(await panels.count(),5)
   await panels.evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
 }
 await shot('rockets')
 await tap('close')
 await tap('practice')
 await tap('scenario:a')
 assert.equal(await control('scenario:a').getAttribute('aria-pressed'),'true')
 await p.fill('#name','Flight director')
 await shot('selection')
 await tap('begin')
 await control('ready').waitFor()
 assert.equal((await state()).screen,'setup')
 assert.equal((await state()).picks.length,5)
 assert.equal(await p.locator('.program-card').count(),5)
 assert.equal(await p.locator('.program-card[data-a^="detail:usa"]').count(),5)
 await tap('quick:d2')
 assert.ok(await control('ready').isDisabled())
 await tap('preset')
 assert.ok(await control('ready').isEnabled())
 await shot('setup')
 await tap('ready')
 await turn()
 const initial=await state()
 assert.equal(initial.mode,'a')
 assert.equal(initial.me,0)
 assert.equal(initial.view.reserve.funding,15)
 assert.deepEqual(initial.view.P.map(player=>player.rocket),[[],[]])
 assert.deepEqual(initial.view.P.map(player=>player.rew),[[],[]])
 await shot('board')
 await tap('hangar')
 await preview.waitFor()
 assert.equal(await preview.locator('.rocket-piece.absent').count(),10)
 await preview.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
 await shot('hangar')
 await p.setViewportSize(phone)
 await shot('hangar-mobile')
 await tap('close')
 assert.equal((await view()).serial,initial.view.serial)
 await p.setViewportSize(desktop)

 await spend('play','usa1')
 const research=p.locator('.assembly.research')
 await research.waitFor({timeout:24000})
 const before=await view()
 assert.equal(before.prompt.rocket,'research')
 assert.equal(funds(before),1)
 assert.deepEqual(before.prompt.opts.filter(o=>o.part!=null).map(o=>o.part),[0])
 assert.equal(await research.locator('button.part-card').count(),1)
 await shot('research')
 await p.setViewportSize(phone)
 await research.scrollIntoViewIfNeeded()
 await shot('research-mobile')
 await drag(research.locator('.part-card[data-part="0"]'),
   research.locator('.rocket-piece[data-slot="0"]'),'install-mobile')
 await turn()
 const built=await view()
 assert.deepEqual(built.P[0].rocket,[0])
 assert.equal(funds(built),0)
 assert.equal(built.reserve.funding,15)
 await p.locator('.race-summary [data-seat="0"] [data-installed="0"]').waitFor()
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await shot('installed-mobile')
 await p.setViewportSize(desktop)
 await shot('installed')

 await spend('play','usa2')
 await spend('play','usa5')
 const sabotage=p.locator('.assembly.sabotage')
 await sabotage.waitFor({timeout:24000})
 const exposed=await view()
 assert.equal(exposed.prompt.source,'usa5')
 assert.equal(exposed.prompt.rocket,'sabotage')
 assert.deepEqual(exposed.P[1].rocket,[0])
 assert.deepEqual(exposed.prompt.opts.filter(o=>o.part!=null).map(o=>o.part),[0])
 assert.equal(await sabotage.locator('button.rocket-piece').count(),1)
 await drag(sabotage.locator('.rocket-piece[data-slot="0"]'),sabotage.locator('.scrap-part'),'sabotage')
 const after=await view()
 assert.deepEqual(after.P[0].rocket,[0])
 assert.deepEqual(after.P[1].rocket,[])
 assert.deepEqual(after.P[1].reinforced,[0])
 assert.equal(funds(after),funds(exposed)-1)
 await p.goto(new URL('rocket-cards.html',target).href)
 await p.locator('li img').evaluateAll(nodes=>Promise.all(nodes.map(img=>img.decode())))
 assert.equal(await p.locator('li img').count(),10)
 await shot('print')
 if(browser.browserType().name()==='chromium'){
   for(const format of ['A4','Letter']){
     const file=await p.pdf({format,printBackground:true})
     assert.equal((file.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,2)
   }
 }
 assert.deepEqual(errors,[])
 console.log('Space Race archive, setup, rocket preview, paid Engines install and engine sabotage passed')
}catch(error){
 console.error('Space Race status',await view().catch(()=>null).then(v=>[v?.round,v?.phase,v?.prompt]))
 await shot('error')
 throw error
}finally{await browser.close()}
