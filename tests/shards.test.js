import test from 'node:test'
import assert from 'node:assert/strict'
import {game,scenarios,starter,validSet,unit,historic} from '../engine.js'
import {cards} from '../cards.js'
import {shards} from '../shards.js'

const teams=(mode,shard,other)=>[0,1].map(i=>({
 name:'Seat '+i,chief:mode==='b'?['bn','bp'][i]:'c'+(i+1),picks:starter.slice(0,mode==='b'?5:10),
 rewind:mode==='s'?null:1,shard:i?other:shard
}))
const start=(shard,other,mode='f')=>game(mode,teams(mode,shard,other),0,0,0)
const use=o=>o.op==='shard',discard=o=>o.op==='discard'
function choose(g,predicate){
 const {i,opts,title}=g.prompt
 const index=opts.findIndex(predicate)
 assert.ok(index>=0,title)
 assert.ok(g.choose(i,index))
 return opts[index]
}
const hand=g=>g.view(0).P[0].hand.map(x=>x.id)
function roundTwo(g){
 while(g.view(0).round===1)choose(g,discard)
 assert.equal(g.view(0).round,2)
 return hand(g)
}

test('Every scenario awards one distinct named Shard that can be equipped in any scenario',()=>{
 assert.deepEqual(Object.keys(shards).sort(),Object.keys(scenarios).sort())
 assert.equal(new Set(Object.values(shards).map(x=>x.name)).size,Object.keys(scenarios).length)
 for(const mode in scenarios)for(const [id,{name,text}] of Object.entries(shards)){
   assert.ok(name&&text)
   const g=start(id,null,mode)
   if(id==='b'){
     assert.ok(!g.prompt.opts.some(use))
     choose(g,discard)
     choose(g,discard)
   }
   const before=g.view(0),option=choose(g,use)
   assert.equal(option.shard,id)
   assert.equal(option.label,name)
   assert.equal(option.sub,text)
   assert.equal(option.free,true)
   assert.equal(g.prompt.shard,id)
   assert.deepEqual(g.view(1).prompt,{i:0})
   choose(g,()=>true)
   const after=g.view(0)
   assert.equal(after.P[0].shardUsed,true)
   assert.equal(g.view(1).P[0].shardUsed,true)
   assert.equal(after.P[0].hand.length,before.P[0].hand.length)
   assert.deepEqual(after.P[1],before.P[1])
   assert.deepEqual(after.E,before.E)
   assert.deepEqual(after.stats,before.stats)
   assert.equal(after.init,before.init)
   assert.equal(after.prompt.i,0)
   assert.equal(after.prompt.kind,'turn')
   assert.ok(!after.prompt.opts.some(use))
   assert.ok(after.prompt.opts.some(o=>o.op==='play'))
 }
})

test('A Shard is optional, stays outside the deck and cannot be stacked or forged as an arbitrary choice',()=>{
 const original=teams('f')
 for(const player of original)delete player.shard
 const plain=game('f',original,0,0,0)
 assert.deepEqual(plain.view(0),start(null,null).view(0))
 assert.ok(!plain.prompt.opts.some(use))
 assert.deepEqual(hand(plain),hand(start('f')))
 for(const shard of ['','__proto__','f,r','new',false,['f'],['f','r'],{id:'f'}]){
   assert.equal(validSet({...original[0],shard},'f'),false)
   assert.throws(()=>start(shard),/Invalid setup/)
 }
 const g=start('s','s')
 const n=g.prompt.opts.findIndex(use)
 assert.equal(g.choose(1,n),false)
 assert.equal(g.choose(0,{index:n,to:0}),false)
 assert.equal(g.choose(0,{index:n,eraseId:1}),false)
 choose(g,use)
 choose(g,()=>true)
 choose(g,discard)
 assert.equal(g.view(1).P[1].shardUsed,false)
 choose(g,use)
 assert.deepEqual(g.view(0).prompt,{i:1})
 choose(g,()=>true)
 choose(g,discard)
 assert.ok(!g.prompt.opts.some(use))
 assert.ok(g.view(0).P.every(p=>p.shardUsed))
})

test('The Oath and The Printed Word offer matching hand targets, draw one and put the exact card last',()=>{
 const [top,...rest]=roundTwo(start())
 for(const id of ['f','p']){
   const g=start(id),before=g.view(0)
   choose(g,use)
   const expected=before.P[0].hand.filter(x=>id==='f'?unit(x):cards[x.k].t==='Event')
   assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.cardId),expected.map(x=>x.id))
   assert.deepEqual(g.prompt.drop,{zone:'deck',i:0})
   choose(g,o=>o.label==='Skip')
   assert.deepEqual(g.view(0).P,before.P)
   choose(g,use)
   const {cardId}=choose(g,()=>true)
   assert.deepEqual(hand(g),[...before.P[0].hand.map(x=>x.id).filter(i=>i!==cardId),top])
   assert.deepEqual(g.view(0).P[0].discard,[])
   assert.deepEqual(roundTwo(g),[...rest,cardId])
   choose(g,discard)
   assert.ok(!g.prompt.opts.some(use))
 }
})

test('Private deck inspection spends the Shard even when the order stays the same',()=>{
 const deck=roundTwo(start()),[a,b,...rest]=deck
 const orders={r:[b,a,...rest],w:[deck.at(-1),...deck.slice(0,-1)],s:[...deck.slice(1),a]}
 for(const id of Object.keys(orders))for(const change of [true,false]){
   const g=start(id)
   const hidden=g.view(1)
   choose(g,use)
   assert.ok(g.view(0).P[0].shardUsed)
   const visible=g.prompt.opts.filter(o=>o.cardId)
   assert.deepEqual(visible.map(o=>o.cardId),id==='r'?[a,b]:id==='w'?[deck.at(-1)]:[a])
   const peer=g.view(1)
   assert.deepEqual(peer.prompt,{i:0})
   assert.deepEqual(peer.log,[hidden.P[0].name+' uses '+shards[id].name+'.',...hidden.log])
   assert.ok(!peer.scene&&!peer.effects.length)
   assert.equal(peer.P[0].deck,deck.length)
   assert.equal(g.choose(1,0),false)
   assert.ok(g.choose(0,change?1:0))
   assert.ok(!g.prompt.opts.some(use))
   assert.deepEqual(roundTwo(g),change?orders[id]:deck)
 }
})

test('The Last Entry returns only a personal non-Historical discard and never draws immediately',()=>{
 const g=start(null,'b')
 roundTwo(g)
 const before=g.view(1)
 assert.equal(before.prompt.i,1)
 const pile=before.P[1].discard
 assert.ok(pile.some(historic))
 assert.ok(before.P[0].discard.length)
 choose(g,use)
 assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.cardId),pile.filter(x=>!historic(x)).map(x=>x.id))
 choose(g,o=>o.label==='Skip')
 assert.ok(!g.view(1).P[1].shardUsed)
 choose(g,use)
 const {cardId}=choose(g,()=>true)
 const after=g.view(1)
 assert.deepEqual(after.P[1].discard,pile.filter(x=>x.id!==cardId))
 assert.deepEqual(after.P[0],before.P[0])
 assert.deepEqual(after.P[1].hand,before.P[1].hand)
 assert.equal(after.P[1].deck,before.P[1].deck+1)
 assert.ok(!after.prompt.opts.some(use))
})

test('There is no free redraw or preview when the personal deck is empty',()=>{
 for(const id of ['f','p','r','s','w']){
   const g=start(id)
   roundTwo(g)
   choose(g,discard)
   assert.equal(g.view(0).P[0].deck,0)
   assert.ok(!g.prompt.opts.some(use))
 }
})
