import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {scenarios} from '../engine.js'
import {collection} from '../rewards.js'

test('Only the winner of the full scenario keeps its Shard, including after reload',()=>{
 const saved=new Map(),host=collection(saved),guest=collection(new Map())
 for(const win of [null,1,2])assert.equal(host.award({mode:'p',win},0),false)
 assert.equal(host.count(),0)
 for(const mode of Object.keys(scenarios)){
   const victory={mode,win:0}
   assert.ok(host.award(victory,0))
   assert.ok(collection(saved).owns(mode))
   assert.equal(host.award(victory,0),false)
   assert.equal(guest.award(victory,1),false)
 }
 assert.equal(host.count(),Object.keys(scenarios).length)
 assert.equal(guest.count(),0)
 assert.ok(guest.award({mode:'b',win:1},1))
 assert.equal(guest.count(),1)
 assert.equal(guest.award({mode:'constructor',win:1},1),false)
 assert.equal(host.award({mode:'f',win:2},2),false)
})
test('Every playable scenario has a physical Shard face and a shared glass back',()=>{
 for(const id of ['back-shard',...Object.keys(scenarios).map(id=>'shard-'+id)]){
   assert.ok(existsSync('faces/'+id+'.webp'),id)
 }
})
