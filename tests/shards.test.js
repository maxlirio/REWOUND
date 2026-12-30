import test from 'node:test'
import assert from 'node:assert/strict'
import {game,scenarios,pool,validSet,historic,token,rev} from '../engine.js'
import {shards} from '../shards.js'

// Arrange a reproducible opening through deck selection alone. Reformation
// and Black Death add scenario cards to the shuffled deck.
function teams(mode,shard,other){
 return [0,1].map(i=>({
   name:'Seat '+i,chief:mode==='b'?['bn','bp'][i]:['c1','c3'][i],
   picks:pool.slice(0,mode==='b'?5:10),rewind:mode==='s'?null:1,shard:i?other:shard
 }))
}
function start(shard,opening=[],opposing=[],{other,mode='f',paced=false}={}){
 const players=teams(mode,shard,other),seed=mode==='b'?6:0
 const deal=game(mode,players,0,0,seed)
 for(const [i,wanted] of [opening,opposing].entries()){
   const slots=deal.view(i).P[i].hand.map(x=>pool.indexOf(x.k)).filter(n=>n>=0)
   const picks=players[i].picks
   assert.ok(slots.length>=wanted.length)
   const rest=pool.filter(k=>!wanted.includes(k))
   for(let n=0;n<picks.length;n++)picks[n]=wanted[slots.indexOf(n)]??rest.shift()
 }
 return game(mode,players,0,0,seed,{paced})
}
const use=o=>o.op==='shard',discard=o=>o.op==='discard',skip=o=>o.label==='Skip'
const play=(k,e=0)=>o=>o.op==='play'&&o.k===k&&o.e===e
const card=k=>o=>o.k===k&&o.cardId!=null
function choose(g,predicate,to){
 const {i,opts,title}=g.prompt,index=opts.findIndex(predicate)
 assert.ok(index>=0,title+' · '+String(predicate))
 assert.ok(g.choose(i,to==null?index:{index,to}))
 return opts[index]
}
function roundTwo(g){
 for(let n=0;g.view(0).round===1;n++){
   assert.ok(n<50)
   const opts=g.prompt.opts
   const pass=o=>discard(o)||o.op==='end'||o.label==='Finish cleanup'||skip(o)
   choose(g,opts.some(pass)?pass:()=>true)
 }
 assert.equal(g.view(0).round,2)
}
function checkUsed(g,i=0){
 const v=g.view(i)
 assert.ok(v.P[i].shardUsed)
 assert.ok(g.view(1-i).P[i].shardUsed)
 assert.equal(v.prompt.i,i)
 assert.equal(v.prompt.kind,'turn')
 assert.ok(!v.prompt.opts.some(use))
 assert.ok(v.prompt.opts.some(o=>o.op==='play'))
 return v
}

test('Every scenario has its own distinct Shard, optional and outside both decks',()=>{
 assert.deepEqual(Object.keys(shards).sort(),Object.keys(scenarios).sort())
 assert.equal(new Set(Object.values(shards).map(s=>s.name)).size,Object.keys(scenarios).length)
 const original=teams('f')
 for(const player of original)delete player.shard
 const plain=game('f',original,0,0,0)
 assert.deepEqual(plain.view(0),start(null).view(0))
 assert.ok(!plain.prompt.opts.some(use))
 assert.deepEqual(plain.view(0).P[0].hand,start('w').view(0).P[0].hand)
 for(const shard of ['','__proto__','f,r','new',false,['f'],['f','r'],{id:'f'}]){
   assert.equal(validSet({...original[0],shard},'f'),false)
   assert.throws(()=>start(shard),/Invalid setup/)
 }
})

// Play each reward in every scenario, including where unit discards are illegal.
for(const mode in scenarios)test('All earned Shards work in '+scenarios[mode][0]+' without spending the turn',()=>{
 for(const [id,{name,text}] of Object.entries(shards)){
   const g=start(id,['d1','d2','d4','d8'],['d1','d7','d3'],{mode})
   assert.equal(g.prompt.opts.some(use),id==='w')
   switch(id){
    case 'f':
     choose(g,play('d2'));choose(g,play('d1'))
     assert.ok(!g.prompt.opts.some(use))
     choose(g,play('d8'));choose(g,card('d1'),3);choose(g,discard)
     break
    case 'r':
     choose(g,play('d1'));choose(g,o=>o.op==='deploy')
     assert.ok(!g.prompt.opts.some(use))
     choose(g,play('d2'));choose(g,discard)
     break
    case 'p':choose(g,o=>discard(o)&&o.k==='d4');choose(g,play('d1'));break
    case 's':choose(g,play('d1'));choose(g,discard);break
    case 'b':choose(g,play('d1'));choose(g,play('d1'));break
    case 'w':break
    default:assert.fail('Add the cross-scenario play for '+name)
   }
   const before=g.view(0),move=choose(g,use)
   assert.ok(name&&text)
   assert.equal(move.shard,id)
   assert.equal(move.label,name)
   assert.equal(move.sub,text)
   assert.equal(move.free,true)
   if(id!=='w'){
     assert.equal(g.prompt.shard,id)
     assert.deepEqual(g.view(1).prompt,{i:0})
     assert.equal(g.choose(1,0),false)
     choose(g,skip)
     assert.deepEqual(g.view(0).P,before.P)
     assert.deepEqual(g.view(0).E,before.E)
     choose(g,use)
     const targets=g.prompt.opts.filter(o=>o.cardId!=null)
     assert.equal(targets.length,1,id)
     choose(g,o=>o===targets[0],id==='s'?4:undefined)
     if(id==='p')choose(g,card('d1'))
     if(id==='b')choose(g,card('d1'))
   }
   const after=checkUsed(g)
   assert.deepEqual(after.P[0].hand,before.P[0].hand)
   assert.equal(after.P[0].deck,before.P[0].deck)
   assert.deepEqual(after.reserve,before.reserve)
   assert.equal(after.init,before.init)
   const row=after.E[0].rows
   if(id==='f'){
     assert.ok(!after.E[3].rows.length)
     assert.ok(after.P[1].discard.some(x=>x.id===before.E[3].rows[0].id))
     assert.deepEqual(after.ban,[])
   }
   if(id==='r')assert.ok(row.some(x=>x.i===1&&x.muted&&x.power===0))
   if(id==='p'){
     assert.equal(row[0].power,0)
     assert.deepEqual(after.ban.map(x=>x.id),[before.P[0].discard[0].id])
     assert.deepEqual(after.P[0].discard,[])
   }
   if(id==='s')assert.equal(after.E[4].rows[0].id,before.E[0].rows[0].id)
   if(id==='b'){
     assert.deepEqual(row,[])
     assert.deepEqual(after.ban.map(x=>x.id),before.E[0].rows.map(x=>x.id))
     assert.deepEqual(after.P.map(p=>p.discard),[[],[]])
   }
   if(id==='w'){
     assert.deepEqual(after.stats,before.stats)
     assert.deepEqual(after.P[0].discard,[])
     assert.equal(row[0].k,'armor')
     assert.ok(row[0].temporary&&token(row[0])&&!historic(row[0]))
     assert.deepEqual(after.E[0].power,[2,0])
   }
 }
})

test('The Guillotine allows a bodyguard to substitute and does not purge either card',()=>{
 const g=start(null,['d1','d2','d4','d6','d7'],[],{other:'f',mode:'r'})
 choose(g,play('d1'));choose(g,o=>o.op==='deploy');choose(g,o=>o.op==='deploy')
 roundTwo(g)
 // Both Commanders in Era I can play Temporal Manipulation there in round two.
 for(const k of ['r1','d1']){
   choose(g,play('d8'));choose(g,card(k),3)
 }
 assert.equal(g.view(1).cur,1)
 choose(g,o=>o.op==='end')
 choose(g,use)
 assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.k),['d1'])
 choose(g,card('d1'))
 assert.equal(g.prompt.i,0)
 assert.equal(g.prompt.source,'r1')
 choose(g,o=>o.k==='r1')
 const result=checkUsed(g,1)
 assert.deepEqual(result.E[3].rows.map(x=>x.k),['d1'])
 assert.ok(result.P[1].discard.some(x=>x.k==='r1'))
 assert.deepEqual(result.ban,[])
})

test('The Conspiracy stops a Commander Action for one round without removing the Commander',()=>{
 const g=start('r',['d1','d11'])
 choose(g,play('d1'));choose(g,o=>o.op==='deploy')
 assert.ok(!g.prompt.opts.some(use))
 choose(g,play('d11'))
 const action=o=>o.op==='action'&&o.k==='c3'
 assert.ok(g.prompt.opts.some(action))
 choose(g,discard);choose(g,use);choose(g,card('c3'));choose(g,discard)
 assert.ok(!g.prompt.opts.some(action))
 assert.equal(g.view(1).P[1].deployed,0)
 roundTwo(g)
 const v=g.view(1),commander=v.E[0].rows.find(x=>x.k==='c3')
 assert.ok(!commander.muted)
 assert.equal(commander.power,2)
 assert.ok(g.prompt.opts.some(action))
})

test('Armored Column is a one-use reinforcement for a tied or trailing player, including either seat',()=>{
 const g=start('w',[],[],{other:'w',mode:'w'})
 const index=g.prompt.opts.findIndex(use)
 assert.equal(g.choose(1,index),false)
 assert.equal(g.choose(0,{index,to:0}),false)
 assert.equal(g.choose(0,{index,eraseId:1}),false)
 choose(g,use);choose(g,discard)
 assert.equal(g.view(1).P[1].shardUsed,false)
 choose(g,use)
 const v=checkUsed(g,1)
 assert.deepEqual(v.E[0].power,[2,2])
 assert.equal(v.reserve.armor,2)
 choose(g,discard)
 assert.ok(!g.prompt.opts.some(use))
 roundTwo(g)
 const next=g.view(0)
 assert.equal(next.reserve.armor,2)
 assert.ok(next.P.every(p=>p.shardUsed))
 assert.ok(!next.E.some(b=>[...b.rows,...b.q].some(x=>x.temporary)))
 assert.ok(!next.P.flatMap(p=>p.discard).some(x=>x.temporary))
 assert.ok(!next.ban.some(x=>x.temporary))
 const ahead=start('w',['d9'])
 choose(ahead,play('d9'));choose(ahead,discard)
 assert.ok(!ahead.prompt.opts.some(use))
})

test('Assassin and Time Lance remove temporary Armor without adding to reserves, Queues or discards',()=>{
 for(const k of ['d7','d14']){
   const g=start('w',[],[k],{mode:'w'})
   const before=g.view(0)
   choose(g,use);choose(g,discard);choose(g,play(k));choose(g,card('armor'))
   const after=g.view(0)
   assert.deepEqual(after.reserve,before.reserve)
   assert.deepEqual(after.E[0].q,before.E[0].q)
   assert.ok(!after.E[0].rows.some(x=>x.k==='armor'))
   assert.ok(!after.P.flatMap(p=>p.discard).some(x=>x.k==='armor'))
   assert.deepEqual(after.ban,[])
 }
})

test('The Printed Word cannot replay False Dawn, other Events or Events with no legal target',()=>{
 const g=start('p',['d19','d14','d4','d8'],['d1','d2','d9','d11'])
 for(const k of ['d19','d14','d4','d8']){
   assert.ok(!g.prompt.opts.some(use))
   choose(g,o=>discard(o)&&o.k===k)
   choose(g,k==='d8'?play('d11'):discard)
 }
 choose(g,use)
 assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.k),['d4','d8'])
 const {cardId}=choose(g,card('d8'))
 choose(g,card('d11'),4)
 const v=checkUsed(g)
 assert.equal(v.E[4].rows[0].k,'d11')
 assert.deepEqual(v.ban.map(x=>x.id),[cardId])
 assert.ok(!v.P[0].discard.some(x=>x.id===cardId))
})

test('The Printed Word resolves Borrowed Time privately and purges only after putting a card back',()=>{
 const g=start('p',['d3'])
 choose(g,o=>discard(o)&&o.k==='d3');choose(g,discard)
 const before=g.view(0)
 choose(g,use)
 const {cardId}=choose(g,card('d3'))
 assert.equal(g.view(0).P[0].hand.length,before.P[0].hand.length+2)
 assert.deepEqual(g.view(1).prompt,{i:0})
 assert.equal(g.view(0).ban.length,0)
 choose(g,o=>o.cardId!=null)
 const after=checkUsed(g)
 assert.equal(after.P[0].hand.length,before.P[0].hand.length+1)
 assert.equal(after.P[0].deck,before.P[0].deck-1)
 assert.deepEqual(after.ban.map(x=>x.id),[cardId])
})

test('First Light restricts drag and tap to valid directions, with no Commander or enemy targets',()=>{
 const g=start('s',['d1','d8'],['d11'])
 choose(g,play('d1'));choose(g,play('d11'))
 choose(g,o=>o.op==='deploy'&&o.hand!==g.view(0).P[0].hand.find(x=>x.k==='d8').id)
 choose(g,discard);choose(g,use)
 assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.k),['d1'])
 assert.deepEqual(g.prompt.opts.find(card('d1')).destinations,[1,2,3,4])
 choose(g,skip);choose(g,play('d8'));choose(g,card('d1'),3);choose(g,discard)
 choose(g,use)
 const index=g.prompt.opts.findIndex(card('d1'))
 assert.deepEqual(g.prompt.opts[index].destinations,[0])
 assert.equal(g.choose(0,{index,to:2}),false)
 assert.equal(g.choose(0,{index,to:3}),false)
 choose(g,card('d1'))
 if(g.prompt.kind==='choice')choose(g,o=>o.e===0)
 assert.equal(checkUsed(g).E[3].rows.length,0)
})

test('The Last Entry requires targets on both sides in the Current Era, regardless of the discard',()=>{
 const g=start('b',['d1','d2','d8'],['d11','d9'],{other:'b'})
 choose(g,o=>discard(o)&&o.k==='d1');choose(g,play('d11'))
 assert.ok(!g.prompt.opts.some(use))
 choose(g,play('d2'))
 assert.ok(g.prompt.opts.some(use))
 choose(g,play('d9'))
 assert.ok(g.prompt.opts.some(use))
 choose(g,play('d8'));choose(g,card('d11'),1)
 assert.ok(!g.prompt.opts.some(use))
 choose(g,discard)
 assert.ok(!g.prompt.opts.some(use))
 assert.equal(g.view(0).P[0].shardUsed,false)
})

test('The Last Entry uses printed Power and never targets Commanders or units with 0 or 2 printed Power',()=>{
 const g=start('b',['d1','d9','d4'],['d2','d4','d12'])
 choose(g,play('d1'));choose(g,play('d2'))
 choose(g,play('d9'));choose(g,play('d12'))
 choose(g,play('d4'));choose(g,card('d2'))
 choose(g,play('d4'));choose(g,card('d1'))
 const deploy=o=>o.op==='deploy'
 choose(g,deploy);choose(g,deploy)
 const before=g.view(0)
 assert.equal(before.E[0].rows.length,6)
 assert.ok(before.E[0].rows.filter(x=>['d1','d2'].includes(x.k)).every(x=>x.power===0))
 choose(g,use)
 for(const k of ['d1','d2']){
   assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.k),[k])
   choose(g,card(k))
 }
 assert.deepEqual(checkUsed(g).ban.map(x=>x.k),['d1','d2'])
})

test('The Last Entry can skip either choice and publishes both purges only after selecting the opponent',()=>{
 const g=start(null,['d1','d2'],['d1','d11'],{other:'b',paced:true})
 choose(g,play('d1'));choose(g,play('d11'))
 choose(g,play('d2'));choose(g,play('d1'));choose(g,discard)
 const before=g.view(1),ids=side=>before.E[0].rows.filter(x=>x.i===side).map(x=>x.id)
 const unchanged=()=>{
   const v=g.view(1)
   for(const field of ['P','E','log','ban','stats'])assert.deepEqual(v[field],before[field])
   assert.deepEqual(v.effects,[])
   assert.equal(v.scene,undefined)
 }
 const choices=side=>{
   assert.equal(g.prompt.i,1)
   assert.equal(g.prompt.shard,'b')
   assert.deepEqual(g.prompt.drop,{zone:'purged'})
   assert.deepEqual(g.prompt.opts.filter(o=>o.cardId).map(o=>o.cardId),ids(side))
   assert.deepEqual(g.view(0).prompt,{i:1})
   assert.equal(g.choose(0,0),false)
   unchanged()
 }
 choose(g,use);choices(1);choose(g,skip);unchanged()
 choose(g,use);choices(1);choose(g,card('d11'));choices(0);choose(g,skip);unchanged()
 choose(g,use);choices(1)
 const friendly=choose(g,card('d1')).cardId
 choices(0)
 const opposing=choose(g,card('d2')).cardId
 const result=checkUsed(g,1)
 assert.deepEqual(result.ban.map(x=>x.id),[friendly,opposing])
 assert.deepEqual(result.effects.map(x=>[x.kind,x.id,x.i,x.e]),[['purge',friendly,1,0],['purge',opposing,0,0]])
 assert.deepEqual(result.effects,g.view(0).effects)
 assert.deepEqual(result.E[0].rows.map(x=>x.id),[ids(0)[0],ids(1)[0]])
})

test('First Light respects the three-Revisionist limit',()=>{
 const g=start('s',['d1','d11','d2','d12','d13'])
 choose(g,play('d1'));choose(g,discard)
 choose(g,play('d13'));choose(g,card('d1'),1);choose(g,discard)
 for(const k of ['d11','d2']){
   choose(g,play(k));choose(g,discard)
 }
 assert.equal(g.view(0).E[0].rows.filter(rev).length,3)
 choose(g,use)
 assert.ok(!g.prompt.opts.some(card('d1')))
})

test('A free ability after spending a card does not reopen the Shard window',()=>{
 const g=start('w',['d6','d4','d3','d2','d8'],['d9'])
 choose(g,o=>o.op==='deploy'&&o.hand===g.view(0).P[0].hand.find(x=>x.k==='d4').id)
 choose(g,play('d9'))
 choose(g,o=>o.op==='move'&&o.hand===g.view(0).P[0].hand.find(x=>x.k==='d3').id)
 choose(g,discard)
 assert.ok(g.prompt.opts.some(use))
 choose(g,play('d6'))
 assert.ok(g.prompt.opts.some(o=>o.op==='free'))
 assert.ok(!g.prompt.opts.some(use))
 assert.equal(g.view(0).P[0].shardUsed,false)
 choose(g,o=>o.op==='end');choose(g,discard)
 assert.ok(g.prompt.opts.some(use))
})

test('The Guillotine reveals a single matching scaffold victim to both players after the choice',()=>{
 const g=start('f',['d2','d8'],['d1','d11'],{paced:true})
 choose(g,discard);choose(g,play('d1'))
 choose(g,play('d8'));choose(g,card('d1'),3);choose(g,play('d11'))
 const target=g.view(0).E[3].rows[0]
 choose(g,use)
 assert.equal(g.view(1).scene,undefined)
 choose(g,card('d1'))
 const v=checkUsed(g)
 assert.deepEqual(v.scene,g.view(1).scene)
 assert.equal(v.scene.kind,'terror')
 assert.equal(v.scene.e,3)
 assert.deepEqual(v.scene.cast.map(x=>x.id),[target.id])
})
