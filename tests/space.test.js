import test from 'node:test'
import assert from 'node:assert/strict'
import {game,fixed,historic,starter,unit,validSet} from '../engine.js'
import {agencyDeck,parts} from '../space.js'
import {cards} from '../cards.js'

const teams=[0,1].map(i=>({name:i?'Red':'Blue',chief:'c'+(i+1),picks:starter.slice(0,5),rewind:null}))
const funds=(v,i,e)=>(e==null?v.E:[v.E[e]]).flatMap(b=>b.rows).filter(x=>x.k==='funding'&&x.i===i).length
const find=(p,fn)=>p.opts.find(fn)
const label=(p,text)=>find(p,o=>o.label===text)
const options=p=>p.opts.filter(o=>o.part!=null).map(o=>o.part)
const result=(v,k)=>v.resolution?.stage==='result'&&v.resolution.k===k

// Only choose exposed prompts: never inject pieces, grants or extra cards.
function run(policy=()=>{},side=0,init=0,seed=0){
  const g=game('a',teams,side,init,seed,{paced:true}),states=[]
  for(let step=0;step<320;step++){
    const p=g.prompt,i=p?.i??0,v=g.view(i),other=g.view(1-i)
    states.push(v)
    assert.equal(v.reserve.funding+funds(v,0)+funds(v,1),15)
    assert.ok(v.reserve.funding>=0)
    for(const seat of [0,1]){
      const {rocket,reinforced,flight}=v.P[seat]
      assert.deepEqual(other.P[seat].rocket,rocket)
      assert.deepEqual(other.P[seat].reinforced,reinforced)
      assert.equal(other.P[seat].flight,flight)
      if(flight)assert.equal(rocket.length,parts.length)
      const hand=v.P[seat].hand
      if(Array.isArray(hand))assert.ok(!hand.some(x=>x.k==='orbit'))
      assert.ok(!v.P[seat].discard.some(x=>x.k==='orbit'))
      assert.ok(funds(v,seat)<=10)
      for(const slots of [rocket,reinforced])assert.equal(new Set(slots).size,slots.length)
      for(const n of rocket)assert.ok(parts[n].requires.every(id=>rocket.includes(id)))
    }
    if(!p)return {states,last:v}
    if(p.kind==='queue'){
      assert.deepEqual(v.resolution,other.resolution)
      assert.ok(g.advance(v.serial))
      continue
    }
    assert.deepEqual(other.prompt,{i})
    if(p.rocket)for(const o of p.opts.filter(o=>o.part!=null)){
      assert.ok(o.cost<=funds(v,i))
      if(p.rocket==='research'){
        assert.ok(!v.P[i].rocket.includes(o.part))
        assert.ok(parts[o.part].requires.every(id=>v.P[i].rocket.includes(id)))
        assert.equal(o.cost,parts[o.part].cost)
      }else{
        const enemy=v.P[1-i]
        assert.ok(enemy.rocket.includes(o.part)&&!enemy.reinforced.includes(o.part))
        assert.ok(!enemy.rocket.some(id=>parts[id].requires.includes(o.part)))
        assert.equal(o.cost,1)
      }
    }
    const first=find(p,o=>o.op==='discard'||o.op==='end'||o.label==='Finish cleanup'||o.count===0)
    const answer=policy(v,p)??first??p.opts[0]
    assert.ok(g.choose(i,p.opts.indexOf(answer)),p.title)
  }
  assert.fail('Space Race failed to finish within the expected number of decisions')
}

test('Space Race starts with independent rockets and a fresh shared supply',()=>{
  assert.equal(validSet(teams[0],'a'),true)
  for(const picks of [starter,starter.slice(0,4),['d1','d2','d3','d4','d4'],agencyDeck(0)]){
    assert.equal(validSet({...teams[0],picks},'a'),false)
  }
  assert.equal(validSet({...teams[0],rewind:2},'a'),false)
  const g=game('a',teams,1,0,0)
  const v=g.view(0)
  assert.deepEqual(v.reserve,{funding:15})
  assert.deepEqual(v.P.map(p=>[p.rocket,p.reinforced,p.rew]),[[[],[],[]],[[],[],[]]])
  assert.deepEqual(v.P.map(p=>p.flight),[false,false])
  assert.ok(!v.prompt.opts.some(o=>o.op==='rewind'))
  assert.ok(v.P[0].hand.filter(unit).every(x=>v.prompt.opts.some(o=>o.hand===x.id&&o.op==='discard')))
  assert.deepEqual(v.E.flatMap(b=>b.q.map(x=>x.k)),Array.from({length:10},(_,i)=>'a'+(i+1)))
  for(const x of v.E.flatMap(b=>b.q)){
    assert.equal(cards[x.k].t,'Event')
    assert.match(cards[x.k].r[1],/\[RESEARCH\]/)
    assert.equal(cards[x.k].r[1].includes('[SABOTAGE]'),['a4','a7','a8'].includes(x.k))
  }
})

test('Only the owning seat sees its five selected cards and five agency Events',()=>{
  for(const side of [0,1]){
    const g=game('a',teams,side,0,0)
    const decks=[[],[]]
    // Discard the complete first hand, then inspect the other five cards
    // before any Secured Events can be reshuffled into either deck.
    for(let round=1;round<=2;round++){
      for(const seat of [0,1]){
        const own=g.view(seat).P[seat],hidden=g.view(1-seat).P[seat]
        assert.equal(own.hand.length,5)
        assert.equal(hidden.hand,5)
        assert.equal(hidden.historicalInHand,own.hand.filter(historic).length)
        assert.equal(own.deck,round===1?5:0)
        assert.doesNotMatch(JSON.stringify(hidden.hand),/usa|ussr/)
        decks[seat].push(...own.hand)
      }
      if(round===1)while(g.view(0).round===1){
        const {i,opts}=g.prompt
        const n=opts.findIndex(o=>o.op==='discard'||o.label==='Skip'||o.count===0)
        assert.ok(g.choose(i,Math.max(0,n)))
      }
    }
    for(const [seat,deck] of decks.entries()){
      assert.deepEqual(deck.map(x=>x.k).sort(),[...teams[seat].picks,...agencyDeck(Number(seat!==side))].sort())
      assert.ok(deck.every(x=>x.o===seat))
      assert.ok(deck.some(historic)&&deck.filter(historic).every(x=>cards[x.k].t==='Event'))
    }
  }
})

test('Agency Events grant, draw, research and sabotage without granting the Secure bonus',()=>{
  const {states}=run((v,p)=>{
    if(v.round>2)return
    return find(p,o=>o.op==='play'&&/^(usa|ussr)4$/.test(o.k))||find(p,o=>o.op==='play'&&o.k.startsWith('us'))
  })
  for(const [k,i] of [['usa1',0],['ussr2',1]]){
    const earned=states.find(v=>v.prompt?.source===k&&v.round===1)
    assert.equal(earned.prompt.rocket,'research')
    assert.equal(funds(earned,i),1)
    assert.deepEqual(options(earned.prompt),[0])
  }
  for(const [k,i] of [['usa4',0],['ussr4',1]]){
    const before=states.find(v=>v.round===2&&v.P[i].hand.length===5&&v.P[i].hand.some(x=>x.k===k))
    const after=states.find(v=>v.round===2&&v.P[i].hand.length===5&&v.P[i].discard.at(-1)?.k===k)
    assert.equal(funds(after,i),funds(before,i))
    assert.ok(!after.P[i].hand.some(x=>x.k===k))
  }
  const sabotage=states.find(v=>v.prompt?.source==='ussr5')
  assert.equal(sabotage.prompt.rocket,'sabotage')
  assert.deepEqual(options(sabotage.prompt),[1])
  assert.ok(states.every(v=>!/^us/.test(v.scene?.source)))
})

test('A funded choice includes only legal parts and is validated for seat and slot',()=>{
  const g=game('a',teams,0,0,0)
  for(let n=0;n<10;n++)assert.ok(g.choose(g.prompt.i,g.prompt.opts.findIndex(o=>o.op==='discard')))
  const before=g.view(0)
  assert.equal(before.prompt.source,'a1')
  assert.equal(before.prompt.rocket,'research')
  assert.deepEqual(options(before.prompt),[0])
  assert.equal(funds(before,0),1)
  assert.equal(g.choose(1,0),false)
  for(const invalid of [2,-1,{index:0,part:4},[0],{index:1,to:4}])assert.equal(g.choose(0,invalid),false)
  assert.deepEqual(before,g.view(0))
  assert.ok(g.choose(0,0))
  const after=g.view(0)
  assert.deepEqual(after.P[0].rocket,[0])
  assert.equal(funds(after,0),2)
  assert.equal(funds(after,1),1)
  assert.equal(after.prompt.source,'aA')
  assert.deepEqual(options(after.prompt),[1,3])
  assert.ok(g.choose(0,1))
  assert.deepEqual(g.view(0).P[0].rocket,[0,3])
  assert.equal(g.prompt.source,'aB')
  assert.deepEqual(options(g.prompt),[0])
  assert.ok(g.choose(1,1))
  assert.deepEqual(g.view(0).P[1].rocket,[])
  assert.equal(funds(g.view(0),1),1)
})

test('Securing a milestone pays once, grants stack and carry uses the same tokens',()=>{
  const {states}=run((v,p)=>{
    if(v.round===1&&p.carry)return find(p,o=>o.count===1)
    if(v.round===1)return label(p,'Skip')
  })
  const first=states.find(v=>result(v,'a1'))
  assert.equal(funds(first,0),1)
  assert.equal(first.P[0].discard.at(-1).k,'a1')
  const second=states.find(v=>result(v,'a2'))
  assert.equal(funds(second,0),2)
  const grants=states.filter(v=>v.round===1&&/^a[AB]$/.test(v.prompt?.source))
  assert.deepEqual(grants.map(v=>v.prompt.i),[0,1])
  assert.deepEqual(grants.map(v=>[funds(v,0),funds(v,1)]),[[3,1],[3,1]])
  const next=states.find(v=>v.round===2)
  assert.deepEqual([funds(next,0,0),funds(next,0,1),funds(next,1,1)],[2,1,1])
  assert.equal(next.reserve.funding,11)
  const luna=states.find(v=>v.prompt?.source==='a3')
  assert.equal(funds(luna,1,1),3)
  assert.ok(states.every(v=>!['funding','a1','a2','a3','a4','a5','a6','a7','a8','a9','a10'].includes(v.scene?.source)))
})

test('Sabotage spends one Funding, preserves dependencies and reinforces rebuilt parts',()=>{
  const {states,last}=run()
  const attack=states.find(v=>v.prompt?.source==='a4')
  assert.deepEqual(attack.P[0].rocket,[0,1])
  assert.equal(attack.prompt.rocket,'sabotage')
  assert.deepEqual(options(attack.prompt),[1])
  const broken=states.find(v=>result(v,'a4'))
  assert.equal(funds(broken,1),funds(attack,1)-1)
  assert.deepEqual(broken.P[0].rocket,[0])
  assert.deepEqual(broken.P[0].reinforced,[1])
  assert.match(broken.resolution.outcome,/sabotaged/)
  const rebuilt=states.find(v=>result(v,'a5'))
  assert.deepEqual(rebuilt.P[0].rocket,[0,1])
  assert.deepEqual(rebuilt.P[0].reinforced,[1])
  const second=states.find(v=>v.prompt?.source==='a7')
  assert.deepEqual(options(second.prompt),[2])
  const protectedTank=states.find(v=>result(v,'a8'))
  assert.deepEqual(protectedTank.P[0].rocket,[0,1])
  assert.deepEqual(protectedTank.P[0].reinforced,[1,2])
  assert.equal(funds(protectedTank,1),1)
  assert.equal(last.win,1)
  assert.equal(last.round,10)
  assert.deepEqual(last.P[0].rocket,[0,1,2,3,4])
  assert.equal(last.P[1].rocket.length,5)
  assert.match(last.reason,/Soviet Union/)
})

test('Replaying Events repeats printed effects, supports remote payments and offers both routes',()=>{
  const {states,last}=run((v,p)=>label(p,'[SABOTAGE]')||find(p,o=>o.op==='play'&&o.k==='a4')||find(p,o=>o.op==='play'&&o.k==='a3'))
  const luna=states.findIndex(v=>v.round===4&&v.prompt?.opts?.some(o=>o.op==='play'&&o.k==='a3'))
  assert.ok(luna>0)
  assert.equal(funds(states[luna+1],1),funds(states[luna],1)+1)
  const routes=states.findIndex(v=>v.prompt?.source==='a7'&&!v.prompt.rocket)
  assert.deepEqual(states[routes].prompt.opts.map(o=>o.label),['[RESEARCH]','[SABOTAGE]','Skip'])
  assert.equal(states[routes+1].prompt.rocket,'sabotage')
  assert.deepEqual(states[routes+1].prompt.opts.map(o=>o.part),[2])
  const replay=states.findIndex(v=>v.round===6&&v.prompt?.source==='a4'&&v.prompt.rocket==='sabotage')
  assert.ok(replay>0)
  const before=states[replay-1],after=states[replay]
  assert.equal(after.P[1].hand.length,before.P[1].hand.length)
  assert.equal(funds(before,1),funds(after,1))
  assert.deepEqual(options(after.prompt),[3])
  const spend=states[replay+1]
  assert.equal(spend.prompt.spending,true)
  assert.deepEqual(spend.prompt.opts.map(o=>o.e),[3,4])
  assert.deepEqual(spend.P[0].rocket,after.P[0].rocket)
  const paid=states[replay+2]
  assert.equal(funds(paid,1,3),funds(after,1,3)-1)
  assert.deepEqual(paid.P[0].rocket,[0,1,2])
  assert.equal(paid.P[1].discard.at(-1).k,'a4')
  const [blocked,won]=states.filter(v=>result(v,'orbit'))
  assert.equal(blocked.resolution.i,0)
  assert.match(blocked.resolution.outcome,/Blue \+2 Funding/)
  assert.deepEqual(blocked.P.map(p=>p.flight),[false,true])
  assert.equal(blocked.resolution.id,won.resolution.id)
  assert.equal(won.round,blocked.round+1)
  assert.equal(won.resolution.winner,1)
  assert.equal(last.win,1)
  assert.match(last.reason,/Soviet Union/)
})

test('Even losing every Queue to a hoarding opponent cannot lock out a launch',()=>{
  const {states,last}=run((v,p)=>{
    if(p.i===1)return find(p,o=>o.op==='deploy')||find(p,o=>o.op==='move'&&o.e===v.cur)||label(p,'Skip')
    if(v.P[0].flight)return find(p,o=>o.op==='deploy')||find(p,o=>o.op==='play'&&o.k==='d7')
  },1)
  const earned=states.filter(v=>v.resolution?.stage==='result'&&v.resolution.k!=='orbit')
  assert.equal(earned.length,10)
  assert.ok(earned.every(v=>v.resolution.i===1))
  assert.ok(states.some(v=>funds(v,1)===10))
  assert.ok(states.some(v=>v.round>5&&v.E.every(b=>!b.q.length)))
  assert.equal(last.win,0)
  assert.equal(last.round,13)
  assert.match(last.reason,/Soviet Union/)
  assert.deepEqual(last.P[0].rocket,[0,1,2,3,4])
  assert.deepEqual(last.P[1].rocket,[])
})

test('A complete rocket can launch only at cleanup and a later Secure wins in flight',()=>{
  const {states,last}=run((v,p)=>{
    if(p.i===0)return find(p,o=>o.op==='deploy')||find(p,o=>o.op==='move'&&o.e===v.cur)
      ||find(p,o=>o.op==='play'&&o.k==='usa1')||find(p,o=>o.op==='play'&&o.k==='usa2')
  })
  const built=states.find(v=>result(v,'a6'))
  assert.equal(built.P[0].rocket.length,5)
  assert.equal(built.P[0].flight,false)
  assert.equal(built.win,null)
  const liftoff=states.findIndex(v=>v.prompt?.opts&&label(v.prompt,'[LAUNCH]'))
  const before=states[liftoff],pay=states[liftoff+1],after=states[liftoff+2]
  assert.equal(before.phase,'Cleanup')
  assert.equal(before.round,4)
  assert.equal(pay.prompt.spending,true)
  assert.deepEqual(pay.prompt.opts.map(o=>o.e),[2,3])
  assert.equal(after.P[0].flight,true)
  assert.equal(funds(after,0),funds(before,0)-2)
  assert.ok(states.some(v=>v.round===5&&v.prompt?.kind==='turn'&&v.prompt.i===1))
  const event=states.find(v=>result(v,'a9'))
  assert.equal(event.resolution.winner,0)
  assert.equal(event.P[0].discard.at(-1).k,'a9')
  assert.equal(last.win,0)
  assert.match(last.reason,/reached orbit by Securing/)
})

test('Late launches share one protected Orbital Insertion after a response turn',()=>{
  const {states,last}=run()
  const decisions=states.filter(v=>v.prompt?.opts&&label(v.prompt,'[LAUNCH]'))
  assert.deepEqual(decisions.map(v=>[v.round,v.prompt.i]),[[9,0],[9,1]])
  const turn=states.find(v=>v.round===10&&v.prompt?.kind==='turn')
  assert.ok(turn.P.every(p=>p.flight))
  assert.deepEqual(turn.P.map((_,i)=>funds(turn,i)),[0,0])
  const q=turn.E[turn.cur].q
  assert.deepEqual(q.map(x=>x.k),['orbit'])
  assert.ok(fixed(q[0])&&historic(q[0]))
  const orbit=states.find(v=>result(v,'orbit')).resolution
  assert.equal(orbit.reason,'initiative')
  assert.equal(orbit.winner,1)
  assert.equal(last.win,1)
  assert.match(last.reason,/reached orbit by Securing Orbital Insertion/)
})

test('Declining launch leaves Funding for a capsule attack and grounds the rival',()=>{
  const {states,last}=run((v,p)=>{
    if(p.i===1&&v.round===9)return label(p,'Skip')
    if(p.i===1&&v.round===10)return find(p,o=>o.op==='play'&&o.k==='ussr5')
  })
  const attack=states.findIndex(v=>v.round===10&&v.prompt?.source==='ussr5')
  const before=states[attack],after=states[attack+1]
  assert.deepEqual(before.P.map(p=>p.flight),[true,false])
  assert.deepEqual(options(before.prompt),[4])
  assert.equal(funds(before,1),2)
  assert.equal(funds(after,1),1)
  assert.equal(after.P[0].flight,false)
  assert.equal(after.P[0].rocket.length,4)
  assert.ok(after.P[0].reinforced.includes(4))
  assert.equal(last.win,1)
})
