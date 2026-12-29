import test from 'node:test';
import assert from 'node:assert/strict';
import {game,starter,validSet,scenarios,era,unit,rev,historic,token as isToken} from '../engine.js';
import {cards} from '../cards.js';
import {agencyDeck} from '../space.js'
import {existsSync} from 'node:fs';
const players=[0,1].map(i=>({name:['Blue','Red'][i],chief:'c'+(i+1),picks:starter,rewind:1}));
const forScenario=mode=>mode==='a'?players.map(p=>({...p,picks:starter.slice(0,5),rewind:null})):players
const withRewinds=(blue,red)=>players.map((p,i)=>({...p,rewind:i===0?blue:red}))
test('All cards have local artwork and current rules',()=>{
  for(let [id,c] of Object.entries(cards)){
    assert.ok(existsSync('assets/'+id+'.webp'),id);
    assert.ok(existsSync('faces/'+id+'.webp'),id);
    if(/^[dx]\d+$/.test(id))assert.ok(existsSync('faces/'+id+'-red.webp'),id);
    assert.doesNotMatch(c.r.join(' '),/stop resolving/i)
  }
  assert.equal(cards.p1.n,'John Huss')
});
test('Opponents see the number of Historical backs as hands change, without card identities',()=>{
  for(const k in scenarios)assert.ok(existsSync('faces/back-'+k+'.webp'))
  const g=game('p',players,0,0,2,{paced:true})
  for(const seat of [0,1]){
    const own=g.view(seat).P[seat],opposing=g.view(1-seat).P[seat]
    assert.equal(opposing.hand,5)
    assert.equal(opposing.historicalInHand,1)
    assert.equal(opposing.historicalInHand,own.hand.filter(historic).length)
    assert.doesNotMatch(JSON.stringify(opposing),/luther|pope/)
  }
  assert.ok(g.choose(0,g.prompt.opts.findIndex(o=>o.op==='play'&&o.k==='luther')))
  assert.equal(g.view(1).P[0].hand,4)
  assert.equal(g.view(1).P[0].historicalInHand,0)
  assert.equal(g.view(0).P[1].historicalInHand,1)
})
test('Private hands, distinct commanders, legal deck size and initiative',()=>{
  assert.equal(validSet({...players[0],picks:starter.slice(1)}),false)
  assert.throws(()=>game('f',[players[0],players[0]],0,0,7))
  for(const k in scenarios){
    const g=game(k,forScenario(k),1,1,52)
    assert.equal(g.choose(0,0),false);assert.equal(g.choose(1,-1),false)
    for(let i of [0,1]){
      let s=g.view(i)
      assert.equal(s.P[i].hand.length,5);assert.equal(s.P[1-i].hand,5)
      assert.equal(s.P[i].deck,k==='p'?6:5)
      assert.equal(s.E.length,5);assert.equal(s.prompt.i,1)
      if(!i)assert.equal(s.prompt.opts,undefined)
      assert.deepEqual(s.E.flatMap(e=>e.q.map(x=>x.k)),Array.from({length:10},(_,j)=>k+(j+1)))
    }
  }
});
test('Each setup requires one integer Rewind 1–4, separate from the ten deck cards',()=>{
 const {rewind,...missing}=players[0]
 assert.equal(validSet(missing),false)
 for(const value of [undefined,null,false,true,'1','x2',0,-1,5,2.5,NaN,Infinity,[],[1],[1,2],{}]){
   const bad={...missing,rewind:value}
   assert.equal(validSet(bad),false)
   assert.throws(()=>game('f',[bad,players[1]],0,0,3),/Invalid setup/)
 }
 for(const blue of [1,2,3,4])for(const red of [1,2,3,4]){
   const teams=withRewinds(blue,red)
   assert.ok(teams.every(validSet))
   const g=game('f',teams,0,0,12)
   for(const seat of [0,1]){
     const v=g.view(seat)
     assert.deepEqual(v.P.map(p=>p.rew),[[blue],[red]])
     assert.equal(v.P[seat].deck+v.P[seat].hand.length,10)
     assert.ok(v.P[seat].hand.every(x=>!x.k.startsWith('x')))
   }
   assert.ok(!g.prompt.opts.some(o=>o.op==='rewind'))
 }
})

for(const choice of [1,2,3,4])test('Rewind '+choice+' costs one discard from its matching Era and stays spent',()=>{
 const {g,rounds,step}=match('w',8,0,withRewinds(choice,choice))
 const options=()=>g.prompt.opts.filter(o=>o.op==='rewind')
 for(let n=0;n<choice;n++){
   assert.equal(g.view(0).cur,n)
   assert.deepEqual(options(),[])
   rounds()
 }
 assert.equal(g.view(0).cur,choice)
 const i=g.prompt.i,j=1-i,previous=g.view(i).P[i]
 assert.equal(options().length,previous.hand.length)
 assert.ok(options().every(o=>o.k==='x'+choice&&o.e===choice-1))
 const paid=options()[0].hand
 step('rewind')
 for(const seat of [0,1]){
   const v=g.view(seat)
   assert.equal(v.cur,choice-1)
   assert.deepEqual(v.P[i].rew,[])
   assert.deepEqual(v.P[j].rew,[choice])
   assert.equal(v.stats[i].rewind,1)
   assert.equal(v.stats[j].rewind,0)
   assert.equal(v.P[i].discard.at(-1).id,paid)
   const used=v.effects.find(f=>f.kind==='rewind')
   assert.deepEqual(v.ban.filter(x=>x.k==='x'+choice),[{k:'x'+choice,o:i,id:used.id}])
   assert.notEqual(used.id,paid)
   assert.equal(v.scene.source,'x'+choice)
 }
 assert.equal(g.view(i).P[i].hand.length,previous.hand.length-1)
 assert.deepEqual(options(),[])
 rounds()
 assert.equal(g.view(0).cur,choice)
 assert.equal(g.prompt.i,j)
 assert.ok(options().length)
 step('discard')
 assert.equal(g.prompt.i,i)
 assert.deepEqual(options(),[])
 assert.deepEqual(g.view(i).P[i].rew,[])
})

test('A player who passes their matching Era cannot rewind from a later one',()=>{
 const {g,step,rounds}=match('w',8,0,withRewinds(1,2))
 rounds()
 assert.equal(g.prompt.i,1)
 assert.ok(!g.prompt.opts.some(o=>o.op==='rewind'))
 step('discard')
 assert.ok(g.prompt.opts.some(o=>o.op==='rewind'&&o.k==='x1'))
 rounds()
 assert.equal(g.prompt.i,0)
 assert.deepEqual(g.view(0).P[0].rew,[1])
 assert.ok(!g.prompt.opts.some(o=>o.op==='rewind'))
 step('discard')
 assert.ok(g.prompt.opts.some(o=>o.op==='rewind'&&o.k==='x2'))
})

test('Simultaneous empty hands resolve history and alternate initiative',()=>{
 let g=game('f',players,0,0,25)
 while(g.view(0).round===1){
   let {i,opts}=g.prompt,n=opts.findIndex(o=>o.op==='discard'||o.label==='Keep on top')
   g.choose(i,Math.max(n,0))
 }
 let s=g.view(0);assert.equal(s.cur,1);assert.equal(s.init,1);assert.equal(s.E[0].q.length,0)
 assert.equal(s.E[0].rows.filter(unit).length,2)
 assert.equal(s.E[1].power[0],1)
});
test('A Rewind restores oldest play first and protects the Battlefield',()=>{
 const g=game('w',players,0,0,16)
 const step=op=>{let {opts,i}=g.prompt,n=opts.findIndex(o=>o.op===op);assert.ok(n>=0,op);g.choose(i,n)}
 for(let n=0;n<100&&g.view(0).round===1;n++){
   if(g.prompt.kind==='turn')step('discard');else g.choose(g.prompt.i,0)
 }
 let s=g.view(0);assert.equal(s.cur,1)
 for(let n=0;n<2;n++){
   let {opts,i}=g.prompt;g.choose(i,opts.findIndex(o=>o.op==='play'&&['d2','d7','d9'].includes(o.k))>=0?opts.findIndex(o=>o.op==='play'&&['d2','d7','d9'].includes(o.k)):opts.findIndex(o=>o.op==='discard'))
   while(g.prompt.kind!=='turn')g.choose(g.prompt.i,0)
 }
 let before=g.view(0).E[1].rows.map(x=>x.id)
 step('rewind')
 assert.equal(g.prompt.kind,'turn')
 s=g.view(0);assert.equal(s.cur,0);assert.equal(s.P[1].rew.includes(1),false)
 assert.deepEqual(s.E[1].q.slice(0,before.length).map(x=>x.id),before)
 assert.equal(s.E[1].q.at(-1).k,'w4')
});
test('Each physical card can be Secured only once in a round',()=>{
 let g=game('f',players,0,0,19);
 for(let j=0;j<120&&g.prompt;j++){
   let {opts,i}=g.prompt
   let n=opts.findIndex(o=>o.op==='discard'||o.label==='Skip')
   g.choose(i,n>=0?n:0)
   let s=g.view(0);
   for(let b of s.E)for(let i of [0,1])assert.ok(b.rows.filter(x=>rev(x)&&x.i===i).length<=3)
   let round=s.log.slice(0,s.log.findIndex(l=>l.startsWith('Round ')))
   assert.ok(round.filter(l=>l.includes('Secures Fall of Robespierre')).length<=1)
 }
 let s=g.view(0);assert.ok(s.round>5);assert.equal(s.E[4].q.at(-1).k,'f10')
});


// Drive ordinary plays in both seats. The tests never modify a hidden deck,
// an actor, or a public snapshot to manufacture a position.
function match(mode,seed,init=0,teams=players){
 const picks=['d11','d14','d9','d2','d15','d1','d17','d20','d4','d8']
 const g=game(mode,teams.map((p,i)=>({...p,chief:i?'c2':'c4',picks})),0,init,seed,{paced:true})
 const choose=match=>{
   const {i,title,opts}=g.prompt
   const ix=opts.findIndex(match)
   assert.notEqual(ix,-1,title+' · '+opts.map(o=>o.label).join(', '))
   assert.ok(g.choose(i,ix))
 }
 const step=(op,k,e)=>choose(o=>o.op===op&&(!k||o.k===k)&&(e==null||o.e===e))
 const rounds=(n=1,onStep=()=>{})=>{
   const end=g.view(0).round+n
   for(let steps=0;g.prompt&&g.view(0).round<end;steps++){
     assert.ok(steps<n*100,'Round should finish')
     const s=g.view(0)
     onStep(s)
     if(g.prompt.kind==='queue')assert.ok(g.advance(s.serial))
     else{
       const {i,opts}=g.prompt
       const j=opts.findIndex(o=>o.op==='discard'||o.op==='end'||['Skip','Finish cleanup','Decline','Keep on top'].includes(o.label))
       assert.ok(g.choose(i,Math.max(0,j)))
     }
   }
 }
 return {g,choose,step,rounds}
}

test('Double Agent transfers normal Power, forces a private discard and can be paid for again',()=>{
 const {g,choose,step}=match('p',85)
 step('play','d15');step('play','d15')
 assert.ok(!g.prompt.opts.some(o=>o.op==='action'&&o.k==='d15'))
 step('play','luther');step('play','pope')
 assert.deepEqual(g.view(0).E[0].power,[2,3])
 for(const [i,k,power]of [[0,'luther',[1,4]],[1,'pope',[3,2]],[0,'pope',[1,4]]]){
   const j=1-i
   assert.equal(g.prompt.i,i)
   const before=g.view(i).P[i].hand
   step('action','d15')
   assert.equal(g.view(i).P[i].hand.length,before.length-1)
   step(undefined,k)
   const state=g.view(i),b=state.E[0]
   assert.deepEqual(b.power,power)
   const unit=b.rows.find(x=>x.k===k)
   assert.equal(unit.i,j)
   assert.equal(unit.power,cards[k].p)
   assert.equal(b.rows.find(x=>x.i===i&&x.k==='d15').acted,undefined)
   assert.deepEqual(state.prompt,{i:j})
   const hand=g.view(j).P[j].hand
   assert.equal(g.prompt.source,'d15')
   assert.deepEqual(g.prompt.opts.map(o=>o.cardId),hand.map(h=>h.id))
   const picked=hand.at(-1)
   choose(o=>o.cardId===picked.id)
   for(const seat of [0,1]){
     const v=g.view(seat)
     assert.ok(v.P[j].discard.some(x=>x.id===picked.id))
     assert.equal(v.scene.mark.id,unit.id)
     assert.equal(v.scene.mark.i,j)
     assert.equal(v.scene.source,'d15')
   }
 }
 assert.deepEqual(g.view(0).stats.map(x=>x.action),[2,1])
 assert.equal(g.prompt.kind,'queue')
})

test('The Pruner can erase both queued cards in two separate paid actions',()=>{
 const {g,step}=match('r',194)
 step('play','d9');step('play','d9')
 for(let n=0;n<2;n++){step('play','d14');step(undefined,'d9')}
 step('play','d11')
 for(let left=2;left>0;left--){
   step('discard')
   const before=g.view(0)
   step('action','d11')
   assert.equal(g.view(0).P[0].hand.length,before.P[0].hand.length-1)
   assert.deepEqual(g.prompt.opts.map(o=>o.k),Array(left).fill('d9'))
   step(undefined,'d9')
   const b=g.view(0).E[0]
   assert.equal(b.rows.find(x=>x.k==='d11').acted,undefined)
   assert.equal(b.q.filter(x=>x.k==='d9').length,left-1)
 }
 assert.equal(g.view(0).stats[0].action,2)
})

test('Pruner and Manipulator cannot spend a hand card when there is no valid target',()=>{
 const {g,step}=match('p',4)
 step('play','d15');step('play','d11')
 assert.ok(!g.prompt.opts.some(o=>o.op==='action'&&o.k==='d15'))
 step('discard')
 assert.ok(!g.prompt.opts.some(o=>o.op==='action'&&o.k==='d11'))
})

test('Double Agent still transfers a unit when the opponent has no legal discard',()=>{
 const {g,step}=match('p',85,1)
 step('discard');step('play','d15')
 step('discard');step('play','luther')
 for(let j=0;j<5;j++)step('discard')
 assert.equal(g.view(1).P[1].hand.length,0)
 step('action','d15');step(undefined,'luther')
 assert.equal(g.prompt.kind,'queue')
 assert.equal(g.view(1).E[0].rows.find(x=>x.k==='luther').i,1)
})

test('Courier can erase an opposing Event in the same Era',()=>{
 const {g,step}=match('f',2)
 step('play','d17');step(undefined,'f1')
 step('play','d1')
 const event=g.view(0).E[0].rows.find(x=>x.k==='d17')
 assert.equal(event.i,0)
 assert.deepEqual(g.prompt.opts.map(o=>o.cardId),[event.id])
 step(undefined,'d17')
 assert.ok(g.view(0).P[0].discard.some(x=>x.id===event.id))
})

for(const target of ['p2','pam'])test('Iconoclast can erase a friendly '+cards[target].n,()=>{
 const {g,step,rounds}=match('p',0)
 step('deploy');rounds()
 step('discard');step('play','d20',0)
 assert.deepEqual(g.prompt.opts.map(o=>o.k),['p2','pam'])
 assert.equal(g.prompt.opts[1].flag,'0-0')
 step(undefined,target)
 const s=g.view(0)
 assert.deepEqual(s.E[0].flags,[Number(target!=='pam'),0])
 assert.equal(s.P[0].discard.some(x=>x.k==='p2'),target==='p2')
})

for(const timing of ['before','after'])test('Dictator for Life erases itself for free '+timing+' spending a card',()=>{
 const {g,step,rounds}=match('r',0)
 rounds()
 const before=g.view(0),legacy=before.E[0].rows.find(x=>x.k==='r2')
 assert.equal(before.E[1].power[0],1)
 assert.equal(g.prompt.i,1)
 assert.ok(!g.prompt.opts.some(o=>o.k==='r2'))
 step('discard')
 if(timing==='after')step('discard')
 const ability=g.prompt.opts.find(o=>o.free&&o.k==='r2')
 assert.equal(ability.actionId,legacy.id)
 assert.equal(ability.op,'free')
 assert.equal(ability.hand,undefined)
 step('free','r2')
 const now=g.view(0)
 assert.equal(now.P[0].hand.length,before.P[0].hand.length-Number(timing==='after'))
 assert.ok(now.P[0].discard.some(x=>x.id===legacy.id))
 assert.equal(now.E[1].power[0],0)
 assert.equal(now.scene,undefined)
 assert.equal(now.stats[0].action,0)
 assert.equal(g.prompt.i,timing==='before'?0:1)
})

for(const protect of [false,true])test('Soren can erase a rival only when the friendly unit is erased · protection '+protect,async()=>{
 const {g,step,rounds,choose}=match('f',10)
 rounds(2)
 step('deploy');step('deploy')
 step('move','c4',1);step('move','c2',1)
 step('action','c4');step(undefined,'c4')
 choose(o=>o.label===(protect?'Erase Lafayette':'Decline'))
 assert.equal(g.view(0).P[0].zone,!protect)
 assert.equal(g.prompt.title==='Erase an opponent as well?',!protect)
 const {actionPlan}=await import('../action.js')
 const {scene}=g.view(0)
 assert.equal(scene.kind,'command')
 assert.equal(scene.cast[0].k,protect?'f3':'c4')
 const plan=actionPlan(scene.kind,scene.cast,false,scene.source,scene)
 assert.equal(!!plan.selfErase,!protect)
 if(protect)assert.equal(plan.files.lead,'films/cast/lead-order-c4.webp')
})

test('Open Debate flips and draws once, then transfers the Theses into the opposing discard',()=>{
 const {g,step,rounds}=match('p',10)
 rounds()
 const before=g.view(0)
 assert.deepEqual(before.E[0].flags,[1,0])
 step('discard');step('action','p2');step(undefined,'pam')
 for(const i of [0,1]){
   const v=g.view(i)
   assert.equal(g.view(0).P[0].hand.length,before.P[0].hand.length)
   assert.equal(v.P[0].deck,before.P[0].deck-1)
   assert.deepEqual(v.E[0].flags,[0,1])
   assert.equal(v.P[1].discard.at(-1).k,'p2')
   assert.ok(!v.E[0].rows.some(x=>x.k==='p2'))
 }
})

test('A Bull flips a Pamphlet in the closing Era only after its production in the next Era',()=>{
 const {g,step,rounds}=match('p',7,1)
 step('deploy');step('play','luther');step('discard')
 step('erase');step(undefined,'luther')
 let closing
 rounds(1,s=>{if(s.resolution?.k==='p2'&&s.resolution.stage==='result')closing=s.E.map(b=>b.flags)})
 assert.deepEqual(closing.slice(0,2),[[1,1],[1,0]])
 assert.deepEqual(g.view(0).E.slice(0,2).map(b=>b.flags),[[0,2],[2,0]])
 step('discard');step('play','d20',0);step(undefined,'bull')
 assert.deepEqual(g.view(1).E[0].flags,[0,1])
})

test('Each side claims a Historical bonus only once per Era, even after a Rewind',()=>{
 const {g,step,rounds}=match('p',10,0,withRewinds(2,3))
 rounds(2)
 const prior=g.view(0)
 assert.deepEqual(prior.E[0].flags,[1,0])
 assert.deepEqual(prior.E[1].flags,[0,2])
 assert.deepEqual(prior.E[2].flags,[1,0])
 // Era III has not resolved yet. Advance to IV, rewind to III, then
 // place both III cards back in the Queue by rewinding again.
 rounds()
 assert.deepEqual(g.view(0).E[2].flags,[2,0])
 step('rewind');step('rewind')
 assert.equal(g.view(0).cur,1)
 assert.ok(g.view(0).E[2].q.some(x=>x.k==='p5'))
 rounds(2)
 assert.deepEqual(g.view(0).E[2].flags,[2,0])
})

test('Peace of Augsburg remains in the Queue as a Legacy and never triggers Hired Muscle',()=>{
 const {g,step,rounds}=match('p',2)
 assert.equal(cards.p10.t,'Legacy')
 rounds(4)
 step('play','d9')
 while(g.prompt.kind==='turn')step('discard')
 while(g.prompt.kind==='queue')g.advance(g.view(0).serial)
 assert.equal(g.prompt.source,'p10')
 step(undefined,'bull')
 step(undefined,undefined,0)
 const s=g.view(0)
 assert.equal(s.resolution.stage,'result')
 assert.equal(s.resolution.winner,undefined)
 assert.equal(s.E[4].q.at(-1).k,'p10')
 assert.ok(s.E[4].rows.some(x=>x.k==='d9'))
 assert.equal(s.scene.after,undefined)
 assert.deepEqual(s.E[0].flags,[1,1])
})

for(const init of [0,1])test('German New Testament obeys the '+(init?'Holy See':'Reformation')+' Objective',()=>{
 const {g,step,rounds}=match('p',10,init)
 rounds(3)
 step('discard')
 const previous=g.view(0).E[3].flags
 step('action','p6')
 if(g.prompt.source==='p6')step(undefined,undefined,3)
 assert.deepEqual(g.view(0).E[3].flags,init?[previous[0]-1,previous[1]+1]:[previous[0]+1,previous[1]])
})

test('With all 15 tokens in play Peace of Augsburg skips placement and still scores',()=>{
 const {g,step,rounds}=match('p',4)
 step('play','luther');step('discard');step('erase');step(undefined,'luther')
 let counted=false
 rounds(5,s=>{
   const total=s.E.flatMap(b=>b.flags).reduce((a,b)=>a+b,0)
   assert.ok(total<=15)
   if(s.resolution?.k==='p10'){
     assert.equal(total,15)
     assert.equal(g.prompt.kind,'queue')
     counted=true
   }
 })
 assert.ok(counted)
 assert.equal(g.view(0).win,0)
})

function startTokenRound(mode){
  const g=game(mode,players,0,0,25)
  function step(match){
    const {i,opts,title}=g.prompt
    const choice=opts.findIndex(match)
    assert.ok(choice>=0,title)
    assert.ok(g.choose(i,choice))
  }
  for(let n=0;n<20&&g.view(0).round===1;n++){
    step(o=>o.op==='discard'||['Keep on top','Skip','Deploy Infantry'].includes(o.label))
  }
  assert.equal(g.view(0).round,2)
  return {g,step}
}

for(const friendly of [true,false]){
  test('Erasing '+(friendly?'friendly':'opposing')+' Infantry immediately replenishes the reserve',()=>{
    const {g,step}=startTokenRound('w')
    const before=g.view(0)
    const id=before.E[1].rows.find(x=>x.k==='infantry').id
    if(friendly)step(o=>o.op==='erase')
    else{
      step(o=>o.op==='discard')
      step(o=>o.op==='play'&&o.k==='d7')
    }
    assert.equal(g.prompt.opts[0].cardId,id)
    step(o=>o.cardId===id)
    assert.equal(g.prompt.kind,'turn')
    for(const seat of [0,1]){
      const s=g.view(seat)
      assert.equal(s.reserve.infantry,before.reserve.infantry+1)
      assert.ok(![...s.E[1].rows,...s.ban,...s.P.flatMap(p=>p.discard)].some(x=>x.id===id))
    }
  })
}

test('The French Revolution starts with four shared Revolutionaries',()=>{
  const g=game('f',players,0,0,25,{paced:true})
  for(const seat of [0,1])assert.equal(g.view(seat).reserve.revolutionary,4)
})

test('Archive can erase two Revolutionaries without offering either to the discard pile',()=>{
  const {g,step}=startTokenRound('f')
  for(const action of ['discard','deploy','discard','action'])step(o=>o.op===action)
  assert.equal(g.view(0).reserve.revolutionary,2)
  for(const count of [3,4]){
    step(o=>o.k==='revolutionary')
    for(const seat of [0,1]){
      const s=g.view(seat)
      assert.equal(s.reserve.revolutionary,count)
      assert.equal(s.reserve.revolutionary+s.E.flatMap(b=>b.rows).filter(x=>x.k==='revolutionary').length,4)
    }
  }
  assert.equal(g.prompt.kind,'turn')
  assert.ok(!g.view(0).E[0].rows.some(x=>x.k==='revolutionary'))
})

test('Reopening signaling cannot downgrade a connected game or reset the lobby',async t=>{
 const {EventEmitter}=await import('node:events')
 const {connect}=await import('../room.js')
 let peer
 globalThis.Peer=class extends EventEmitter{
   constructor(){super();peer=this}
   destroy(){}
 }
 const messages=[]
 const net=connect('ABCD23',true,s=>messages.push(s),()=>{})
 t.after(()=>{net.close();delete globalThis.Peer})
 const channel=Object.assign(new EventEmitter(),{metadata:{ticket:'guest'},open:true,send(){},close(){this.open=false}})
 peer.emit('open')
 peer.emit('connection',channel)
 channel.emit('open')
 peer.emit('open')
 assert.deepEqual(messages,['Room open','Connected'])
})

for(const reply of [{type:'lobby',id:0,mode:'f'},{type:'state',id:42,v:{serial:7}},{type:'full'}]){
 test('Guest handles '+reply.type+' when hello precedes channel open',async t=>{
   const {EventEmitter}=await import('node:events')
   const {connect}=await import('../room.js')
   const sent=[],status=[],received=[]
   let peer
   const channel=Object.assign(new EventEmitter(),{open:false,send(m){sent.push(m)},close(){this.open=false}})
   globalThis.Peer=class extends EventEmitter{
     constructor(){super();peer=this}
     connect(){return channel}
     destroy(){this.destroyed=true}
   }
   const net=connect('GUEST2',false,s=>status.push(s),m=>received.push(m))
   t.after(()=>{net.close();delete globalThis.Peer})
   peer.emit('open')
   channel.emit('data',{type:'hello'})
   channel.open=true
   channel.emit('open')
   channel.emit('data',{type:'ping'})
   assert.deepEqual(status,[])
   assert.deepEqual(sent,[{type:'sync'}])
   channel.emit('data',reply)
   channel.emit('data',{type:'hello'})
   if(reply.type==='full'){
     assert.equal(peer.destroyed,true)
     assert.deepEqual(status,['Room full. Ask the host for a new code.'])
     assert.deepEqual(received,[])
   }else{
     assert.deepEqual(status,['Connected'])
     assert.deepEqual(received,[reply])
   }
   assert.deepEqual(sent,[{type:'sync'}])
 })
}

test('Queue pacing isolates the reveal, effects and result of each physical card',()=>{
 const g=game('f',players,0,0,25,{paced:true})
 for(let n=0;n<10;n++){
   const {i,opts}=g.prompt
   assert.ok(g.choose(i,opts.findIndex(o=>o.op==='discard')))
 }
 for(const [n,k] of ['f1','f2'].entries()){
   const a=g.view(0),r=a.resolution
   assert.deepEqual(r,g.view(1).resolution)
   assert.equal(r.k,k)
   assert.equal(r.stage,'reveal')
   assert.equal(a.E[0].q.length,2-n)
   assert.equal(a.E[0].q[0].secured,undefined)
   assert.equal(r.reason,'initiative')
   assert.equal(g.choose(0,0),false)
   assert.equal(g.advance(a.serial-1),false)
   assert.ok(g.advance(a.serial))
   assert.equal(g.advance(a.serial),false)
   const b=g.view(0)
   assert.equal(b.resolution.stage,'result')
   assert.equal(b.resolution.k,k)
   assert.match(b.resolution.outcome,n?/\+2 Power in Era I/:/\+1 Power in Era II/)
   assert.equal(b.E[0].q.length,1-n)
   assert.deepEqual(b.effects.filter(f=>f.kind==='secure').map(f=>f.k),[k])
   assert.ok(g.advance(b.serial))
 }
 assert.equal(g.view(0).round,2)
 assert.equal(g.view(0).resolution,undefined)
 assert.equal(g.advance(g.view(0).serial),false)
})

test('Both players see films in the resolving Queue, even in an earlier Commander Era',()=>{
 const g=game('w',withRewinds(1,2),0,0,25,{paced:true})
 function choose(match){
   const {opts,i,title}=g.prompt,index=opts.findIndex(match)
   assert.ok(index>=0,title)
   assert.ok(g.choose(i,index))
 }
 function check(kind,e){
   const scene=g.view(0).scene
   assert.equal(scene.kind,kind)
   assert.equal(scene.e,e)
   assert.deepEqual(scene,g.view(1).scene)
 }
 // Leave the Commander in I. Its Battlefield resolves again after II.
 choose(o=>o.op==='deploy')
 let remote=false
 for(let n=0;n<60&&!remote;n++){
   const v=g.view(0)
   if(v.prompt.kind==='queue'){
     const {stage,e,k}=v.resolution
     if(stage==='result'){
       check(k==='w2'||k==='w4'?'battle':'story',e)
       remote=v.cur===1&&e===0
     }
     assert.ok(g.advance(v.serial))
   }else choose(o=>o.op==='discard'||['Skip','Finish cleanup','Infantry in III'].includes(o.label))
 }
 assert.ok(remote)
 choose(o=>o.label==='Erase Infantry')
 check('command',0)
 choose(o=>o.label==='Finish cleanup')
 assert.equal(g.view(0).cur,2)
 choose(o=>o.op==='erase')
 choose(o=>o.k==='fighter')
 check('release',2)
 choose(o=>o.op==='rewind')
 check('story',1)
 assert.equal(g.view(0).scene.source,'x2')
})

test('Pacing preserves decisions and outcomes across scenarios, including Rewinds',()=>{
 for(const mode of Object.keys(scenarios)){
   const fast=game(mode,forScenario(mode),1,0,71)
   const slow=game(mode,forScenario(mode),1,0,71,{paced:true})
   let steps=0
   for(let n=0;n<175;n++){
     while(slow.prompt?.kind==='queue'){
       assert.ok(++steps<500)
       assert.ok(slow.advance(slow.view(0).serial))
     }
     assert.deepEqual(slow.prompt,fast.prompt)
     const comparable=g=>{
       const {serial,effects,resolution,scene,...rest}=g.view(0)
       return rest
     }
     assert.deepEqual(comparable(slow),comparable(fast))
     if(!fast.prompt)break
     const {i,opts}=fast.prompt
     const index=Math.max(0,opts.findIndex(o=>o.op==='rewind'||o.op==='discard'))
     assert.equal(slow.advance(slow.view(0).serial),false)
     assert.ok(slow.choose(i,index));assert.ok(fast.choose(i,index))
   }
   assert.ok(steps>=4,mode)
 }
})

for(const timing of ['before','after']){
 test('Keeping Watch is free and optional '+timing+' a normal play',()=>{
   const g=game('f',players,0,0,0,{paced:true})
   const step=match=>{
     const {i,opts,title}=g.prompt
     const index=opts.findIndex(match)
     assert.ok(index>=0,title)
     assert.ok(g.choose(i,index))
   }
   const watch=o=>o.free&&o.k==='d6'
   const discard=()=>step(o=>o.op==='discard')
   step(o=>o.op==='deploy');discard()
   step(o=>o.op==='play'&&o.k==='d6');discard()
   assert.ok(!g.prompt.opts.some(watch))
   step(o=>o.op==='move')
   assert.equal(g.prompt.kind,'turn')
   assert.equal(g.prompt.opts.find(watch).actionId,g.view(0).E[0].rows.find(x=>x.k==='d6').id)
   if(timing==='before'){
     step(o=>o.op==='end')
     assert.ok(!g.prompt.opts.some(watch))
     discard()
     assert.ok(g.prompt.opts.some(o=>o.op==='play'))
   }
   const prev=g.view(0).P[0]
   step(watch)
   const next=g.view(0).P[0]
   assert.deepEqual(next.hand,prev.hand)
   assert.deepEqual(next.discard,prev.discard)
   assert.equal(next.deployed,0)
   assert.ok(!g.prompt.opts.some(watch))
   if(timing==='before'){
     assert.equal(g.prompt.i,0)
     step(o=>o.op==='move')
   }
   assert.equal(g.prompt.i,1)
 })
}

test('Safe Passage requires a future target and erases the chosen unit even when Idris stays',()=>{
 const g=game('f',players,0,1,77,{paced:true})
 const step=match=>{
   const {opts,i,title}=g.prompt
   const index=opts.findIndex(match)
   assert.ok(index>=0,title)
   assert.ok(g.choose(i,index))
 }
 for(let n=0;n<2;n++)step(o=>o.op==='deploy')
 assert.ok(!g.prompt.opts.some(o=>o.op==='action'&&o.k==='c2'))
 step(o=>o.op==='discard')
 step(o=>o.op==='move')
 step(o=>o.op==='discard')
 step(o=>o.op==='play'&&o.k==='d2'&&o.e===1)
 assert.equal(g.view(1).scene,undefined)
 step(o=>o.op==='action'&&o.k==='c2')
 const {rows}=g.view(1).E[1]
 assert.equal(g.prompt.source,'c2')
 assert.deepEqual(g.prompt.opts.map(o=>o.cardId),rows.map(x=>x.id))
 const target=rows.find(x=>x.k==='d2')
 step(o=>o.cardId===target.id)
 step(o=>o.label==='Stay')
 for(const seat of [0,1]){
   const s=g.view(seat)
   assert.equal(s.P[1].deployed,0)
   assert.ok(s.P[0].discard.some(x=>x.id===target.id))
   assert.deepEqual(s.E[1].rows.map(x=>x.k),['c1'])
   assert.equal(s.E[1].power[0],2)
 }
})

for(const [chief,commander] of [['c2','Idris Okoro'],['c6','Silas Grey']]){
 test(commander+' can erase an opponent and move to that Era',async()=>{
   const g=game('f',[{...players[0],chief},{...players[1],chief:'c3'}],0,0,77,{paced:true})
   function doMove(op){
     const {i,opts}=g.prompt
     const n=opts.findIndex(o=>o.op===op)
     assert.ok(n!==-1,op)
     assert.ok(g.choose(i,n))
   }
   doMove('deploy');doMove('deploy')
   doMove(chief==='c2'?'discard':'move')
   doMove(chief==='c2'?'move':'discard')
   const s=g.view(0),target=s.P[1].chief.id,eraBefore=s.P[1].deployed
   assert.ok(g.prompt.opts.some(o=>o.op==='action'&&o.k===chief&&o.sub.includes('opposing')))
   doMove('action')
   assert.deepEqual(g.prompt.opts.map(o=>o.cardId),[target])
   assert.ok(g.choose(0,0))
   assert.equal(g.view(0).P[1].zone,true)
   const scene=g.view(0).scene
   assert.equal(scene.kind,'command')
   assert.equal(scene.e,eraBefore)
   assert.equal(scene.source,chief)
   assert.deepEqual(scene.cast,[{id:target,k:'c3',i:1}])
   const {actionPlan}=await import('../action.js')
   const plan=actionPlan(scene.kind,scene.cast,false,scene.source,scene)
   assert.ok(!plan.selfErase)
   assert.equal(plan.files.lead,'films/cast/lead-order-'+chief+'.webp')
   assert.equal(plan.files['glass-c3'],'films/cast/glass-c3.webp')
   assert.deepEqual(scene,g.view(1).scene)
   assert.equal(g.prompt.opts[0].label,'Move')
   assert.ok(g.choose(0,0))
   assert.equal(g.view(0).P[0].deployed,eraBefore)
   assert.equal(g.view(0).scene,undefined)
 })
}

test('Stalker waits through play and securing, then pursues at the Era transition',()=>{
 const {g,step,rounds}=match('p',7)
 step('play','d2')
 const id=g.view(0).E[0].rows[0].id
 for(const i of [0,1])assert.equal(g.view(i).scene,undefined)
 step('play','d14');step(undefined,'d2')
 assert.equal(g.view(0).scene.kind,'lance')
 const results=[]
 rounds(1,s=>{
   const r=s.resolution
   if(r?.stage!=='result')return
   results.push(r.k)
   assert.equal(s.scene,undefined)
   if(r.k==='d2')assert.ok(s.E[0].rows.some(x=>x.id===id))
   if(r.k==='p1')assert.match(r.outcome,/\+1 token in Era I/)
 })
 assert.deepEqual(results,['p1','p2','d2'])
 const v=g.view(0)
 assert.equal(v.resolution,undefined)
 assert.equal(v.scene.kind,'story')
 assert.equal(v.scene.source,'d2')
 assert.equal(v.scene.sourceId,id)
 assert.equal(v.scene.e,1)
 assert.deepEqual(v.scene.moves,[{id,k:'d2',i:0,from:0,to:1}])
 assert.deepEqual(v.scene,g.view(1).scene)
 assert.ok(v.E[1].rows.some(x=>x.id===id))
 step('discard')
 assert.equal(g.view(0).scene,undefined)
})

test('A different card moving Stalker shows only the actual movement effect',()=>{
 const {g,step,rounds}=match('p',2)
 step('play','d2');step('discard')
 step('play','d8');step(undefined,'d2');step(undefined,undefined,1)
 const s=g.view(0).scene
 assert.equal(s.source,'d8')
 assert.equal(s.moves[0].k,'d2')
 rounds()
 assert.equal(g.view(0).scene,undefined)
})

for(const both of [false,true])test('Relentless Pursuit omits blocked Stalkers · '+(both?'only opponent moves':'no movement'),()=>{
 const {g,choose,step,rounds}=match('p',35)
 step('play','d2')
 if(both)step('play','d2')
 else step('discard')
 const reserve=g.view(0).P[0].hand.find(x=>x.k==='luther').id
 step('deploy');step('discard')
 choose(o=>o.op==='move'&&o.hand===reserve);step('discard')
 step('play','d1',1);step('discard');step('play','d11',1)
 rounds()
 const v=g.view(0)
 assert.equal(v.cur,1)
 assert.ok(v.E[0].rows.some(x=>x.k==='d2'&&x.i===0))
 if(both){
   const moved=v.E[1].rows.find(x=>x.k==='d2'&&x.i===1)
   assert.deepEqual(v.scene.moves,[{id:moved.id,k:'d2',i:1,from:0,to:1}])
   assert.equal(v.scene.sourceId,moved.id)
   assert.equal(v.scene.i,1)
 }else assert.equal(v.scene,undefined)
})

test('A final cleanup erasure plays before the Stalker film on the same step',()=>{
 const {g,step,choose}=match('r',0)
 step('play','d2');step('discard')
 step('deploy');step('discard');step('move')
 for(let n=0;n<30&&!g.prompt.title?.startsWith('Cleanup');n++){
   if(g.prompt.kind==='queue')g.advance(g.view(0).serial)
   else choose(o=>o.op==='discard'||o.op==='end'||o.label==='Skip'||o.label.startsWith('+2'))
 }
 step(undefined,'c4')
 const {scene,round}=g.view(0)
 assert.equal(round,2)
 assert.equal(scene.kind,'command')
 assert.equal(scene.cast[0].k,'c4')
 assert.equal(scene.after.source,'d2')
 assert.equal(scene.after.e,1)
 assert.deepEqual(scene,g.view(1).scene)
})

for(const [mode,seed] of [['r',0],['p',3]]){
 test(scenarios[mode][0]+' skips empty Era II after both Informants empty its Queue',()=>{
   const g=game(mode,withRewinds(1,2),0,0,seed,{paced:true})
   const step=match=>{
     const {i,opts,title}=g.prompt
     const index=opts.findIndex(match)
     assert.ok(index>=0,title)
     assert.ok(g.choose(i,index))
   }
   for(const op of ['deploy','move'])for(const i of [0,1]){
     const hand=g.view(i).P[i].hand
     step(o=>o.op===op&&!['d2','d6'].includes(hand.find(x=>x.id===o.hand).k))
   }
   for(let n=0;n<2;n++){
     step(o=>o.op==='play'&&o.k==='d6'&&o.e===1)
     step(o=>o.label==='Move card')
   }
   for(let n=0;n<2;n++)step(o=>o.op==='play'&&o.k==='d2'&&o.e===0)
   for(let n=0;n<2;n++)step(o=>o.op==='discard')
   const resolved=[]
   for(let n=0;n<40&&g.view(0).round===1;n++){
     const v=g.view(0)
     if(g.prompt.kind==='queue'){
       if(v.resolution.stage==='result')resolved.push(v.resolution.k)
       assert.ok(g.advance(v.serial))
     }else{
       const {i,opts}=g.prompt
       const choice=opts.findIndex(o=>['Finish cleanup','Play unit','Skip'].includes(o.label))
       assert.ok(g.choose(i,Math.max(0,choice)))
     }
   }
   assert.deepEqual(resolved,[4,3,1,2].map(n=>mode+n))
   for(const i of [0,1]){
     const s=g.view(i)
     assert.equal(s.round,2)
     assert.equal(s.cur,2)
     assert.equal(s.init,1)
     assert.equal(s.P[i].hand.length,5)
     assert.equal(s.E[1].q.length,0)
     assert.deepEqual(s.E[2].q.map(x=>x.k),[mode+'5',mode+'6'])
     const moved=s.E[2].rows.filter(x=>x.k==='d2')
     // Diet of Worms erases one of the Stalkers before the Era ends.
     assert.equal(moved.length,mode==='p'?1:2)
     assert.equal(s.scene.source,'d2')
     assert.equal(s.scene.e,2)
     assert.deepEqual(s.scene.moves,moved.map(({id,k,i})=>({id,k,i,from:0,to:2})))
     if(mode==='p'){
       assert.deepEqual(s.E[1].flags,[0,0])
       assert.deepEqual(s.E[2].flags,[1,0])
     }
   }
   step(o=>o.op==='rewind'&&o.e===1)
   assert.equal(g.view(0).cur,1)
   assert.ok(g.view(0).E[2].q.some(x=>x.k==='d2'))
 })
}


test('Rewind sends Infantry and Fighters straight into their Queues in both views',()=>{
  const {g,step}=startTokenRound('w')
  const before=g.view(0)
  step(o=>o.op==='rewind')
  assert.equal(g.prompt.kind,'turn')
  for(const seat of [0,1]){
    const s=g.view(seat)
    assert.deepEqual(s.reserve,before.reserve)
    for(const [e,k] of [[1,'infantry'],[2,'fighter']]){
      const id=before.E[e].rows.find(x=>x.k===k).id
      assert.equal(s.E[e].q[0].id,id)
      assert.deepEqual(s.E[e].q.slice(1),before.E[e].q)
      assert.ok(!s.E[e].rows.some(x=>x.id===id))
    }
  }
})

test('Time Lance automatically queues opposing Infantry just above the Battlefield',()=>{
  const {g,step}=startTokenRound('w')
  const before=g.view(0),id=before.E[1].rows.find(x=>x.k==='infantry').id
  step(o=>o.op==='discard')
  step(o=>o.op==='play'&&o.k==='d14')
  step(o=>o.cardId===id)
  assert.equal(g.prompt.kind,'turn')
  for(const seat of [0,1]){
    const s=g.view(seat)
    assert.deepEqual(s.reserve,before.reserve)
    assert.equal(s.E[1].q.at(-2).id,id)
    assert.equal(s.E[1].q.at(-1).k,'w4')
    assert.ok(!s.E[1].rows.some(x=>x.id===id))
  }
})

test('Both clients get the same one-step Reign of Terror cast and public totals',()=>{
 for(const [seed,teams,tie,expected] of [[43,players,false,['f6']],[28,withRewinds(2,3),true,['d2','d6','d6','f7']]]){
   const g=game('f',teams,0,0,seed,{paced:true})
   let rng=seed,seen=false
   for(let n=0;n<400&&g.prompt;n++){
     const v=g.view(0)
     if(v.scene?.kind==='terror'){
       assert.deepEqual(v.scene,g.view(1).scene)
       assert.deepEqual(v.stats,g.view(1).stats)
       assert.equal(v.scene.e,v.resolution.e)
       assert.equal(v.scene.tie,tie)
       assert.deepEqual(v.scene.cast.map(x=>x.k),expected)
       for(const x of v.scene.cast){
         assert.deepEqual(Object.keys(x).sort(),['i','id','k'])
         assert.ok(!v.E.some(b=>b.rows.some(y=>y.id===x.id)))
       }
       assert.ok(v.stats.every(s=>s.play>0&&s.secure>0&&s.rewind>0))
       assert.ok(g.advance(v.serial))
       assert.equal(g.view(0).scene,undefined)
       seen=true;break
     }
     if(g.prompt.kind==='queue')g.advance(v.serial)
     else{
       rng=(Math.imul(1664525,rng)+1013904223)>>>0
       g.choose(g.prompt.i,rng%g.prompt.opts.length)
     }
   }
   assert.ok(seen)
 }
})
test('Finales select the winning commander or faction and skip concessions',async()=>{
 const {finale}=await import('../cinema.js')
 for(const mode of Object.keys(scenarios))for(const win of [0,1]){
   for(let n=1;n<=6;n++){
     const v={mode,win,side:1,P:[{chief:{k:'c'+n}},{chief:{k:'c'+(7-n)}}]}
     const key=finale(v)
     assert.equal(key,mode==='f'?v.P[win].chief.k:mode==='s'?'sA':mode+(win?'A':'B'))
     assert.ok(existsSync('films/'+key+'.mp4'))
     if(mode==='a')assert.equal(finale({...v,side:0}),win===0?'aA':'aB')
     assert.equal(finale({...v,conceded:true}),null)
     assert.equal(finale({...v,win:2}),null)
   }
 }
})

test('Both seats agree on the shots, the alternating angle and the actual outcome for every target',async()=>{
 const {actionPlan}=await import('../action.js')
 const teams=players.map(p=>({...p,picks:starter.map(k=>k==='d3'?'d10':k)}))
 const seen=[]
 let mixedBomb=false
 for(const [seed,limit] of [[20,225],[2,31]]){
   const g=game('w',teams,0,0,seed,{paced:true})
   let rng=seed
   for(let n=0;n<limit&&g.prompt;n++){
     const v=g.view(0)
     if(['assassin','lance','bomb'].includes(v.scene?.kind)){
       assert.deepEqual(v.scene,g.view(1).scene)
       const {kind,cast,fromRight}=v.scene
       const plan=actionPlan(kind,cast,fromRight)
       seen.push([kind,plan.mirrored,...plan.targets.map(y=>y.result)])
       if(kind==='bomb'&&cast.some(isToken)&&cast.some(x=>!isToken(x))){
         mixedBomb=true
         assert.ok(plan.targets.every(x=>x.result==='phase'))
       }
       for(const {result,id,k} of plan.targets){
         assert.ok(!v.E.some(e=>e.rows.some(t=>t.id===id)))
         if(kind==='lance'){
           assert.equal(result,'queue')
           assert.ok(v.E[v.scene.e].q.some(t=>t.id===id))
         }else{
           const effect=isToken({k})?'purge':'erase'
           assert.ok(v.effects.some(f=>f.e===v.scene.e&&f.id===id&&f.k===k&&f.kind===effect))
         }
       }
     }
     if(g.prompt.kind==='queue')g.advance(v.serial)
     else {
       rng=(Math.imul(1664525,rng)+1013904223)>>>0
       g.choose(g.prompt.i,rng%g.prompt.opts.length)
     }
   }
 }
 assert.deepEqual(seen.slice(0,4),[['assassin',false,'phase'],['lance',false,'queue'],['lance',false,'queue'],['assassin',true,'hit']])
 assert.ok(mixedBomb)
})

test('Only shot tokens take physical hits or wrecks across all 43 actors and both angles',async()=>{
 const {actionPlan,paintAction}=await import('../action.js')
 const {inScenario}=await import('../story.js')
 const units=Object.keys(cards).filter(k=>unit({k}))
 assert.equal(units.length,43)
 assert.equal(units.filter(k=>isToken({k})).length,7)
 for(const k of units){
   const actor={k}
   const impact=!isToken(actor)?'phase':['armor','artillery','fighter'].includes(k)?'wreck':'hit'
   const sheet=k==='fighter'?'airborne':'glass-'+k,physical=k==='revolutionary'?'fall':'impact-'+k
   for(const key of ['assassin','bomb','release','command','lance','verdict']){
     if(key==='verdict'&&!inScenario('f',k))continue
     const source=key==='command'?(k==='c2'?'c6':'c2'):key==='assassin'?'d7':undefined
     for(const right of key==='assassin'?[false,true]:[false]){
       const plan=actionPlan(key,[actor],right,source)
       const expected=key==='assassin'?impact:key==='lance'?'queue':'phase'
       const shot=expected==='hit'||expected==='wreck'
       assert.equal(plan.targets[0].result,expected,key+' '+k)
       assert.equal(plan.mirrored,right)
       assert.equal(Object.hasOwn(plan.files,sheet),!shot)
       assert.equal(Object.hasOwn(plan.files,physical),shot)
       if(key==='assassin'){
         const sound=shot?impact:'glass'
         assert.equal(plan.audio,'films/action/assassin-'+sound+(right?'-right':'')+'.mp3')
       }
       for(const path of [...Object.values(plan.files),plan.audio])assert.ok(existsSync(path.split('?')[0]),path)
       const at=t=>traceFrame(plan,paintAction,t).map(d=>d[0])
       assert.ok(at(1.8).includes(shot?physical:sheet),key+' '+k)
       if(shot)assert.ok(at(3.4).includes(physical))
       else assert.equal(at(3.4).includes(sheet),false,key+' '+k)
     }
   }
 }
})

test('All unit paintings have impact anchors and both Assassin shots meet them',async()=>{
 const {centers,projectile,contact,actionPlan}=await import('../action.js')
 for(const k of Object.keys(cards).filter(k=>unit({k}))){
   assert.ok(centers[k]?.every(v=>v>0&&v<1),k)
   const {x,y}=contact(k)
   assert.ok(projectile(1.73,x,y).x<projectile(1.94,x,y).x)
   assert.deepEqual([projectile(2.045,x,y).x,projectile(2.045,x,y).y],[x,y])
   assert.equal(projectile(2.06,x,y),null)
   for(const fromRight of [true,false]){
     assert.equal(actionPlan('assassin',[{k}],fromRight).mirrored,fromRight)
   }
 }
})
test('Time Bomb cuts show every resolved target in order, even repeated tokens',async()=>{
 const {actionPlan}=await import('../action.js')
 for(const n of [1,2,3,6,14,25]){
   const cast=Array.from({length:n},(_,id)=>({id,k:['d6','infantry','fighter','d9'][id%4]}))
   const plan=actionPlan('bomb',cast)
   assert.deepEqual(plan.cuts.map(c=>c.target.id),cast.map(x=>x.id))
   for(const [j,c] of plan.cuts.entries()){
     assert.ok(c.start>=1.2&&c.start<c.at&&c.at<c.end&&c.end<3.75)
     if(j)assert.ok(Math.abs(c.start-plan.cuts[j-1].end)<1e-6)
     assert.ok(existsSync(c.sample))
     assert.equal(c.target.result,'phase')
     assert.equal(c.sample,'films/action/split'+j%3+'.mp3')
   }
 }
 for(const source of ['c1','c2','c3','c4','c5','c6']){
   const plan=actionPlan('command',[{k:'d2'}],false,source)
   assert.equal(plan.files.lead,'films/cast/lead-order-'+source+'.webp')
   assert.equal(plan.cuts[0].target.result,'phase')
 }
})

test('Every chapter and alternative outcome has local art and a soundtrack',async()=>{
 const {storyPlan,preview,chapterKeys,escortPlan}=await import('../story.js')
 const expected=Object.keys(cards).filter(k=>/^(?:[fprwsadx]\d+|luther|pope|funding)$/.test(k))
 assert.deepEqual([...chapterKeys].sort(),expected.sort())
 function files(plan){
   for(const file of [plan.audio,...Object.values(plan.files),...plan.cuts.map(b=>b.sample)])assert.ok(existsSync(file.split('?')[0]),file)
 }
 for(const k of chapterKeys)files(storyPlan(preview(k)))
 for(const k of Object.keys(cards)){
   const plan=escortPlan({k})
   if(plan)files(plan)
 }
 const safe=storyPlan({...preview('r10'),assassinated:false})
 files(safe)
 assert.notEqual(safe.audio,storyPlan(preview('r10')).audio)
})
test('Space Race uses Courier previews in the archive and the visible Funding art in play',async()=>{
 const {chapterKeys,spaceEvents,preview,storyPlan,courierEvent}=await import('../story.js')
 assert.deepEqual(spaceEvents,Array.from({length:10},(_,i)=>'a'+(i+1)))
 for(const [i,k] of spaceEvents.entries()){
   assert.ok(chapterKeys.includes(k))
   const scene=preview(k)
   assert.equal(scene.source,'d1')
   assert.equal(scene.e,Math.floor(i/2))
   assert.equal(courierEvent(scene).k,k)
   assert.equal(storyPlan(scene).files.event,'assets/'+k+'.webp')
   // A live research prompt must never trigger the archive demonstration.
   assert.equal(storyPlan({kind:'story',mode:'a',source:k}),null)
 }
 for(const k of [...agencyDeck(0),...agencyDeck(1),'orbit']){
   assert.ok(!chapterKeys.includes(k))
   assert.equal(storyPlan({kind:'story',mode:'a',source:k}),null)
   assert.equal(storyPlan(preview('d1',k)).files.event,'assets/'+k+'.webp')
 }
 assert.equal(storyPlan({...preview('funding'),mode:'a'}),null)
 for(const mode of ['a','s']){
   const scene={...preview('d20','funding'),mode}
   const art=mode==='a'?'assets/space-funding.webp':'assets/funding.webp'
   assert.equal(storyPlan(scene).files.legacy,art)
   assert.equal(storyPlan({...scene,source:'d18',copied:{k:'d20'}}).files.legacy,art)
   assert.ok(existsSync(art))
 }
 assert.ok(existsSync('faces/space-funding.webp'))
})

test('Battle film uses the actual roster and exact attrition, cancellations, barrage and victory',async()=>{
 const {storyPlan}=await import('../story.js')
 const seen=new Set()
 for(let seed=0;seed<25;seed++){
   const g=game('w',players,seed%2,0,seed,{paced:true})
   let rng=seed
   for(let step=0;step<410&&g.prompt;step++){
     const v=g.view(0),s=v.scene
     if(s?.kind==='battle'){
       const p=storyPlan(s)
       assert.deepEqual(s,g.view(1).scene)
       const b=v.E[s.e]
       assert.equal(b.hold,p.victor)
       assert.deepEqual(p.survivors.map(x=>x.id),b.rows.filter(unit).map(x=>x.id))
       assert.deepEqual([...p.losses.keys()],s.losses.map(x=>x.id))
       assert.ok(s.losses.every(x=>x.kind==='purge'))
       if(!s.exchanges.length)seen.add('peace')
       if(v.resolution?.winner!=null)seen.add('victory')
       for(const beat of p.beats){
         assert.equal(beat.a.i,s.i)
         assert.notEqual(beat.b.i,s.i)
         assert.equal(beat.mutual,beat.a.k!=='artillery')
         assert.ok(p.losses.has(beat.b.id))
         assert.equal(p.losses.has(beat.a.id),beat.mutual)
         seen.add(beat.mutual?'attrition':'barrage')
       }
     }
     if(g.prompt.kind==='queue')g.advance(v.serial)
     else{
       rng=(Math.imul(1664525,rng)+1013904223)>>>0
       g.choose(g.prompt.i,rng%g.prompt.opts.length)
     }
   }
 }
 assert.deepEqual([...seen].sort(),['attrition','barrage','peace','victory'])
})

test('Each unit has a distinct painted reaction, and the Lance always leaves it intact',async()=>{
 const {reactionCells,actionPlan}=await import('../action.js')
 const {pool}=await import('../engine.js')
 const {escortPlan,storyPlan,preview}=await import('../story.js')
 const units=Object.keys(cards).filter(k=>unit({k}))
 assert.deepEqual(Object.keys(reactionCells).sort(),units.sort())
 assert.equal(new Set(Object.values(reactionCells).map(String)).size,units.length)
 const steps=new Set()
 for(const k of units){
   const u={k},[sheet,tile]=reactionCells[k]
   assert.deepEqual([sheet,tile],[k==='fighter'?'airborne':'glass-'+k,0])
   const lance=actionPlan('lance',[u])
   assert.equal(lance.targets[0].result,'queue')
   assert.ok(existsSync(lance.files[sheet]),k)
   const plan=escortPlan(u)
   if(!pool.includes(k)&&!['f3','f6','f9','revolutionary'].includes(k)){assert.equal(plan,null);continue}
   assert.equal(plan.key,'escort')
   steps.add(plan.files.steps+'/'+plan.tile)
 }
 assert.equal(steps.size,16)
 for(const k of ['r4','r5','r7','r9'])assert.ok(existsSync(storyPlan({...preview(k),condemned:true}).files.sentence))
})

test('Each site has its own flag for both sides and no combat plays without a choice',async()=>{
 const {battlefields,preview,storyPlan}=await import('../story.js')
 const {encounter,fieldScenes}=await import('../battle.js')
 const sheets=new Set()
 for(const site of battlefields){
   assert.equal(preview(site).exchanges.length,0)
   for(const faction of ['Axis','Allies']){
     const scene=encounter(site,faction)
     scene.i=faction==='Axis'?1:0
     const phases=fieldScenes(scene)
     assert.equal(phases.length,1)
     const p=storyPlan(phases[0])
     assert.deepEqual(Object.keys(p.files),['flag'])
     assert.equal(p.beats.length+p.cuts.length,0)
     assert.match(p.banner,faction==='Axis'?/^crimson/:/^standard/)
     assert.ok(existsSync(p.files.flag))
     sheets.add(p.files.flag)
   }
 }
 assert.equal(sheets.size,10)
})
test('Each printed match plays one exchange. Repeated copies are never collapsed',async()=>{
 const {matchups,troops,encounter,fieldScenes,battlePlan,paintBattle}=await import('../battle.js')
 assert.equal(new Set(matchups.map(x=>x.join('/'))).size,31)
 for(const a of troops)for(const b of troops){
   const args=['w4','Axis',a+'-'+b]
   if(cards[a].p<cards[b].p){assert.throws(()=>encounter(...args));continue}
   const s=encounter(...args),[beat,banner]=fieldScenes(s).map(battlePlan)
   assert.ok(!beat.files.flag)
   assert.equal(beat.beats.length,1)
   assert.equal(beat.losses.size,a==='artillery'?1:2)
   assert.equal(beat.beats[0].a.k,a)
   assert.equal(beat.beats[0].b.k,b)
   assert.deepEqual(beat.targets,[])
   assert.ok(!Object.keys(beat.files).some(k=>k.startsWith('glass-')))
   for(const [id,t] of beat.losses){
     const layer=id===s.exchanges[0].defender?'front0':'back0'
     assert.match(beat.files[layer],/^films\/story\/(?:impact|blast)\d+b?\.webp$/)
     assert.deepEqual(traceFrame(beat,paintBattle,t).map(d=>d[0]),[layer])
     assert.ok(beat.cuts.some(c=>c.at===t&&/\/(collapse|destroy|burst)\.mp3$/.test(c.sample)))
   }
   assert.equal(banner.beats.length,0)
   for(const file of [...Object.values(beat.files),...beat.cuts.map(x=>x.sample),beat.audio,banner.audio])assert.ok(existsSync(file),file)
 }
 const s=encounter('w10','Allies','infantry-infantry')
 s.cast.push({k:'infantry',id:3,i:0},{k:'infantry',id:4,i:1})
 s.exchanges.push({attacker:3,defender:4,mutual:true})
 const phases=fieldScenes(s).map(battlePlan)
 assert.deepEqual(phases.map(x=>[...x.losses.keys()]),[[2,1],[4,3],[]])
})
test('Sixteen French Revolution prisoners have costumes on both steps and scaffold. Footage goes black before the impact',async()=>{
 const {escortPlan,paintEscort}=await import('../story.js')
 const sheets=new Set()
 for(const k of Object.keys(cards).filter(k=>unit({k}))){
   const plan=escortPlan({k})
   if(plan?.key!=='escort')continue
   const {stock,steps}=plan.files
   assert.equal(stock.replace('stock','escort'),steps)
   sheets.add(stock+'#'+plan.tile)
   const frame=t=>{
     let output
     const c={canvas:{width:1280,height:720},save(){},scale(){},restore(){},clearRect(){},fillRect(){output=this.fillStyle},drawImage(img){output=img}}
     paintEscort(c,plan,plan.files,t)
     return output
   }
   assert.equal(frame(.67),steps)
   assert.equal(frame(1.3),stock)
   assert.equal(frame(1.81),plan.files.pulley)
   assert.equal(frame(2.11),plan.files.blade)
   assert.equal(frame(2.29),'#000')
 }
 assert.equal(sheets.size,16)
})

test('The review covers every printed chapter, painted role, live pairing and winning faction',async()=>{
 const {review,roster}=await import('../review.js')
 const {matchups}=await import('../battle.js')
 const {chiefs}=await import('../engine.js')
 const pages=review(),all=pages.flatMap(page=>page.items.map(it=>it.plan))
 const units=Object.keys(cards).filter(k=>unit({k})).sort()
 assert.deepEqual([...roster].sort(),units)
 const ids=pages.slice(0,40).map(p=>p.items[0].ids[0])
 for(const s of Object.keys(scenarios))for(let i=1;i<=10;i++)assert.ok(pages.some(p=>p.items.length===1&&p.items[0].ids[0]===s+i))
 assert.ok(ids.includes('f8'))
 const casts=query=>[...new Set(all.filter(query).flatMap(p=>p.targets.map(t=>t.k)))].sort()
 for(const k of chiefs){
   const targets=units.filter(t=>!['c1','c5'].includes(k)||!chiefs.includes(t)||t===k)
   assert.deepEqual(casts(p=>p.key==='command'&&p.source===k),targets,k)
 }
 for(const direction of [false,true])assert.deepEqual(casts(p=>p.key==='assassin'&&p.mirrored===direction),units)
 for(const key of ['bomb','lance','release'])assert.deepEqual(casts(p=>p.key===key),units,key)
 assert.deepEqual(casts(p=>p.key==='verdict'),units.filter(t=>!historic({k:t})||['revolutionary','f3','f6','f7','f9'].includes(t)))
 const battles=all.filter(p=>p.key==='battle')
 assert.deepEqual(new Set(battles.flatMap(p=>p.beats.map(({a,b})=>a.k+'/'+b.k))),new Set(matchups.map(pair=>pair.join('/'))))
 assert.equal(new Set(battles.filter(p=>!p.beats.length).map(p=>p.banner)).size,10)
 assert.deepEqual(new Set(all.filter(p=>p.key==='ending').map(p=>p.movie)),new Set([...chiefs,'rA','rB','wA','wB','pA','pB','sA','aA','aB']))
 assert.equal(new Set(all.filter(p=>p.key==='escort').map(p=>p.files.stock+'/'+p.tile)).size,16)
 for(const {items}of pages){
   assert.ok(items.length>=1&&items.length<=4)
   assert.equal(new Set(items.map(t=>t.plan.audio)).size,1)
   for(const {plan}of items){
     for(const file of [plan.audio,...Object.values(plan.files),...plan.cuts.map(c=>c.sample)])assert.ok(existsSync(file.split('?')[0]),file)
   }
 }
})

test('Each historical chapter uses only distinct units that exist in its game',async()=>{
 const {canTarget,preview,escortPlan}=await import('../story.js')
 const {review,roster}=await import('../review.js')
 const core=roster.filter(k=>!historic({k}))
 const french=[...core,'revolutionary','f3','f6','f7','f9']
 const italy=[...core,'r1','r4','r5','r7','r9']
 const germany=[...core,'p1','p3','p5','p9','luther','pope']
 const future=[...core,'s1','s5','s7']
 const war=['armor','artillery','engineer','fighter','infantry','paratrooper']
 const plans=review().flatMap(p=>p.items.map(t=>t.plan))
 const choices=(source,expected)=>{
   assert.deepEqual(roster.filter(k=>canTarget(source,k)).sort(),[...expected].sort(),source)
   for(const t of roster){
     if(!expected.includes(t))assert.equal(preview(source,t),null,source+' cannot target '+t)
     else assert.ok(preview(source,t),source+' should target '+t)
   }
 }
 choices('f4',french)
 choices('f5',french)
 choices('f9',french.filter(k=>k!=='f9'))
 choices('f7',french.filter(k=>k!=='f7'))
 choices('f10',['f7'])
 choices('r4',['r1','r5','r7','r9'])
 choices('r6',italy)
 for(const k of ['r7','r9'])choices(k,italy.filter(t=>t!==k))
 choices('r8',['r4','r5','r7','r9'])
 choices('p4',germany)
 choices('pope',germany.filter(t=>t!=='pope'&&t!=='p9'))
 choices('s7',future)
 for(const k of ['s3','s6'])choices(k,[])
 for(const k of ['s4','s8'])choices(k,core.filter(t=>t[0]==='d'))
 for(const k of ['w1','w3','w5','w7','w9'])choices(k,war)
 choices('d15',roster.filter(k=>historic({k})))
 choices('d11',core)
 choices('d18',['d1','d5','d6','d7','d13','d20'])
 for(const k of ['d4','d8','d13'])choices(k,roster)
 assert.equal(escortPlan({k:'armor'}),null)
 assert.equal(escortPlan({k:'luther'}),null)
 assert.equal(escortPlan({k:'r1'}),null)
 assert.deepEqual(preview('f9').moves,[{k:'f3',id:51,i:0,from:3,to:4,via:'f9'}])
 assert.equal(preview('f9','f6').moves[0].k,'f6')
 assert.equal(preview('d15').mark.k,'f3')
 assert.deepEqual(preview('f7','f3').losses.map(x=>x.k),['d9','f3'])
 assert.equal(preview('d18','d7').kind,'assassin')
 for(const p of plans){
   if(p.key!=='story')continue
   const {source,arrivals,moves,mark,protected:saved,restored,cast,losses}=p.scene
   const group=source==='luther'||source==='pope'?'p':source==='funding'?'s':source[0]
   const allowed={f:french,r:italy,p:germany,w:[...core,...war],s:future}[group]
   if(!allowed)continue
   for(const actor of [mark,saved,restored,...arrivals,...moves,...cast,...losses].filter(Boolean)){
     if(['s7','funding'].includes(source)&&actor.k===source&&moves.includes(actor))continue
     assert.ok(allowed.includes(actor.k),source+' with '+actor.k)
     assert.notEqual(actor.k,source)
   }
   if(source==='r4'&&moves.length)assert.equal(moves[0].via,arrivals[0].k)
 }
 const sceneList=k=>plans.filter(p=>p.key==='story'&&p.scene.source===k).map(p=>p.scene)
 const rallies=sceneList('f9')
 assert.deepEqual(new Set(rallies.flatMap(s=>s.moves.map(x=>x.k))),new Set(french.filter(k=>k!=='f9')))
 const pairs=new Set(sceneList('f7').filter(s=>s.losses.length===2).map(s=>s.losses.map(x=>x.k).join('/')))
 for(const a of french)for(const b of french){
   const allowed=a!=='f7'&&b!=='f7'&&(a!==b||a[0]==='d'||a==='revolutionary')
   assert.equal(pairs.has(a+'/'+b),allowed,a+' / '+b)
 }
 for(const k of ['s3','s6'])assert.deepEqual(sceneList(k),[preview(k)])
})

test('Echo records the copied card and its public targets for both seats',()=>{
 const picks=['d18','d13','d7','d1','d5','d6','d9','d4','d14','d11']
 function perform(keys){
   const g=game('f',players.map(p=>({...p,picks})),0,0,191,{paced:true})
   for(const k of keys){
     const {kind,i,opts}=g.prompt,index=opts.findIndex(o=>(kind!=='turn'||o.op==='play')&&o.k===k)
     assert.notEqual(index,-1,k)
     assert.ok(g.choose(i,index))
   }
   const scene=g.view(0).scene
   assert.deepEqual(scene,g.view(1).scene)
   assert.deepEqual(Object.keys(scene.copied).sort(),['i','id','k'])
   return scene
 }
 const shift=perform(['d9','d1','d13','d1','d9','d18','d13','d9'])
 assert.equal(shift.source,'d18')
 assert.equal(shift.copied.k,'d13')
 assert.notEqual(shift.copied.id,shift.sourceId)
 assert.equal(shift.moves[0].via,'d13')
 assert.equal(shift.moves[0].k,'d9')
 const shot=perform(['d7','d9','d18','d7','d9'])
 assert.equal(shot.kind,'assassin')
 assert.equal(shot.copied.k,'d7')
 assert.equal(shot.cast[0].k,'d9')
})

test('Five exposures per second, one fixed frame at a time and no bleed between poses',async()=>{
 const {fps,exposureAt,rollAt}=await import('../cels.js')
 assert.equal(fps,5)
 const image={width:1672,height:941}
 for(const key of ['d1','d13','p2','sandglass']){
   const points=new Set()
   for(let index=0;index<16;index++){
     const t=index/5
     assert.equal(exposureAt(t),index)
     assert.equal(exposureAt(t+.199),index)
     const c={drawImage(img,x,y,w,h){
       assert.equal(img,image)
       assert.ok(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height)
       points.add(x+','+y)
     }}
     rollAt(c,image,t,3.2,key)
     rollAt(c,image,t+.199,3.2,key)
   }
   assert.equal(points.size,16)
 }
})
test('All public role films ship with their animation sheets and impact recordings',async()=>{
 const {review}=await import('../review.js')
 const {syncCast}=await import('../action.js')
 const sheets=new Set()
 for(const p of review().flatMap(row=>row.items.map(x=>x.plan))){
   const files=[...Object.values(p.files||{}),p.audio,...(p.cuts||[]).map(x=>x.sample)].filter(Boolean)
   for(const path of files){
     assert.ok(existsSync(path.split('?')[0]),path)
     if(path.includes('/run-')||path.includes('/lead-'))sheets.add(path)
     assert.doesNotMatch(path,/hush\.webp|footsteps/i)
   }
   if(p.cuts?.length){
     const synchronized=syncCast(p.cuts)
     assert.equal(synchronized.length,p.cuts.length)
     assert.deepEqual(synchronized.map(x=>x.target?.id),p.cuts.map(x=>x.target?.id))
     for(const x of synchronized)assert.ok(Number.isFinite(x.at)&&x.at>=0&&x.at<4)
   }
 }
 for(const k of ['f9','d7','d11','d13','d15','r10','r8','r6',...Array.from({length:6},(_,j)=>'order-c'+(j+1))])assert.ok(sheets.has('films/cast/lead-'+k+'.webp'),k)
 assert.ok(sheets.size>=60,'Missing a chapter or command sheet')
 for(const name of ['d1','d2','p2','d14','sandglass','safe'])assert.ok(sheets.has('films/story/run-'+name+'.webp'))
})

test('Erasure progresses to a clear hold',async()=>{
 const {phaseTime}=await import('../rupture.js')
 const samples=Array.from({length:101},(_,i)=>phaseTime(i/100))
 assert.equal(phaseTime(-.01),0)
 assert.ok(samples.every(v=>v>=0&&v<=1))
 const first=samples.indexOf(1)
 assert.ok(first>0&&first<samples.length-1)
 for(let i=1;i<samples.length;i++){
   const change=samples[i]-samples[i-1]
   assert.ok(i<=first?change>0&&change<.03:change===0)
 }
})

test('Time Lance carries each intact target away and holds the empty scene',async()=>{
 const {actionPlan,contact,paintAction,reactionCells}=await import('../action.js')
 const {preview,storyPlan}=await import('../story.js')
 const sheet=storyPlan(preview('d14')).files.main
 for(const k of Object.keys(reactionCells)){
   const plan=actionPlan('lance',[{k}])
   assert.equal(plan.files.shaft,sheet)
   const intact=traceFrame(plan,paintAction,1.6)
   assert.deepEqual(intact.map(d=>d[0]),[k==='fighter'?'sky':'stage',reactionCells[k][0]])
   let x=intact[1].at(-4)
   for(const t of [2.2,2.4,2.6,2.8]){
     const [set,trail,unit]=traceFrame(plan,paintAction,t)
     assert.deepEqual(set,intact[0])
     assert.equal(trail[0],'shaft')
     assert.deepEqual(unit.slice(0,-4),intact[1].slice(0,-4))
     assert.ok(unit.at(-4)>x,k)
     x=unit.at(-4)
   }
   for(const t of [3,3.2,3.4,3.55])assert.deepEqual(traceFrame(plan,paintAction,t),[intact[0]],k)
   const shaft={width:1672,height:941},images={shaft}
   for(const name in plan.files)images[name]??={width:1024,height:576}
   const layers=[],origins=[]
   const noop=()=>{}
   const ctx={canvas:{width:1280,height:720},save:noop,restore:noop,scale:noop,
     beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,fill:noop,clip:noop,
     drawImage(img){layers.push(img)},translate(x,y){origins.push({x,y})}}
   for(let i=0;i<8;i++)paintAction(ctx,plan,images,i/5)
   assert.deepEqual(layers,Array(8).fill(shaft))
   paintAction(ctx,plan,images,1.6)
   assert.notEqual(layers.at(-1),shaft)
   paintAction(ctx,plan,images,1.8)
   assert.equal(layers.at(-1),shaft)
   assert.ok(origins[0].x<contact(k).x)
   origins.length=0
   paintAction(ctx,plan,images,2)
   assert.deepEqual(origins[0],contact(k),k)
   assert.equal(layers.at(-1),shaft)
 }
})

function traceFrame(plan,paint,t){
 const draws=[]
 const images=Object.fromEntries(Object.keys(plan.files).map(name=>[name,{name,width:1664,height:936}]))
 const noop=()=>{},gradient=()=>({addColorStop:noop})
 const context=new Proxy({
   canvas:{width:1280,height:720},createLinearGradient:gradient,createRadialGradient:gradient,
   drawImage(image,...box){
     if(!image||!box.every(Number.isFinite))assert.fail('Unbound layer at '+t+'s in '+JSON.stringify(plan.scene||plan.key))
     draws.push([image.name,...box])
   }
 },{get:(obj,k)=>obj[k]??noop})
 paint(context,plan,images,t)
 return draws
}

test('Funding carries up to 15 public tokens in one film and payments retain both signs',async()=>{
 const {storyPlan,preview,paintStory}=await import('../story.js')
 const {queueCaption}=await import('../cinema.js')
 const transfer=preview('funding')
 transfer.moves=Array.from({length:15},(_,j)=>({...transfer.moves[0],id:j+1}))
 const film=storyPlan(transfer)
 assert.equal(queueCaption('Funding',transfer),'Funding ×15 · III → IV')
 assert.deepEqual(Object.keys(film.files),['main'])
 assert.equal(film.audio,'films/story/funding.mp3')
 assert.equal(film.files.main,'films/story/run-funding.webp')
 assert.equal(film.people.length,0)
 const charge={...transfer,moves:[],changes:[{k:'funding',amount:-3,e:2,i:1}]}
 assert.equal(queueCaption('Funding',charge),'Funding · −3')
 const out=storyPlan(charge)
 for(let f=0;f<16;f++)assert.deepEqual(traceFrame(film,paintStory,f/5),traceFrame(out,paintStory,(15-f)/5))
 const eames={...preview('s7'),moves:[],changes:[1,-1,-2].map((amount,e)=>({k:'funding',amount,e,i:0}))}
 assert.equal(queueCaption('Dr. Eames',eames),'Dr. Eames · +1 / −3 Funding')
 assert.equal(queueCaption('Kairos 3.0',preview('s9')),'Kairos 3.0 → III')
 assert.equal(queueCaption('Project Rewind',{...preview('s2'),changes:[]}), 'Project Rewind')
})

test('Kairos 1.0 and 2.0 stay on the capsule for all 16 paintings and hold its final glow',async()=>{
 const {storyPlan,preview,paintStory}=await import('../story.js')
 const {queueCaption}=await import('../cinema.js')
 const losses=[0,1].map(i=>({k:'d2',id:51+i,i,kind:'purge'}))
 const trip=k=>({...preview('s6'),moves:[{k,id:50,i:1,from:2,to:0,via:'s6'}]})
 assert.equal(queueCaption('Kairos 2.0',trip('s6')),'Kairos 2.0 · III → I')
 for(const scene of [preview('s3'),preview('s6'),{...preview('s3'),losses},trip('s6'),trip('d2')]){
   const p=storyPlan(scene)
   assert.deepEqual(p.files,{main:'films/story/run-'+scene.source+'.webp'})
   assert.equal(p.audio,'films/story/'+scene.source+'.mp3')
   assert.deepEqual([p.cuts,p.people,p.targets],[[],[],[]])
   for(let f=0;f<16;f++){
     const layers=traceFrame(p,paintStory,f/5)
     assert.equal(layers.length,1)
     const [name,x,y,w,h]=layers[0]
     assert.equal(name,'main')
     assert.equal(Math.floor((x+w/2)/416),f%4)
     assert.equal(Math.floor((y+h/2)/234),Math.floor(f/4))
   }
   assert.deepEqual(traceFrame(p,paintStory,3.26),traceFrame(p,paintStory,3))
 }
})

test('Unscheduled Combustion still cuts away to the chosen sacrifice when a unit pays',async()=>{
 const {storyPlan,preview,paintStory}=await import('../story.js')
 const p=storyPlan(preview('s4','d2'))
 assert.deepEqual(p.targets.map(x=>[x.i,x.id,x.result]),[[0,51,'purge']])
 assert.equal(p.files.stage,'films/cast/shard.webp')
 assert.equal(p.cuts.length,1)
 const layers=f=>traceFrame(p,paintStory,f/5).map(x=>x[0])
 assert.deepEqual(layers(6),['main'])
 assert.deepEqual(layers(7),['stage','glass-d2'])
 assert.deepEqual(layers(15),['stage'])
 const paid=storyPlan({...preview('s4'),losses:[],changes:[{k:'funding',amount:-2,e:1,i:0}]})
 assert.deepEqual(Object.keys(paid.files),['main'])
 assert.equal(paid.targets.length,0)
})

test('Eames still carries only the selected actor',async()=>{
 const {storyPlan,preview,paintStory}=await import('../story.js')
 const {roster}=await import('../review.js')
 for(const k of roster.filter(t=>!historic({k:t})||['s1','s5','s7'].includes(t))){
   const scene=preview('s7',k)
   const p=storyPlan(scene)
   assert.deepEqual(p.people,scene.moves)
   assert.equal(p.targets.length,0)
   assert.equal(p.files.stage,'films/cast/shard.webp')
   assert.equal(p.files['act-'+k],'films/cast/act-'+k+'.webp')
   assert.equal(traceFrame(p,paintStory,2.8).at(-1)[0],'act-'+k)
 }
})

test('Breakthrough opens empty and shows only the actual recovered Revisionist',async()=>{
 const {storyPlan,preview,paintStory}=await import('../story.js')
 const {pool}=await import('../engine.js')
 const empty=storyPlan({...preview('s8'),restored:null})
 assert.deepEqual(Object.keys(empty.files),['main'])
 for(const k of pool.filter(k=>unit({k})))for(const i of [0,1]){
   const restored={k,i,id:230}
   const recovered=storyPlan({...preview('s8'),restored})
   assert.deepEqual(recovered.people,[restored])
   assert.deepEqual(Object.keys(recovered.files),['main','act-'+k])
   for(let f=0;f<16;f++){
     const layers=traceFrame(recovered,paintStory,f/5)
     assert.deepEqual(layers[0],traceFrame(empty,paintStory,f/5)[0])
     assert.deepEqual(layers.slice(1).map(x=>x[0]),f<8?[]:['act-'+k])
   }
 }
})

test('Every Commander phases away alone on voluntary erasure and at cleanup',async()=>{
 const {actionPlan,paintAction}=await import('../action.js')
 for(const chief of ['c1','c2','c3','c4','c5','c6'])for(const kind of ['release','command']){
   const rival=chief==='c1'?'c2':'c1'
   const g=game('r',[{...players[0],chief},{...players[1],chief:rival}],0,0,77,{paced:true})
   function pick(match){
     const {i,opts,title}=g.prompt,index=opts.findIndex(match)
     assert.ok(index>=0,title)
     assert.ok(g.choose(i,index))
   }
   pick(o=>o.op==='deploy')
   if(kind==='release'){
     pick(o=>o.op==='discard')
     pick(o=>o.op==='erase')
     pick(o=>o.k===chief)
   }else{
     // Hold Era I to secure Mark Antony and decline his protection.
     for(let n=0;n<30&&!g.prompt.title?.startsWith('Cleanup');n++){
       if(g.prompt.kind==='queue')assert.ok(g.advance(g.view(0).serial))
       else pick(o=>o.op==='discard'||o.op==='end'||o.label==='Skip')
     }
     assert.match(g.prompt.title,/^Cleanup/)
     pick(o=>o.k===chief)
     pick(o=>o.label==='Decline')
   }
   const {scene,P}=g.view(0)
   assert.deepEqual(scene,g.view(1).scene)
   assert.equal(scene.kind,kind)
   assert.deepEqual(scene.cast,[{id:P[0].chief.id,k:chief,i:0}])
   const plan=actionPlan(kind,scene.cast,false,scene.source,{...scene,mode:'r'})
   const layer='glass-'+chief
   assert.equal(plan.selfErase,true,kind+' '+chief)
   assert.equal(plan.key,kind)
   assert.equal(plan.files.lead,undefined)
   assert.equal(plan.files.clock,undefined)
   assert.equal(plan.files[layer],'films/cast/'+layer+'.webp')
   assert.equal(plan.cuts.length,1)
   const {end}=plan.cuts[0]
   const opening=traceFrame(plan,paintAction,0)
   assert.deepEqual(opening.map(d=>d[0]),['stage',layer])
   assert.deepEqual(opening[1].slice(1,3),[1,1])
   for(let i=0;i/5<end;i++){
     const layers=traceFrame(plan,paintAction,i/5)
     assert.deepEqual(layers,i<16?opening:[opening[0]],chief+' frame '+i)
   }
   assert.deepEqual(traceFrame(plan,paintAction,end),[opening[0]])
 }
})

test('Only the lone, releasing Commander gets the self-erasure film',async()=>{
 const {actionPlan}=await import('../action.js')
 const chief={k:'c3',id:2,i:1},unit={k:'d2',id:3,i:1}
 assert.ok(!actionPlan('release',[chief],false,'c2').selfErase)
 assert.ok(!actionPlan('release',[chief,unit]).selfErase)
 assert.ok(!actionPlan('release',[unit]).selfErase)
})

test('The Assassin and ordering Commanders keep complete silhouettes through their shots',async()=>{
 const {actionPlan,paintAction}=await import('../action.js')
 // Both lead sheets and the original gesture painting are 4×4. Read
 // their cell centres so the crop inset does not affect the test.
 const pose=([,x,y,w,h])=>Math.floor((x+w/2)/416)+4*Math.floor((y+h/2)/234)
 function check(plan,n,allowed){
   const sequence=[]
   for(let frame=0;frame<n;frame++){
     const leads=traceFrame(plan,paintAction,frame/5).filter(d=>d[0]==='lead'||d[0]==='gesture')
     assert.ok(leads.length,plan.source+' frame '+frame)
     const cell=pose(leads[0])
     assert.ok(allowed.includes(cell),plan.source+' pose '+cell)
     const restored=plan.source==='c4'&&cell>=9
     // During Soren’s reach a clipped glove from cel 4 follows the cuff.
     assert.deepEqual(leads.map(d=>d[0]),restored?['gesture','gesture']:['lead'])
     if(restored)assert.equal(pose(leads[1]),4)
     sequence.push(cell)
   }
   assert.ok(new Set(sequence).size>=5)
 }
 for(const right of [false,true])for(const k of ['d11','infantry','armor']){
   check(actionPlan('assassin',[{k}],right,'d7'),6,[0,3,6,8,13,14])
 }
 // Keep the folded fan, curled wrist and torn sleeves off screen.
 const safe={
   c1:[0,1,2,3,5,6,7,8,9,10,11],c2:[0,1,2,3,5,6,7],
   c3:[6,8,9,10,11,13,14,15],c4:[0,1,3,9,10,11,12,14],
   c5:[0,1,2,3,5,6,7,8,9,11,15],c6:[0,1,2,4,5,7,8,9]
 }
 for(const [chief,poses] of Object.entries(safe)){
   for(const k of ['d6','revolutionary','infantry','armor','artillery','engineer','paratrooper']){
     const plan=actionPlan('command',[{k}],false,chief)
     if(chief==='c4')assert.equal(plan.files.gesture,'films/story/run-order-c4.webp')
     check(plan,18,poses)
   }
 }
})

test('The Commander and ground vehicles share a road, with no miniature vehicles',async()=>{
 const {actionPlan,paintAction}=await import('../action.js')
 for(const chief of ['c1','c2','c3','c4','c5','c6'])for(const k of ['armor','artillery']){
   const plan=actionPlan('command',[{k}],false,chief)
   const start=traceFrame(plan,paintAction,0)
   const [x,y,w,h]=start[1].slice(-4)
   assert.equal(start[1][0],'glass-'+k)
   assert.equal(start[2][0],'lead')
   const casterHeight=start[2].at(-1)
   const height=h*(k==='armor'?629:692)/720
   const road=y+h*(k==='armor'?697:710)/720
   assert.ok(road>630&&road<680,k+' must rest on the road')
   assert.ok(x+w*(k==='armor'?1160:1265)/1280<1280,k+' should fit')
   assert.ok(height>casterHeight*(k==='armor'?1.35:1.02),k+' too small')
   const final=traceFrame(plan,paintAction,3.4)
   assert.deepEqual(final.map(d=>d[0]),chief==='c4'?['stage','gesture','gesture']:['stage','lead'])
 }
})

test('The Fighter climbs and disappears over open sky, keeping every ordering Commander out of the air',async()=>{
 const {actionPlan,paintAction}=await import('../action.js')
 const {preview,storyPlan,paintStory}=await import('../story.js')
 const target={k:'fighter'}
 for(const source of ['c1','c2','c3','c4','c5','c6']){
   const plan=actionPlan('command',[target],false,source)
   assert.equal(plan.files.lead,undefined)
   assert.equal(plan.files.airborne,'films/cast/airborne.webp')
   assert.equal(plan.files.sky,'films/cast/sky.webp')
   const frames=Array.from({length:18},(_,i)=>traceFrame(plan,paintAction,i/5))
   let prev
   for(const layers of frames){
     assert.deepEqual(layers[0],frames[0][0])
     assert.equal(layers[0][0],'sky')
     if(layers.length===1)continue
     assert.deepEqual(layers.map(l=>l[0]),['sky','airborne'])
     const [,x,y,w,h]=layers[1],u=x+w/2,v=y+h/2
     if(prev)assert.ok(u>prev.u&&v<prev.v,'Aircraft must advance and climb')
     prev={u,v}
   }
   assert.equal(frames[0].length,2)
   assert.equal(frames[9].length,2)
   assert.equal(frames.at(-1).length,1)
 }
 for(const key of ['bomb','release','aftermath']){
   const plan=actionPlan(key,[target])
   assert.deepEqual(traceFrame(plan,paintAction,1.6).map(x=>x[0]),['sky','airborne'])
   assert.deepEqual(traceFrame(plan,paintAction,3.4).map(x=>x[0]),['sky'])
 }
 const grouped=actionPlan('bomb',[{k:'infantry'},target,{k:'armor'}])
 assert.deepEqual(traceFrame(grouped,paintAction,1.6).map(x=>x[0]),
   ['stage','glass-infantry','sky','airborne','glass-armor'])
 const w=preview('w1','fighter')
 const loss=storyPlan({...w,losses:[{...w.mark,kind:'purge'}]})
 for(let i=5;i<16;i++){
   const layers=traceFrame(loss,paintStory,i/5)
   assert.equal(layers[0][0],'sky')
   assert.ok(layers.every(([name])=>name==='sky'||name==='airborne'))
 }
 const echo={...preview('d18','d13'),moves:preview('d13','fighter').moves.map(t=>({...t,id:52}))}
 for(const scene of [echo,...['d8','d13','d15','w1','w3','w5','w7','w9'].map(k=>preview(k,'fighter'))]){
   const plan=storyPlan(scene)
   assert.equal(plan.files['act-fighter'],undefined)
   const active=traceFrame(plan,paintStory,1.8)
   const planes=active.filter(([name])=>name==='airborne')
   assert.equal(planes.length,scene.source==='w5'?2:1,scene.source)
   if(scene.source.startsWith('w'))assert.ok(planes.every(([,x,y,w,h])=>y+h<330))
   else assert.equal(active[0][0],'sky')
 }
})

test('Every archive frame has a real source layer and finite coordinates',async()=>{
 const {review}=await import('../review.js')
 const {paintStory,paintEscort}=await import('../story.js')
 const {paintAction}=await import('../action.js')
 for(const {items,frames} of review())for(const {plan} of items){
   if(plan.key==='ending')continue
   const paint=plan.key==='escort'?paintEscort:['story','battle'].includes(plan.key)?paintStory:paintAction
   for(let frame=0;frame<frames;frame+=5){
     const layers=traceFrame(plan,paint,frame/25)
     // No prepared pixel buffers in this harness. The fallback must sample
     // only the intact top-left cell of each legacy 3×3 actor sheet.
     for(const [name,...box] of layers)if(name.startsWith('glass-')){
       if(['glass-d2','glass-s1','glass-s5','glass-s7'].includes(name))assert.equal(box.length,4,name+' uses a full portrait')
       else assert.deepEqual(box.slice(0,4),[1,1,1664/3-2,936/3-2],name)
     }
     if(frame<55)assert.ok(layers.length,plan.scene?.source||plan.key)
   }
 }
})

test('Stasis holds the selected actor on the same set and erasure leaves it empty',async()=>{
 const {roster}=await import('../review.js')
 const {storyPlan,preview,paintStory,inScenario}=await import('../story.js')
 const {actionPlan,paintAction}=await import('../action.js')
 for(const k of roster)for(const [set,mode] of [...[...'frpw'].entries(),[-1,'s'],[-1,'a']]){
   if(!inScenario(mode,k))continue
   const p=storyPlan({...preview('d4',k),mode})
   assert.equal(p.set,set)
   if(mode==='a')assert.equal(p.files.stage,'films/cast/space.webp')
   assert.ok(!p.files.main)
   let stage,pose
   for(let i=0;i<17;i++){
     const layers=traceFrame(p,paintStory,i/5)
     stage??=layers[0]
     assert.deepEqual(layers[0],stage)
     assert.equal(layers[1][0],k==='fighter'?'airborne':'act-'+k)
     if(i>=7){pose??=layers[1];assert.deepEqual(layers[1],pose)}
   }
   const erase=actionPlan('release',[{k}],false,undefined,{mode})
   assert.equal(erase.targets[0].result,'phase')
   assert.equal(erase.set,set)
   assert.equal(erase.files.stage,p.files.stage)
   const frames=[1.8,2.2,2.4,2.6,2.8,3,3.2,3.4].map(t=>traceFrame(erase,paintAction,t))
   for(const frame of frames)assert.deepEqual(frame[0],stage)
   if(k==='fighter'){
     assert.equal(stage[0],'sky')
     assert.equal(frames[0][1][0],'airborne')
     assert.ok(frames[1][1][1]>frames[0][1][1])
   }else{
     assert.equal(frames[0][1][0],'glass-'+k)
     for(const frame of frames.slice(0,6))assert.deepEqual(frame,frames[0],k)
   }
   assert.deepEqual(frames.at(-1),[stage])
 }
})

test('Hired Muscle plays separately even when the original event had no target',async()=>{
 const {storyPlan,paintStory}=await import('../story.js')
 const {actionPlan,paintAction}=await import('../action.js')
 let checked=0,standalone=0
 for(const seed of [1,2,3,4,5,6,7,10]){
   const g=game('r',players,seed%2,0,seed,{paced:true})
   let rng=seed
   for(let tick=0;g.prompt&&tick<210;tick++){
     const {scene,serial}=g.view(0)
     if(scene?.kind==='aftermath'||scene?.after?.source==='d9'){
       const a=scene.kind==='aftermath'?scene:scene.after
       assert.deepEqual(scene,g.view(1).scene)
       assert.equal(a.source,'d9')
       if(a===scene)standalone++
       assert.equal(a.kind,'aftermath')
       assert.ok(a.cast.length)
       if(scene.kind==='story'){
         assert.ok(a.cast.every(x=>!scene.losses.some(y=>y.id===x.id)))
         const initial=storyPlan({...scene,mode:'r'})
         for(const t of [0,1.6,2.8])traceFrame(initial,paintStory,t)
       }
       const after=actionPlan(a.kind,a.cast,false,a.source,{...a,mode:'r'})
       assert.deepEqual(after.targets.map(x=>x.id),a.cast.map(x=>x.id))
       traceFrame(after,paintAction,1)
       checked++
     }
     if(g.prompt.kind==='queue')g.advance(serial)
     else {rng=(Math.imul(1664525,rng)+1013904223)>>>0;g.choose(g.prompt.i,rng%g.prompt.opts.length)}
   }
 }
 assert.ok(standalone>0&&checked>standalone)
})
