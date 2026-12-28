import test from 'node:test'
import assert from 'node:assert/strict'
import {game,starter} from '../engine.js'

function deal(mode='f'){
 const picks=['d17',...starter.slice(1)]
 const players=[0,1].map(i=>({name:'Player '+i,chief:'c'+(i+1),picks,rewind:4}))
 const g=game(mode,players,0,0,0,{paced:true})
 assert.equal(g.choose(0,[]),false)
 const i=g.prompt.opts.findIndex(o=>o.op==='play'&&o.k==='d17')
 assert.ok(g.choose(0,i))
 return g
}

test('Revise History accepts one complete permutation from the deciding player',()=>{
 const g=deal()
 const before=g.view(0),ids=before.E[0].q.map(x=>x.id)
 assert.equal(before.prompt.orderEra,0)
 assert.deepEqual(before.prompt.opts.map(o=>o.cardId),ids)
 assert.deepEqual(g.view(1).prompt,{i:0})
 assert.equal(g.choose(1,ids),false)
 for(const bad of [[],[ids[1]],ids.concat(ids[0]),[ids[1],ids[1]],ids.map(String),[ids[0],before.E[1].q[0].id]]){
   assert.equal(g.choose(0,bad),false)
   assert.deepEqual(g.view(0),before)
 }
 const order=ids.toReversed()
 assert.ok(g.choose(0,order))
 for(const i of [0,1]){
   const v=g.view(i)
   assert.equal(v.serial,before.serial+1)
   assert.deepEqual(v.E[0].q.map(x=>x.id),order)
   assert.equal(v.scene.source,'d17')
 }
 assert.equal(g.choose(0,order),false)
})

test('An unchanged draft has no film, and a fixed Battlefield never moves',()=>{
 const g=deal()
 assert.ok(g.choose(0,g.prompt.opts.map(o=>o.cardId)))
 assert.equal(g.view(0).scene,undefined)
 const war=deal('w')
 assert.deepEqual(war.view(0).E[0].q.map(x=>x.k),['w1','w2'])
 assert.equal(war.prompt.kind,'turn')
 assert.equal(war.view(0).scene,undefined)
})
