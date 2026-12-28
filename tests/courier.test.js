import test from 'node:test'
import assert from 'node:assert/strict'
import {cards} from '../cards.js'
import {game} from '../engine.js'
import {queueCaption} from '../cinema.js'
import {canTarget,courierEvent,preview,storyPlan,paintStory} from '../story.js'

test('Courier and Echo use the actual erased Event on both screens',()=>{
 const picks=['d1','d17','d14','d16','d11','d9','d6','d18','d15','d7']
 const players=[0,1].map(i=>({name:'Player '+i,chief:'c'+(i+1),picks,rewind:1}))
 const g=game('f',players,0,1,0,{paced:true})
 function choose(k){
   const {opts,i,kind}=g.prompt
   assert.ok(g.choose(i,opts.findIndex(o=>o.k===k&&(kind!=='turn'||o.op==='play'))),k)
 }
 for(const [keys,event] of [[['d17','f1','d1'],'d17'],[['d16','f1','d18','d1'],'d16']]){
   keys.forEach(choose)
   const id=g.prompt.opts.find(o=>o.k===event).cardId
   choose(event)
   for(const i of [0,1]){
     const {scene}=g.view(i)
     assert.deepEqual(courierEvent(scene),{id,k:event,i:1,kind:'erase'})
     const plan=storyPlan(scene)
     assert.equal(plan.files.main,'films/story/run-d1.webp')
     assert.equal(plan.files.event,'assets/'+event+'.webp')
     assert.ok(queueCaption('Erase',scene).includes(cards[event].n))
     assert.equal(plan.audio,'films/story/courier.mp3')
   }
 }
})

test('Every Event has an intact opening and stays gone through the final hold',()=>{
 for(const [key,card] of Object.entries(cards)){
   assert.equal(canTarget('d1',key),card.t==='Event')
   if(card.t!=='Event')continue
   const scene=preview('d1',key)
   assert.equal(courierEvent(scene).k,key)
   assert.equal(courierEvent({...scene,losses:[{k:key,kind:'purge'}]}),undefined)
   assert.equal(courierEvent({...scene,source:'d7'}),undefined)
   const plan=storyPlan(scene)
   const layers=t=>{
     const seen=[]
     const ctx=new Proxy({canvas:{width:1280,height:720},drawImage(img){seen.push(img.name)}},{get:(o,k)=>o[k]??(()=>{})})
     paintStory(ctx,plan,{main:{width:1672,height:941,name:'main'},event:{width:800,height:600,name:key}},t)
     return seen
   }
   assert.deepEqual(layers(1.2),['main',key])
   for(const t of [2.8,3,3.2,3.36])assert.deepEqual(layers(t),['main'])
 }
})
