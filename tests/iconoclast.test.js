import test from 'node:test'
import assert from 'node:assert/strict'
import {game,pool,unit} from '../engine.js'

function setup(mode,side,seed){
  const picks=mode==='s'?[...pool.filter(k=>!unit({k})),'d18','d20']:
    ['d11','d14','d9','d2','d15','d1','d17','d20','d4','d18']
  const players=[0,1].map(i=>({name:i?'Red':'Blue',chief:'c'+(i+1),picks,rewind:1}))
  return game(mode,players,side,0,seed,{paced:true})
}

test('Iconoclast has no mark when the Era contains no Legacy',()=>{
  const g=setup('p',0,1)
  assert.ok(g.choose(0,g.prompt.opts.findIndex(o=>o.op==='play'&&o.k==='d20')))
  const {scene}=g.view(0)
  assert.equal(scene.source,'d20')
  assert.equal(scene.mark,undefined)
})

// Play the opening Queue normally. In round two, Iconoclast and Echo
// can both reach the same Era and erase two different Legacies.
function match(mode,side=0){
  const g=setup(mode,side,0)
  const choose=filter=>{
    const {opts,i,title}=g.prompt
    const j=opts.findIndex(filter)
    assert.notEqual(j,-1,title)
    assert.ok(g.choose(i,j))
  }
  if(mode==='p')choose(o=>o.op==='deploy')
  for(let n=0;g.view(0).round===1;n++){
    assert.ok(n<40)
    if(g.prompt.kind==='queue')assert.ok(g.advance(g.view(0).serial))
    else choose(o=>o.op==='discard'||['Finish cleanup','Move 3 Funding'].includes(o.label))
  }
  function erase(source,target){
    choose(o=>o.op==='discard')
    choose(o=>o.op==='play'&&o.k===source&&o.e===(mode==='p'?0:1))
    if(source==='d18')choose(o=>o.k==='d20')
    for(const i of [0,1])assert.equal(g.view(i).scene,undefined)
    choose(o=>o.k===target.k&&o.cardId===target.id)
    const v=g.view(0)
    assert.deepEqual(v.scene,g.view(1).scene)
    assert.equal(v.scene.source,source)
    assert.equal(v.scene.copied?.k,source==='d18'?'d20':undefined)
    assert.deepEqual(v.scene.mark,target)
    return v
  }
  return {g,erase}
}

for(const first of ['p2','pam','bull'])test('Iconoclast marks '+first+' and Echo marks only the remaining Legacy',()=>{
  const {g,erase}=match('p',Number(first==='bull'))
  const paper={k:'p2',i:0,id:g.view(0).E[0].rows.find(x=>x.k==='p2').id}
  const flag={k:first==='bull'?'bull':'pam',i:0}
  const second=first==='p2'?flag:paper
  const initial=erase('d20',first==='p2'?paper:flag)
  assert.equal(initial.E[0].flags[0],Number(second===flag))
  assert.equal(initial.E[0].rows.some(x=>x.id===paper.id),second===paper)
  const copy=erase('d18',second)
  assert.equal(copy.scene.copied.id,initial.scene.sourceId)
  assert.equal(copy.E[0].flags[0],0)
  assert.ok(copy.P[0].discard.some(x=>x.id===paper.id))
})

test('Iconoclast and Echo each mark the selected Funding once, even among identical coins',()=>{
  const {g,erase}=match('s')
  for(const source of ['d20','d18']){
    const before=g.view(0)
    const {k,i,id}=before.E[1].rows.filter(x=>x.k==='funding').at(-1)
    const v=erase(source,{k,i,id})
    assert.equal(v.scene.after,undefined)
    assert.deepEqual(v.scene.changes,[{k,i,e:1,amount:-1}])
    assert.ok(!v.E[1].rows.some(x=>x.id===id))
    assert.equal(v.reserve.funding,before.reserve.funding+1)
  }
})

test('Iconoclast shows only the Legacy actually erased and never fabricates a missing target',async()=>{
  const {cards}=await import('../cards.js')
  const {paintStory,storyPlan,preview,canTarget}=await import('../story.js')
  const {queueCaption}=await import('../cinema.js')
  function layers(plan,t){
    const draws=[]
    const ctx=new Proxy({canvas:{width:1280,height:720},drawImage(image){draws.push(image.name)}},{get:(obj,k)=>obj[k]??(()=>{})})
    const images=Object.fromEntries(Object.keys(plan.files).map(name=>[name,{name,width:1024,height:576}]))
    paintStory(ctx,plan,images,t)
    return draws
  }
  for(const [k,card] of Object.entries(cards)){
    assert.equal(canTarget('d20',k),card.t==='Legacy')
    if(card.t!=='Legacy')continue
    const story=preview('d20',k)
    for(const scene of [story,{...preview('d18','d20'),mark:story.mark}]){
      const plan=storyPlan(scene)
      assert.equal(plan.files.legacy,'assets/'+k+'.webp')
      assert.ok(queueCaption('Erasure',scene).includes(card.n))
      assert.deepEqual(layers(plan,1.4),['main','legacy'])
      for(const t of [3,3.2])assert.deepEqual(layers(plan,t),['main'])
    }
  }
  const empty=storyPlan({...preview('d20'),mark:undefined})
  assert.deepEqual(Object.keys(empty.files),['main'])
  for(let j=0;j<=16;j++)assert.deepEqual(layers(empty,j/5),['main'])
})
