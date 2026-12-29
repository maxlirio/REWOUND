// A real, seeded practice game. Stalker waits for the Era to close, then
// travels to the Commander Era after Lafayette resolves and cleanup ends.
import {chromium,webkit} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('shots',{recursive:true})
const phone=!!process.env.WEBKIT
const browser=await (phone?webkit:chromium).launch()
const page=await browser.newPage({
  viewport:phone?{width:390,height:844}:{width:1440,height:900},
  hasTouch:phone,reducedMotion:'no-preference'
})
page.setDefaultTimeout(8000)
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
const shot=name=>page.screenshot({path:'shots/queue-film-'+(phone?'touch':'desktop')+'-'+name+'.jpg'})
const view=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()).view)
const press=button=>phone?button.tap():button.click()
const act=key=>press(page.locator('[data-a="'+key+'"]:visible').first())
const playerTurn=()=>page.waitForFunction(()=>{
  const {prompt}=JSON.parse(window.render_game_to_text()).view
  return prompt?.i===0&&prompt.kind==='turn'&&!document.querySelector('.queue-film')
},null,{timeout:14000})
async function spend(card,op,e){
  await playerTurn()
  const {serial,prompt,P}=await view()
  const id=P[0].hand.find(h=>h.k===card)?.id
  assert.ok(id,card)
  const index=prompt.opts.findIndex(o=>o.op===op&&o.hand===id&&o.e===e)
  assert.ok(index>=0,card+' '+op)
  await act('hand:'+id)
  assert.equal(await page.locator('dialog[open]').count(),0)
  await press(page.locator('.board-actions [data-a="choose:'+index+'"]'))
  await page.waitForFunction(s=>JSON.parse(window.render_game_to_text()).view.serial>s,serial)
}
async function quietEntry(k,e){
  const state=await view()
  assert.ok(state.E[e].rows.some(x=>x.k===k),k+' entered Era '+(e+1))
  assert.equal(state.scene,undefined,k+' should not play an entrance film')
  assert.equal(await page.locator('.queue-film, .theater[open], .flight').count(),0)
  return state
}
async function checkFilm(source,e){
  const location='.era[data-era="'+e+'"] .queue'
  const film=page.locator(location+' .queue-film')
  await film.waitFor({state:'visible'})
  const coords=await film.evaluate(el=>el.getBoundingClientRect().toJSON())
  console.log(source,e,coords.left,coords.right,coords.top,coords.bottom)
  await page.waitForFunction(selector=>{
    const box=document.querySelector(selector)
    if(!box||!(box.querySelector('video')?.currentTime>.57))return false
    const r=box.getBoundingClientRect()
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
  },location+' .queue-film')
  const state=await view()
  assert.equal(state.scene.source,source)
  assert.equal(state.scene.e,e)
  assert.equal(await page.locator('.queue-film').count(),1)
  assert.equal(await page.locator('dialog:modal, .theater[open]').count(),0)
  const queue=await page.locator(location).boundingBox()
  for(const layer of [film,film.locator('canvas:visible,video:visible').first(),film.locator('.skip')]){
    const r=await layer.boundingBox()
    assert.ok(r&&r.width>0&&r.height>0)
    assert.ok(r.x>=queue.x-1&&r.y>=queue.y-1&&
      r.x+r.width<=queue.x+queue.width+1&&r.y+r.height<=queue.y+queue.height+1,
      JSON.stringify({source,queue,r}))
  }
  await shot(source)
  return film
}
// Read both halves on one browser tick so an advancing film can't skew
// the alignment check on a phone or during a slow WebKit screenshot.
async function checkCrossing(film){
  const layout=await film.evaluate(destination=>{
    const origin=document.querySelector('.era[data-era="0"] .queue .queue-pursuit-origin')
    const seam=document.querySelector('.pursuit-seam')
    const rect=el=>el.getBoundingClientRect().toJSON()
    function half(box){
      const canvas=box.matches('canvas')?box:box.querySelector('canvas')
      const pixel=canvas.getContext('2d').getImageData(canvas.width>>1,canvas.height>>1,1,1).data
      return {queue:rect(box.closest('.queue')),picture:rect(canvas),pixel:Array.from(pixel)}
    }
    return {
      left:half(origin),right:half(destination),seam:rect(seam),
      width:innerWidth,height:innerHeight,tracks:document.querySelectorAll('.timeline video').length
    }
  })
  const {left,right,seam,width,height,tracks}=layout
  assert.equal(tracks,1)
  const reason=JSON.stringify(layout)
  for(const {queue,picture,pixel} of [left,right]){
    assert.ok(picture.width>0&&picture.height>0&&pixel[3]>0,reason)
    assert.ok(picture.left>=Math.max(0,queue.left)-1&&picture.right<=Math.min(width,queue.right)+1&&
      picture.top>=Math.max(0,queue.top)-1&&picture.bottom<=Math.min(height,queue.bottom)+1,reason)
  }
  assert.notDeepEqual(left.pixel,right.pixel,'Each Era must show its own half of the painting')
  const x=seam.left+seam.width/2
  const mid=r=>r.top+r.height/2
  assert.ok(seam.width>0&&seam.height>0&&left.picture.right-1<=x&&x<=right.picture.left+1,reason)
  assert.ok(Math.abs(mid(left.picture)-mid(right.picture))<4&&seam.top<mid(left.picture)&&seam.bottom>mid(left.picture),reason)
}
async function skip(film){
  await press(film.locator('.skip'))
  await page.waitForSelector('.queue-film',{state:'detached',timeout:1200})
}
try{
  // Fix both shuffle and bot tie breaks, without mutating the game state.
  await page.addInitScript(()=>{
    crypto.getRandomValues=a=>a.fill(0)
    Math.random=()=>.1
  })
  await page.goto(process.env.TARGET||'http://127.0.0.1:4371/')
  for(const action of ['practice','scenario:f','begin','ready','rewind:1','lockrewind'])await act(action)
  await page.waitForSelector('.handcard')
  await page.waitForTimeout(850)
  await spend('d8','deploy',0)
  assert.equal(await page.locator('.flight.deploy, .queue-film').count(),0)
  await spend('d13','move',1)
  // Wait for the bot's card to land before checking for a silent turn.
  await playerTurn()
  await quietEntry('d9',0)
  await spend('d2','play',0)
  assert.equal((await quietEntry('d2',0)).cur,0)
  await playerTurn()
  await quietEntry('d6',0)
  assert.equal(await page.locator('[data-era="1"] .queue .queued:visible').count(),2)
  // The first film is the bot's resolved mark on Stalker.
  await spend('d3','discard')
  const first=await checkFilm('d4',0)
  assert.equal((await view()).scene.mark.k,'d2')
  const audio=first.locator('video')
  const muted=await audio.evaluate(v=>v.muted)
  await press(first.locator('.volume'))
  assert.equal(await audio.evaluate(v=>v.muted),!muted)
  await act('sound')
  assert.equal(await audio.evaluate(v=>v.muted),muted)
  await skip(first)
  await spend('d6','discard')
  await page.waitForSelector('.queue-step')
  await act('pace:pause')
  await act('pace:next')
  const queued=await checkFilm('f1',0)
  assert.equal((await view()).resolution.stage,'result')
  await skip(queued)
  await act('pace:next')
  assert.equal((await view()).resolution.k,'f2')
  assert.equal(await page.locator('.queue-film, .theater[open]').count(),0)
  // The second card leaves Era I's Queue empty. Its movie must still
  // occupy that box. The rest of the table remains usable during playback.
  await act('pace:next')
  const final=await checkFilm('f2',0)
  await skip(final)
  await act('pace:next')
  const reveal=(await view()).resolution
  assert.equal(reveal.k,'f3')
  assert.equal(reveal.stage,'reveal')
  assert.match(await page.locator('.queue-copy .tag').textContent(),/Securing/)
  await act('pace:next')
  const remote=await quietEntry('f3',1)
  assert.equal(remote.resolution.id,reveal.id)
  assert.equal(remote.resolution.stage,'result')
  assert.match(await page.locator('.queue-copy .tag').textContent(),/Secured/)
  assert.ok(remote.resolution.outcome)
  await act('pace:next')
  const cleanup=await view()
  assert.equal(cleanup.phase,'Cleanup')
  assert.equal(cleanup.prompt.opts[0].label,'Finish cleanup')
  await act('choose:0')
  const pursuit=await checkFilm('d2',1)
  const advanced=await view()
  assert.equal(advanced.round,2)
  assert.equal(advanced.cur,1)
  assert.equal(await page.locator('[data-special="rewind"] [src="faces/x1.webp"]').count(),1)
  assert.equal(await page.locator('.held-rewind').count(),0)
  assert.equal(advanced.scene.moves[0].from,0)
  assert.equal(advanced.scene.moves[0].to,1)
  assert.ok(advanced.E[1].rows.some(x=>x.id===advanced.scene.sourceId))
  assert.match(await pursuit.locator('.film-title').textContent(),/Stalker · I → II/)
  assert.match(await pursuit.locator('video').getAttribute('src'),/pursuit\.mp3/)
  // Snapshot the turn at the actual end of the film. A remote WebKit
  // selector poll can arrive after the bot's 330 ms thinking time.
  await pursuit.locator('video').evaluate(video=>{
    video.addEventListener('ended',()=>{
      window.pursuitEnd={serial:JSON.parse(window.render_game_to_text()).view.serial,time:video.currentTime}
    },{capture:true,once:true})
  })
  await page.waitForFunction(()=>document.querySelector('.queue-film video')?.currentTime>1.36)
  await checkCrossing(pursuit)
  await shot('pursuit')
  await page.waitForFunction(()=>document.querySelector('.queue-film video')?.currentTime>2.42||window.pursuitEnd)
  await shot('pursuit-arrival')
  await page.waitForFunction(()=>window.pursuitEnd)
  const end=await page.evaluate(()=>window.pursuitEnd)
  assert.equal(end.serial,advanced.serial)
  assert.ok(end.time>3)
  await page.waitForSelector('.queue-film[aria-label^="Relentless"]',{state:'detached'})
  assert.equal(await page.locator('.queue-pursuit-origin, .pursuit-seam').count(),0)
  await page.waitForSelector('.queue-film')
  const media=await page.locator('.queue-film video').elementHandle()
  await act('menu')
  await act('leave')
  await page.waitForSelector('#create')
  assert.equal(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).screen),'home')
  assert.equal(await page.locator('.queue-film, .theater[open]').count(),0)
  assert.ok(await media.evaluate(video=>video.paused&&!video.isConnected))
  assert.deepEqual(errors,[])
  console.log('Queue playback, Commander Era routing, natural end, skip and resolution passed')
}catch(error){
  console.log('Queue film state',(await view())?.scene,errors)
  await shot('failure')
  throw error
}finally{await browser.close()}
