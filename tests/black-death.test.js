import test from 'node:test'
import assert from 'node:assert/strict'
import {game,validSet,starter,blackChiefs,blackDeck,chiefs,cmd,rev,isCitizen,historic} from '../engine.js'

const teams=(red=0)=>[0,1].map(i=>({name:i===red?'Red':'Blue',chief:i===red?'bn':'bp',picks:starter.slice(0,5),rewind:3}))
const keys=xs=>xs.map(x=>x.k)
const take=k=>o=>o.k===k
const action=k=>o=>o.op==='action'&&o.k===k
const play=(k,e)=>o=>o.op==='play'&&o.k===k&&(e==null||o.e===e)
const deploy=o=>o.op==='deploy'
const chooseDefault=o=>o.op==='discard'||o.op==='end'||['Finish cleanup','Skip','Stay','Command Zone'].includes(o.label)

// Only use public choices and real Queue steps. A policy can pass a
// predicate, a button label, or leave the optional effects alone.
function match(policy=()=>{},{seed=0,red=0,init=0,paced=true}={}){
  const g=game('b',teams(red),red,init,seed,{paced}),states=[]
  for(let n=0;n<300;n++){
    const p=g.prompt,v=g.view(p?.i??0)
    states.push(v)
    if(!p)break
    if(p.kind==='queue'){
      assert.deepEqual(v.resolution,g.view(1).resolution)
      assert.ok(g.advance(v.serial))
      continue
    }
    const find=fn=>p.opts.some(fn)?fn:null
    const wanted=policy(v,p,find)??find(chooseDefault)
    const index=wanted?p.opts.findIndex(typeof wanted==='string'?o=>o.label===wanted:wanted):0
    assert.ok(index>=0,p.title+' · '+String(wanted))
    assert.ok(g.choose(p.i,index))
  }
  const last=states.at(-1)
  assert.ok([0,1].includes(last.win))
  return {states,last,
    result:k=>states.find(v=>v.resolution?.k===k&&v.resolution.stage==='result'),
    film:k=>states.find(v=>v.scene?.source===k),
    prompts:k=>states.filter(v=>v.prompt?.source===k)}
}

test('The two sides have fixed Commanders and decks, five distinct picks and one Rewind',()=>{
  const base=teams()[0]
  assert.ok(validSet(base,'b')&&!validSet(base,'s'))
  for(const override of [{chief:'c1'},{picks:starter},{picks:Array(5).fill('d1')},{picks:blackDeck('bn')},{rewind:null}])
    assert.equal(validSet({...base,...override},'b'),false)
  assert.throws(()=>game('b',teams(),1,0,0),/Invalid/)
  assert.deepEqual(blackChiefs,['bn','bp'])
  for(const k of blackChiefs){
    assert.ok(cmd({k})&&rev({k})&&!historic({k})&&!chiefs.includes(k))
    assert.deepEqual(blackDeck(k),[1,2,3,4,5].map(n=>k+n))
    for(const key of blackDeck(k)){
      assert.equal(rev({k:key}),key.endsWith('4'))
      assert.ok(!historic({k:key})&&!isCitizen({k:key}))
    }
  }
  for(const red of [0,1]){
    const g=game('b',teams(red),red,1,3)
    const queue=g.view(0).E.flatMap(b=>b.q)
    assert.deepEqual(keys(queue),Array.from({length:10},(_,i)=>'b'+(i+1)))
    assert.ok(queue.every(x=>historic(x)&&isCitizen(x)&&!rev(x)))
    for(const i of [0,1]){
      const player=g.view(i).P[i],opponentView=g.view(1-i).P[i]
      assert.equal(player.hand.length,5)
      assert.equal(player.deck,5)
      assert.deepEqual(player.rew,[3])
      assert.ok(player.hand.every(x=>x.o===i&&[...base.picks,...blackDeck(player.chief.k)].includes(x.k)))
      assert.equal(opponentView.hand,5)
      assert.equal(opponentView.historicalInHand,0)
    }
  }
})

test('Rewind keeps both players’ Legacies in play and out of the Historical Queue',()=>{
  const {states}=match((v,p,find)=>{
    if(v.round===4&&p.kind==='turn')return find(play('bn1'))||find(play('bp1'))||find(o=>o.op==='rewind')
  },{seed:7})
  const n=states.findIndex(v=>v.effects.some(f=>f.kind==='rewind'))
  assert.ok(n>0)
  const before=states[n-1].E[3],after=states[n].E[3]
  assert.equal(states[n].cur,2)
  assert.deepEqual(keys(before.rows).sort(),['bn1','bp1'])
  assert.deepEqual(after.rows,before.rows)
  assert.deepEqual(after.q,before.q)
})

test('A Clean Slate can wait for a later Secure, while a prevented attempt spends the round',()=>{
  const {prompts,result,last}=match((v,p,find)=>{
    if(v.round===1&&p.i===1&&p.kind==='turn')return find(play('bp1'))
    if(p.source==='bA'&&v.round===1)return take('b1')
    if(p.source==='bA'&&v.round===3)return find(take('b6'))
    if(p.source==='bp1'||p.source==='b5')return o=>o.label.startsWith('Erase')
  },{seed:2})
  assert.deepEqual(prompts('bA').filter(v=>v.round<=3).map(v=>v.resolution.k),['b1','b5','b6'])
  assert.equal(prompts('bp1')[0].prompt.i,1)
  assert.equal(prompts('b5')[0].prompt.i,0)
  for(const [target,protector] of [['b1','bp1'],['b6','b5']]){
    const v=result(target)
    assert.equal(v.scene.source,'bA')
    assert.equal(v.scene.protected.k,target)
    assert.deepEqual(keys(v.scene.losses),[protector])
    assert.ok(v.E[v.cur].rows.some(take(target)))
    assert.ok(v.P[v.scene.losses[0].i].discard.some(take(protector)))
  }
  assert.equal(last.ban.length,0)
})

test('The Nihilist moves after a successful paid purge and wins on the sixth, even before resolution',()=>{
  const policy=(v,p,find)=>{
    if(p.i===0&&p.kind==='turn')return find(deploy)||find(action('bn'))
    if(p.source==='bA')return o=>!!o.k
    if(p.source==='bn'&&p.movingId)return 'Move'
  }
  for(const paced of [true,false]){
    const {last,states}=match(policy,{paced})
    assert.ok(states.some(v=>v.ban.length===5&&v.win===null))
    assert.equal(last.win,0)
    assert.equal(last.phase,'Play')
    assert.equal(last.round,4)
    assert.deepEqual(keys(last.ban),['b1','b2','b3','b4','b5','b6'])
    assert.deepEqual(keys(last.cast),keys(last.ban))
    assert.equal(last.stats[0].action,3)
    assert.equal(last.P[0].deployed,2)
  }
})

test('The Living Record erases after all Queues and waits in Era V for Initiative at cleanup',()=>{
  for(const init of [0,1]){
    const {last,prompts,result}=match(undefined,{init})
    assert.ok(prompts('bB').every(v=>!v.resolution&&v.phase==='Resolve'&&v.prompt.i===1&&v.prompt.opts.every(isCitizen)))
    assert.equal(result('b3').E[1].rows.find(take('b3')).power,2)
    assert.equal(result('b4').E[1].rows.find(take('b3')).power,1)
    assert.deepEqual(result('b7').scene.changes,[{k:'draw',i:result('b7').resolution.i,amount:1}])
    assert.equal(last.win,1)
    assert.equal(last.init,1)
    assert.equal(last.phase,'Cleanup')
    assert.equal(last.cur,4)
    assert.equal(last.round,init===1?5:6)
    assert.equal(last.ban.length,0)
    assert.ok(last.cast.every(x=>last.E.some(b=>b.rows.some(y=>y.id===x.id))))
  }
})

test('An emptied future Queue still gets its own round, with no second purge for a remote Secure',()=>{
  const {states,prompts,result}=match((v,p,find)=>{
    if(v.round===1&&p.i===0&&p.kind==='turn')return find(deploy)||find(o=>o.op==='move'&&o.e===1)||find(play('d6',1))
    if(p.source==='d6')return 'Move card'
    if(p.source==='bA')return o=>!!o.k
  })
  assert.equal(result('b4').round,1)
  assert.equal(prompts('bA').filter(v=>v.round===1).length,1)
  const second=states.find(v=>v.round===2)
  assert.equal(second.cur,1)
  assert.equal(second.E[1].q.length,0)
})

test('A World Without Us purges only with strictly greater Power, including a Warden target',()=>{
  for(const ahead of [false,true]){
    const {prompts,film}=match((v,p,find)=>{
      if(v.round===2&&p.i===0&&p.kind==='turn')return find(play('bn4'))||(ahead&&find(deploy))||find(play('bn5'))
      if(p.source==='bn4')return take('b1')
      if(v.round===1&&p.source==='bB')return take('b2')
    },{init:1})
    assert.deepEqual(prompts('bn4')[0].prompt.opts[0].destinations,[1])
    assert.equal(prompts('bn5')[0].prompt.opts[0].drop.zone,ahead?'purged':'discard')
    const event=film('bn5')
    assert.deepEqual(keys(event.ban),ahead?['b1','bn5']:['bn5'])
    assert.equal(event.P[0].discard.some(take('b1')),!ahead)
  }
})

test('Shipwright carries a unit forward, then Last Rites draws exactly one card on success',()=>{
  const {film,prompts}=match((v,p,find)=>{
    if(v.round===1&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(action('b2'))||find(play('bn2',1))
    if(p.source==='b2')return take('b1')
    if(p.source==='bn2')return take('b2')
  })
  assert.equal(prompts('b2').length,1)
  assert.deepEqual(keys(film('b2').scene.moves),['b2','b1'])
  assert.deepEqual(keys(film('bn2').ban),['b2','bn2'])
  assert.deepEqual(film('bn2').scene.changes,[{k:'draw',i:0,amount:1}])
})

test('The Lost Register counts only Historical units in its own discard and Empty House overrides Weaver',()=>{
  const {film,prompts}=match((v,p,find)=>{
    if(v.round===1&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===1&&p.title.startsWith('Cleanup'))return find(take('b1'))
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(play('bn3'))
  },{seed:1})
  assert.deepEqual(keys(prompts('bn3')[0].prompt.opts),['b1'])
  assert.deepEqual(keys(film('bn3').ban),['b1','bn3'])
  const {result}=match((v,p,find)=>{
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(play('bn1'))
  },{seed:4})
  assert.equal(result('b3').E[1].rows.find(take('b3')).power,0)
})

test('Second Chance plays from the other discard and takes Initiative. A Second Copy stays in play',()=>{
  const {film,prompts}=match((v,p,find)=>{
    if(v.round===1&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===1&&p.title.startsWith('Cleanup'))return find(take('b1'))||find(take('b2'))
    if(v.round===2&&p.i===1&&p.kind==='turn')return find(play('bp5'))||find(play('bp3'))||find(play('b2'))
  })
  assert.deepEqual(keys(prompts('bp5')[0].prompt.opts),['b1','b2'])
  assert.deepEqual(keys(prompts('bp3')[0].prompt.opts),['b2'])
  assert.equal(film('bp5').E[1].rows.find(take('b1')).i,1)
  assert.equal(film('bp5').init,1)
  const copy=film('bp3')
  assert.deepEqual(keys(copy.ban),['bp5'])
  assert.ok(copy.E[1].rows.some(take('bp3')))
  assert.equal(copy.scene.restored.k,'b2')
  assert.deepEqual(copy.scene.changes,[{k:'draw',i:1,amount:1}])
})

test('Guide, Evacuation and Last Ferry offer only valid follow-up moves',()=>{
  for(const seed of [0,1]){
    const {film}=match((v,p,find)=>{
      if(v.round===1&&p.i===1&&p.kind==='turn')return find(deploy)
      if(v.round===2&&p.i===1&&p.kind==='turn')return find(play('bp4',0))||find(action('bp'))
      if(p.source==='bB'&&v.round===1)return take('b2')
      if(p.source==='bp4')return p.movingId?'Move':take('b1')
      if(p.source==='bp'&&p.movingId)return 'Move'
    },{seed})
    if(seed===0)assert.deepEqual(keys(film('bp4').scene.moves),['b1','bp4'])
    else{
      assert.equal(film('bp').P[1].deployed,1)
      assert.ok(film('bp').P[1].discard.some(take('b1')))
    }
  }
  const {film,prompts}=match((v,p,find)=>{
    if(v.round===1&&p.i===1&&p.kind==='turn')return find(deploy)
    if(v.round===2&&p.i===1&&p.kind==='turn')return find(action('b2'))||find(play('bp2',1))
    if(p.source==='b2')return take('bp')
    if(p.source==='bp2')return p.movingId?'Move':o=>!!o.k
    if(v.round===1&&p.source==='bB')return take('b1')
  },{seed:1})
  assert.deepEqual(prompts('bp2')[0].prompt.opts[0].destinations,[0])
  assert.deepEqual(keys(film('bp2').scene.moves),['b2','bp'])
  assert.ok(film('bp2').P[1].discard.some(take('bp2')))
})
