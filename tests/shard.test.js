import test from 'node:test'
import assert from 'node:assert/strict'
import {game,validSet,unit,token,rev,pool,starter} from '../engine.js'
import {cards} from '../cards.js'

const events=pool.filter(k=>!unit({k}))
const teams=(picks=[...events,'d11','d12'])=>[0,1].map(i=>({name:i?'Red':'Blue',chief:'c'+(i+1),picks}))
const inPlay=v=>v.E.flatMap(b=>b.rows)
const coins=(v,i,e)=>(e==null?inPlay(v):v.E[e].rows).filter(x=>x.i===i&&x.k==='funding').length
const checkReserve=v=>{
  assert.ok(v.reserve.funding>=0)
  assert.equal(v.reserve.funding+coins(v,0)+coins(v,1),15)
  assert.ok(!v.ban.some(token))
  for(const [e,b] of v.E.entries()){
    for(const x of b.q.filter(x=>cards[x.k].t==='Legacy')){
      assert.ok(['s2','s3','s6','s9'].includes(x.k))
      assert.equal(e,Math.floor((Number(x.k.slice(1))-1)/2))
    }
    for(const i of [0,1])assert.ok(b.rows.filter(x=>x.i===i&&rev(x)).length<=3)
  }
}
const action=k=>o=>o.op==='action'&&o.k===k
const move=e=>o=>o.op==='move'&&o.e===e
const deploy=o=>o.op==='deploy'
// Play through public controls, without injecting cards or skipping payments.
function match(policy=()=>{},seed=0,players=teams()){
  const g=game('s',players,0,0,seed,{paced:true}),states=[]
  for(let n=0;n<225;n++){
    const p=g.prompt,v=g.view(p?.i??0)
    states.push(v)
    checkReserve(v)
    if(!p)break
    if(p.kind==='queue'){
      assert.deepEqual(v.resolution,g.view(1).resolution)
      assert.ok(g.advance(v.serial))
      continue
    }
    const opts=p.opts,find=fn=>opts.some(fn)?fn:null
    const wanted=policy(v,p,find)??find(o=>o.op==='discard'||o.op==='end'||o.label==='Finish cleanup'||o.label==='Command Zone')
    const index=!wanted?0:opts.findIndex(typeof wanted==='string'?o=>o.label.startsWith(wanted):wanted)
    assert.ok(index>=0,p.title+' · '+String(wanted))
    assert.ok(g.choose(p.i,index))
  }
  const last=states.at(-1)
  assert.ok([0,1].includes(last.win))
  return {
    states,last,
    result:k=>states.find(v=>v.resolution?.k===k&&v.resolution.stage==='result'),
    scene:k=>states.find(v=>v.scene?.source===k&&!v.resolution)
  }
}

test('Shard uses a shared 15-token reserve, no Rewind cards and no unit discards',()=>{
  assert.equal(validSet(teams()[0]),false)
  assert.equal(validSet(teams()[0],'s'),true)
  const g=game('s',teams(starter).map(p=>({...p,rewind:3})),1,0,7)
  const v=g.view(0)
  assert.deepEqual(v.P.map(p=>p.rew),[[],[]])
  assert.deepEqual(v.reserve,{funding:15})
  assert.deepEqual(v.E.flatMap(b=>b.q.map(x=>x.k)),Array.from({length:10},(_,i)=>'s'+(i+1)))
  assert.ok(token({k:'funding'})&&!unit({k:'funding'}))
  assert.equal(cards.funding.t,'Legacy')
  assert.ok(v.P[0].hand.some(unit))
  for(const x of v.P[0].hand.filter(unit))assert.ok(g.prompt.opts.filter(o=>o.hand===x.id).every(o=>o.op==='play'))
})

test('Each Secure grants Funding, Donovan adds one, Project Rewind ignores itself and token moves',()=>{
  const {states,result,last}=match()
  assert.equal(coins(result('s1'),0,0),2)
  assert.equal(result('s1').scene.source,'s1')
  assert.equal(coins(result('s2'),0,0),3)
  const carry=states.find(v=>v.scene?.source==='funding')
  assert.equal(carry.scene.moves.length,3)
  assert.equal(coins(carry,0,1),3)
  assert.equal(coins(carry,0,0),0)
  assert.equal(coins(result('s3'),1,1),1)
  assert.equal(coins(result('s4'),1,1),0)
  assert.equal(coins(result('s6'),0,2),6)
  for(const k of ['s2','s3','s5','s6','s7','s8','s9']){
    assert.equal(result(k).scene,undefined,k+' received only a Secure reward')
    assert.match(result(k).resolution.outcome,/\+\d+ Funding/)
  }
  assert.match(result('s6').resolution.outcome,/Blue \+2 Funding in Era III/)
  assert.equal(last.win,last.init)
  assert.match(last.reason,/Initiative/)
})

test('Discounted Kairos 1.0 purges both targets, Breakthrough rescues its own unit and scores by owner',()=>{
  const {scene,result,last,states}=match((v,p,find)=>{
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===2&&p.source==='funding')return 'Move 1'
    if(v.round===3&&p.kind==='turn')return find(action('s3'))
    if(p.title==='Purge one opposing unit')return o=>o.k==='d12'
    if(p.title==='Purge one friendly unit')return o=>o.k==='d11'
  })
  const burn=scene('s3').scene
  assert.deepEqual(burn.changes,[{k:'funding',i:0,e:1,amount:-1}])
  assert.deepEqual(burn.losses.map(x=>[x.k,x.i]),[['d12',1],['d11',0]])
  assert.deepEqual(scene('s3').ban.map(x=>[x.k,x.o]),[['d12',1],['d11',0]])
  assert.ok(!states.some(v=>v.effects.some(f=>f.kind==='purge'&&burn.losses.some(x=>x.id===f.id))))
  const saved=result('s8')
  assert.equal(saved.scene.restored.id,burn.losses[0].id)
  assert.deepEqual(saved.ban.map(x=>x.id),[burn.losses[1].id])
  assert.ok(saved.P[1].discard.some(x=>x.id===saved.scene.restored.id))
  assert.ok(saved.P[0].discard.some(x=>x.k==='s8')) // Blue controls the Activists.
  assert.deepEqual(last.ban.map(x=>x.k),['d11'])
  assert.notEqual(last.win,last.init)
  assert.equal(last.win,1)
})

for(const [keep,label] of [[1,'only opposing units'],[0,'only friendly units'],[null,'no units']]){
  test('Kairos 1.0 pays local Funding and resolves with '+label+' in its Era',()=>{
    // Both sides deploy for cleanup. Courier gives Blue the power to Secure
    // Kairos before either side clears its units from Era II.
    const players=teams()
    players[0].picks=[...events,'d11','d1']
    const {states,scene}=match((v,p,find)=>{
      if(v.round===2){
        if(p.kind==='turn')return find(deploy)
        if(p.source==='funding')return 'Leave all'
        if(p.title.startsWith('Cleanup')&&p.i!==keep)return find(o=>o.k)
      }
      if(v.round===3){
        if(p.kind==='turn')return find(action('s3'))
        if(p.source==='s1')return 'Pay 2'
        if(p.source==='s3')return o=>o.k==='d11'
      }
    },0,players)
    const before=states.find(v=>v.round===3&&v.prompt?.kind==='turn')
    const units=before.E[1].rows.filter(unit)
    assert.deepEqual([...new Set(units.map(x=>x.i))],keep===null?[]:[keep])
    assert.ok(before.prompt.opts.some(action('s3')))
    const after=scene('s3')
    assert.equal(coins(after,0,1),coins(before,0,1)-2)
    assert.equal(after.reserve.funding,before.reserve.funding+2)
    assert.deepEqual(after.scene.changes,[{k:'funding',i:0,e:1,amount:-2}])
    const removed=units.filter(x=>x.k==='d11')
    assert.equal(removed.length,keep===null?0:1)
    assert.deepEqual(after.scene.losses,removed.map(({id,k,i})=>({id,k,i,kind:'purge'})))
    assert.deepEqual(after.ban.map(x=>x.id),removed.map(x=>x.id))
  })
}

test('Kairos in Era II can act with the Commander in I and the Current Era in III',()=>{
  // Keep a coin in both other Eras so an incorrect payment is visible.
  const {states,scene}=match((v,p,find)=>{
    if(v.round===1&&p.source==='funding')return 'Move 2'
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===2&&p.title.startsWith('Spend Funding'))return o=>o.e===1
    if(v.round===2&&p.source==='funding')return 'Move 1'
    if(v.round!==3||p.i!==0)return
    if(p.kind==='turn')return find(move(0))||find(action('s3'))
    if(p.source==='s1')return 'Pay 2'
    if(p.title==='Purge one opposing unit')return o=>o.k==='d12'
    if(p.title==='Purge one friendly unit')return o=>o.k==='d11'
  })
  const before=states.find(v=>v.round===3&&v.P[0].deployed===0&&v.prompt?.i===0&&v.prompt.kind==='turn')
  assert.equal(before.cur,2)
  const machine=before.E[1].rows.find(x=>x.k==='s3')
  const option=before.prompt.opts.find(action('s3'))
  assert.ok(option)
  assert.equal(option.actionId,machine.id)
  assert.equal(option.e,1)
  const after=scene('s3')
  assert.equal(after.P[0].discard.at(-1).id,option.hand)
  assert.deepEqual(before.E.map((_,e)=>coins(before,0,e)),[1,2,1,0,0])
  assert.deepEqual(after.E.map((_,e)=>coins(after,0,e)),[1,0,1,0,0])
  assert.equal(after.scene.e,1)
  assert.deepEqual(after.scene.losses.map(x=>[x.k,x.i]),[['d12',1],['d11',0]])
  assert.deepEqual(new Set(after.E[1].rows.filter(unit).map(x=>[x.k,x.i])),new Set([['d11',1],['d12',0]]))
})

for(const [to,carry] of [[1,3],[2,1]]){
  test('Moving Donovan to Era '+(to===1?'II':'III')+' ends his discount for a Legacy in II',()=>{
    // Compare the very same machine before and after Temporal Manipulation.
    // The Current Era stays in III and the Commander stays in I.
    const {states,scene}=match((v,p,find)=>{
      if(v.round===2&&p.i===0&&p.kind==='turn')return find(deploy)
      if(v.round===2&&p.source==='funding')return 'Move '+carry
      if(v.round!==3||p.i!==0)return
      if(p.kind==='turn')return find(move(0))||find(o=>o.op==='play'&&o.k==='d8'&&o.e===0)||find(action('s3'))
      if(p.source==='d8')return find(o=>o.k==='s1')||find(o=>o.e===to)
    },4)
    const turns=states.filter(v=>v.round===3&&v.P[0].deployed===0&&v.prompt?.i===0&&v.prompt.kind==='turn')
    const [before,after]=turns
    assert.ok(before.E[0].rows.some(x=>x.k==='s1'))
    assert.ok(before.prompt.opts.some(action('s3')))
    assert.ok(after.E[to].rows.some(x=>x.k==='s1'))
    assert.equal(coins(after,0,1),4-carry)
    assert.equal(after.prompt.opts.some(action('s3')),carry===1)
    assert.ok(!states.some(v=>v.round===3&&v.prompt?.source==='s1'))
    if(carry===1)assert.equal(coins(scene('s3'),0,1),1)
    else assert.equal(scene('s3'),undefined)
  })
}

test('Kairos 1.0 cannot spend Funding carried to another Era',()=>{
  const {states}=match((v,p,find)=>{
    if(v.round===2&&p.i===0&&p.kind==='turn')return find(deploy)
    if(v.round===2&&p.source==='funding')return 'Move 4'
  })
  const v=states.find(v=>v.round===3&&v.prompt?.kind==='turn')
  assert.ok(v.E[1].rows.some(x=>x.k==='s3'&&x.i===v.prompt.i))
  assert.equal(coins(v,0,1),0)
  assert.equal(coins(v,0,2),4)
  assert.ok(!v.prompt.opts.some(action('s3')))
})

test('Combustion permits a Revisionist payment, and Activists remove only opposing local Funding',()=>{
  const {scene,result}=match((v,p,find)=>{
    if(v.round===2&&p.i===1&&p.kind==='turn')return find(deploy)
    if(p.title==='Unscheduled Combustion')return 'Purge a Revisionist'
    if(v.round===2&&p.source==='funding'&&p.i===1)return 'Move 1'
    if(v.round===3&&p.source==='funding')return 'Leave all'
    if(v.round===4&&p.kind==='turn')return find(action('s5'))
  })
  assert.equal(result('s4').scene.losses[0].i,1)
  assert.equal(result('s5').scene,undefined)
  const v=scene('s5')
  assert.equal(coins(v,1,1),1)
  assert.equal(coins(v,1,2),0)
  assert.equal(coins(v,0,2),6)
  assert.deepEqual(v.scene.changes,[{k:'funding',i:1,e:2,amount:-1}])
})

test('Only hand-played Combustion can switch control, with payment chosen by the recipient',()=>{
  // Put Courier back in the Queue so it can erase Combustion into Red's discard.
  const {states,scene}=match((v,p,find)=>{
    if(p.kind==='turn'){
      return find(o=>o.op==='play'&&o.k==='s4')
        ||find(o=>o.op==='play'&&o.k==='d14'&&o.e===1&&v.E[1].rows.some(x=>x.i!==p.i&&x.k==='d1'))
        ||find(o=>o.op==='deploy'&&o.e===1)
        ||find(o=>o.op==='play'&&o.k==='d1'&&o.e===1)
    }
    if(p.source==='d1')return find(o=>o.k==='s4')
  },4,teams([...events,'d1','d12']))
  const switches=states.filter(v=>v.prompt?.title==='Who controls Unscheduled Combustion?')
  assert.equal(switches.length,1)
  assert.equal(switches[0].prompt.i,1)
  assert.ok(!switches[0].resolution)
  const payment=states.find(v=>v.prompt?.title==='Unscheduled Combustion'&&!v.resolution)
  assert.equal(payment.prompt.i,0)
  const hand=scene('s4')
  assert.equal(hand.scene.i,0)
  assert.equal(inPlay(hand).find(x=>x.k==='s4').i,0)
  assert.deepEqual(hand.scene.changes,[{k:'funding',i:0,e:4,amount:-2}])
})

for(const target of ['s5','s6'])test('Kairos 2.0 moves '+(target==='s5'?'a unit and purges it at round end':'itself without triggering another grant'),()=>{
  const {scene,states,last}=match((v,p,find)=>{
    if(v.round===3&&p.source==='funding')return 'Leave all'
    if(v.round===4&&p.kind==='turn')return find(action('s6'))
    if(p.source==='s6'&&p.title.startsWith('Move a unit'))return o=>o.k===target
  })
  const arrival=scene('s6'),trip=arrival.scene.moves[0]
  assert.deepEqual([trip.k,trip.from,trip.to],[target,2,0])
  assert.equal(coins(arrival,0,2),5)
  assert.equal(coins(arrival,0,0),0)
  assert.ok(arrival.E[0].rows.some(x=>x.id===trip.id))
  if(target==='s5'){
    const gone=states.find(v=>v.ban.some(x=>x.id===trip.id))
    assert.equal(gone.phase,'Cleanup')
    assert.ok(!gone.effects.some(f=>f.id===trip.id))
    assert.ok(!states.some(v=>v.scene?.source==='s6'&&v.scene.losses.length))
    assert.ok(last.ban.some(x=>x.id===trip.id))
  }else assert.ok(last.E[0].rows.some(x=>x.id===trip.id))
})

test('Dr. Eames spends all local Funding before Securing the next Event with its own reveal',()=>{
  const {result}=match((v,p,find)=>{
    if(p.i===0&&p.kind==='turn'){
      if(v.round===2)return find(deploy)
      if(v.round>=3)return find(move(v.round-1))
    }
  })
  assert.deepEqual(result('s7').scene.changes.map(x=>x.amount),[1,-8])
  assert.equal(coins(result('s7'),0,3),0)
  assert.equal(result('s8').resolution.reason,'eames')
  assert.equal(coins(result('s8'),0,3),1)
})

test('Eames can move back before spending a hand card and cannot repeat in that turn',()=>{
  const free=o=>o.free&&o.k==='s7'
  const {scene}=match((v,p,find)=>{
    if(p.title==='Move a friendly unit into a previous Era')return o=>o.k==='s7'
    if(p.i!==0||p.kind!=='turn')return
    if(v.round===2&&find(deploy))return deploy
    if(v.round<4)return find(move(v.round))
    if(v.round===4)return find(free)
  })
  const v=scene('s7')
  assert.equal(v.P[0].hand.length,5)
  assert.equal(v.prompt.i,0)
  assert.ok(!v.prompt.opts.some(free))
  assert.equal(v.scene.moves[0].from,3)
  assert.equal(v.scene.moves[0].to,0)
  assert.equal(v.scene.moves[0].k,'s7')
  assert.equal(v.scene.changes[0].amount,-1)
})

test('An early Kairos 3.0 can rewind to III without returning Funding or Legacies to the Queue',()=>{
  const {scene,result,last}=match((v,p,find)=>{
    if(p.i!==0||p.kind!=='turn')return
    if(v.round===2&&find(deploy))return deploy
    if(v.round<5)return find(move(v.round))
    if(v.round===5)return find(action('s9'))
  })
  assert.equal(result('s9').cur,3)
  const v=scene('s9')
  assert.equal(v.cur,2)
  assert.equal(v.stats[0].rewind,1)
  assert.ok(!v.ban.some(x=>cards[x.k].t==='Rewind'))
  assert.deepEqual(v.E[3].q.map(x=>x.k),['s7'])
  assert.deepEqual(v.E[4].q.map(x=>x.k),['s10'])
  assert.equal(coins(v,0,4),8)
  assert.ok(v.E[4].rows.some(x=>x.k==='s9'))
  assert.ok(last.round>5)
})

test('Pausing at every reveal leaves both seats with the same legal choices, reserves and result',()=>{
  const actions=new Set()
  for(let seed=0;seed<18;seed++){
    const players=teams(seed%3===0?starter:pool.filter((k,j)=>(seed+j)%20<10))
    const quick=game('s',players,0,0,seed)
    const paced=game('s',players,0,0,seed,{paced:true})
    let rng=seed
    const random=n=>(rng=(Math.imul(rng,1664525)+1013904223)>>>0)%n
    for(let n=0;n<300&&paced.prompt;n++){
      const v=paced.view(0),p=paced.prompt
      checkReserve(v)
      if(p.kind==='queue'){assert.ok(paced.advance(v.serial));continue}
      assert.deepEqual(p,quick.prompt)
      assert.equal(paced.view(1-p.i).prompt.opts,undefined)
      let o=p.opts[random(p.opts.length)]
      const main=p.opts.filter(a=>a.op==='action'&&a.k.startsWith('s')||a.free&&a.k==='s7')
      if(main.length&&random(5))o=main[random(main.length)]
      if(main.includes(o))actions.add(o.k)
      const index=p.opts.indexOf(o)
      assert.ok(quick.choose(p.i,index))
      assert.ok(paced.choose(p.i,index))
    }
    assert.ok(!paced.prompt&&!quick.prompt)
    for(const seat of [0,1]){
      const clean=g=>{
        const {serial,effects,scene,...state}=g.view(seat)
        return state
      }
      assert.deepEqual(clean(paced),clean(quick))
    }
  }
  assert.deepEqual([...actions].sort(),['s3','s5','s6','s7','s9'])
})
