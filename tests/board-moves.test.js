import test from 'node:test'
import assert from 'node:assert/strict'
import {game,starter,pool,unit} from '../engine.js'

const deck=['d8','d7','d9','d13','d10','d3','d2','d4','d15','d14']
function start(mode='f',picks=deck,init=0,seed=0){
 const players=[0,1].map(i=>({name:'Seat '+i,chief:'c'+(i+1),picks,rewind:1}))
 return game(mode,players,0,init,seed,{paced:true})
}
function choose(g,match,to){
 const {i,opts,title}=g.prompt,index=opts.findIndex(match)
 assert.ok(index>=0,title)
 assert.ok(g.choose(i,to==null?index:{index,to}))
 return opts[index]
}
const play=(g,k)=>choose(g,o=>o.op==='play'&&o.k===k)
const discard=o=>o.op==='discard'
const inEra=(g,e,id)=>g.view(0).E[e].rows.some(x=>x.id===id)

test('A drag submits only a legal card and Era pair for the acting player',()=>{
 const g=start()
 const {hand}=play(g,'d13')
 const before=g.view(0),index=g.prompt.opts.findIndex(o=>o.cardId===hand)
 assert.deepEqual(g.view(1).prompt,{i:0})
 assert.deepEqual(g.prompt.opts[index].destinations,[1])
 assert.equal(g.choose(1,{index,to:1}),false)
 for(const bad of [null,{},[],{index},{index,to:0},{index,to:2},{index,to:'1'},{index:-1,to:1},{index:0.5,to:1}]){
   assert.equal(g.choose(0,bad),false)
 }
 assert.deepEqual(g.view(0),before)
 assert.ok(g.choose(0,{index,to:1}))
 const v=g.view(0)
 assert.equal(v.serial,before.serial+1)
 assert.ok(inEra(g,1,hand))
 assert.deepEqual(v.scene.moves,[{id:hand,k:'d13',i:0,from:0,to:1,via:'d13'}])
 assert.deepEqual(v.scene,g.view(1).scene)
 assert.equal(g.choose(1,{index:0,to:0}),false)
})

test('Temporal Manipulation can drag an opposing card or use two separate taps',()=>{
 function open(){
   const g=start()
   const payment=g.view(0).P[0].hand.find(x=>x.k!=='d8')
   choose(g,o=>discard(o)&&o.hand===payment.id)
   const {hand}=play(g,'d2')
   const source=play(g,'d8')
   assert.deepEqual(g.prompt.opts.find(o=>o.cardId===hand).destinations,[1,2,3,4])
   return {g,hand,source}
 }
 const {g,hand,source}=open(),taps=open().g
 choose(g,o=>o.cardId===hand,4)
 choose(taps,o=>o.cardId===hand)
 assert.equal(taps.prompt.movingId,hand)
 assert.deepEqual(taps.prompt.opts.map(o=>o.e),[1,2,3,4])
 choose(taps,o=>o.e===4)
 assert.ok(inEra(g,4,hand))
 assert.ok(g.view(0).P[0].discard.some(x=>x.id===source.hand))
 for(const i of [0,1]){
   const {serial,...drag}=g.view(i),{serial:n,...tap}=taps.view(i)
   assert.equal(serial+1,n)
   assert.deepEqual(drag,tap)
 }
})

test('Targets show the actual source and return to the correct player’s discard',()=>{
 const g=start()
 choose(g,discard)
 const victim=play(g,'d2'),source=play(g,'d7')
 assert.equal(g.prompt.originId,source.hand)
 const target=g.prompt.opts.find(o=>o.cardId===victim.hand)
 assert.deepEqual(target.drop,{zone:'discard',i:1})
 assert.equal(g.choose(0,{index:0,to:1}),false)
 choose(g,o=>o===target)
 assert.ok(g.view(1).P[1].discard.some(x=>x.id===victim.hand))
})

test('A friendly erasure accepts exactly one legal victim and pays the chosen discard once',()=>{
 function open(){
   const g=start()
   const victim=play(g,'d7')
   const opponent=play(g,'d2')
   choose(g,o=>o.op==='deploy')
   choose(g,discard)
   return {g,victim:victim.hand,opponent:opponent.hand}
 }
 const {g,victim,opponent}=open(),before=g.view(0)
 const index=g.prompt.opts.findLastIndex(o=>o.op==='erase')
 const cost=g.prompt.opts[index]
 assert.deepEqual(cost.eraseIds,[victim,before.P[0].chief.id])
 for(const invalid of [
   {index,eraseId:opponent},{index,eraseId:cost.hand},{index,eraseId:victim,to:0},
   {index,eraseId:String(victim)},{index:g.prompt.opts.findIndex(discard),eraseId:victim}
 ])assert.equal(g.choose(0,invalid),false)
 assert.deepEqual(g.view(0),before)
 assert.ok(g.choose(0,{index,eraseId:victim}))
 const after=g.view(0)
 assert.equal(after.serial,before.serial+1)
 assert.equal(after.P[0].hand.length,before.P[0].hand.length-1)
 assert.deepEqual(after.P[0].discard.slice(-2).map(x=>x.id),[cost.hand,victim])
 assert.ok(inEra(g,0,opponent))
 assert.equal(after.scene.cast[0].id,victim)
 const taps=open().g
 assert.ok(taps.choose(0,index))
 assert.deepEqual(taps.prompt.opts.map(o=>o.cardId),cost.eraseIds)
 choose(taps,o=>o.cardId===victim)
 for(const seat of [0,1]){
   const {serial,...drag}=g.view(seat),{serial:n,...tap}=taps.view(seat)
   assert.equal(serial+1,n)
   assert.deepEqual(drag,tap)
 }
})

test('A draw choice exposes only the active seat’s hand and its own Deck',()=>{
 const g=start()
 play(g,'d3')
 assert.deepEqual(g.prompt.drop,{zone:'deck',i:0})
 assert.deepEqual(g.prompt.opts.map(o=>o.cardId),g.view(0).P[0].hand.map(x=>x.id))
 assert.deepEqual(g.view(1).prompt,{i:0})
 const old=g.view(0).P[0]
 choose(g,o=>o.cardId===old.hand[0].id)
 assert.equal(g.view(0).P[0].deck,old.deck+1)
})

test('Safe Passage returns a Commander to its zone and offers a move or stay',()=>{
 const g=start('f',starter,1,77)
 choose(g,o=>o.op==='deploy')
 choose(g,o=>o.op==='deploy')
 choose(g,discard)
 choose(g,o=>o.op==='move')
 choose(g,discard)
 choose(g,o=>o.op==='play'&&o.k==='d2'&&o.e===1)
 choose(g,o=>o.op==='action'&&o.k==='c2')
 const {P}=g.view(1)
 assert.equal(g.prompt.originId,P[1].chief.id)
 const card=g.prompt.opts.find(o=>o.cardId===P[0].chief.id)
 assert.deepEqual(card.drop,{zone:'commander',i:0})
 choose(g,o=>o===card)
 assert.equal(g.prompt.movingId,P[1].chief.id)
 assert.deepEqual(g.prompt.opts.map(o=>o.e),[1,undefined])
 choose(g,o=>o.e===1)
 assert.ok(g.view(1).P[0].zone)
 assert.equal(g.view(1).P[1].deployed,1)
})

// Advance using only real choices and Queue reveals.
function until(g,match,policy=()=>false){
 for(let n=0;n<160&&g.prompt;n++){
   const p=g.prompt,v=g.view(p.i??0)
   if(p.kind==='queue'){assert.ok(g.advance(v.serial));continue}
   const found=p.opts.find(match)
   if(found)return found
   const option=p.opts.find(o=>policy(o,p,v))||
     p.opts.find(o=>discard(o)||o.op==='end'||['Skip','Finish cleanup','Command Zone'].includes(o.label))||p.opts[0]
   choose(g,o=>o===option)
 }
 assert.fail('No matching board choice')
}

test('Air support permits one free adjacent drag and preserves the hand',()=>{
 const g=start('w')
 const fighter=until(g,o=>o.free&&o.k==='fighter')
 const i=g.prompt.i,before=g.view(i)
 assert.equal(fighter.movingId,fighter.actionId)
 assert.deepEqual(fighter.destinations,[1,3])
 choose(g,o=>o===fighter,1)
 assert.ok(inEra(g,1,fighter.movingId))
 assert.deepEqual(g.view(i).P[i].hand,before.P[i].hand)
 assert.equal(g.prompt.i,i)
 assert.ok(!g.prompt.opts.some(o=>o.free&&o.actionId===fighter.actionId))
})

const shardDeck=[...pool.filter(k=>!unit({k})),'d11','d12']
test('A Kairos 2.0 drag to Era I spends Funding and marks the exact target for purge',()=>{
 const g=start('s',shardDeck)
 const target=until(g,o=>o.k==='s5'&&o.destinations,(o,p,v)=>
   v.round===3&&p.source==='funding'&&o.label.startsWith('Leave all')||
   v.round===4&&o.op==='action'&&o.k==='s6')
 assert.deepEqual(target.destinations,[0,1,3,4])
 const supply=g.view(0).reserve.funding
 choose(g,o=>o===target,0)
 assert.equal(g.view(0).reserve.funding,supply+1)
 assert.ok(inEra(g,0,target.cardId))
 assert.equal(g.view(0).scene.moves[0].id,target.cardId)
 until(g,o=>o.op==='play'&&g.view(0).round>4)
 assert.ok(g.view(0).ban.some(x=>x.id===target.cardId))
})

test('Dr. Eames drags only to earlier Eras, pays once and leaves the turn open',()=>{
 const g=start('s',shardDeck)
 const target=until(g,o=>o.k==='s7'&&o.destinations,(o,p,v)=>p.i===0&&(
   v.round===2&&o.op==='deploy'||v.round<4&&o.op==='move'&&o.e===v.round||
   v.round===4&&o.free&&o.k==='s7'))
 assert.deepEqual(target.destinations,[0,1,2])
 const before=g.view(0)
 choose(g,o=>o===target,0)
 const after=g.view(0)
 assert.ok(inEra(g,0,target.cardId))
 assert.equal(after.reserve.funding,before.reserve.funding+1)
 assert.deepEqual(after.P[0].hand,before.P[0].hand)
 assert.equal(after.prompt.i,0)
 assert.ok(!after.prompt.opts.some(o=>o.free&&o.k==='s7'))
})

test('Carry Funding identifies the visible stack and offers each quantity once',()=>{
 const g=start('s',shardDeck)
 until(g,o=>o.k==='funding'&&o.count>0)
 const p=g.prompt,{id,to}=p.carry
 const before=g.view(p.i)
 const mine=v=>v.E[0].rows.filter(x=>x.i===p.i&&x.k==='funding')
 const coins=mine(before)
 assert.ok(coins.length>1)
 assert.equal(id,coins[0].id)
 assert.equal(to,1)
 assert.deepEqual(p.opts.map(o=>o.count),Array.from({length:coins.length+1},(_,i)=>coins.length-i))
 assert.deepEqual(g.view(1-p.i).prompt,{i:p.i})
 choose(g,o=>o.count===1)
 const after=g.view(p.i)
 assert.equal(mine(after).length,coins.length-1)
 assert.ok(inEra(g,to,id))
 assert.equal(after.reserve.funding,before.reserve.funding)
})

test('Reinforcement choices identify the token and its legal Era for each seat',()=>{
 const g=start('w')
 const offer=until(g,o=>o.reinforce==='infantry'&&o.e===0)
 const {i}=g.prompt
 assert.equal(offer.label,'Deploy two Infantry')
 const reserve=g.view(i).reserve.infantry
 choose(g,o=>o===offer)
 assert.equal(g.view(i).reserve.infantry,reserve-2)
 assert.equal(g.prompt.i,1-i)
 assert.equal(g.prompt.opts[0].reinforce,'infantry')
 assert.equal(g.prompt.opts[0].e,1)
 choose(g,o=>o.label==='Skip')
 assert.equal(g.view(i).reserve.infantry,reserve-2)
 until(g,o=>o.reinforce==='armor')
 assert.deepEqual(g.prompt.opts.map(o=>[o.reinforce,o.e]),[['infantry',2],['armor',3]])
})
