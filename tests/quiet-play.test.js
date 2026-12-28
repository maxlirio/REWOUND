import test from 'node:test'
import assert from 'node:assert/strict'
import {game} from '../engine.js'
import {cards} from '../cards.js'

function setup(mode='f',first='d7'){
  // Seed zero puts the first pick in Blue's opening hand.
  const picks=[first,...['d7','d9','d1','d11','d6','d12','d13','d15','d14','d3'].filter(k=>k!==first)].slice(0,10)
  const players=[0,1].map(i=>({name:i?'Red':'Blue',chief:'c'+(i+1),picks,rewind:1}))
  return game(mode,players,0,0,0,{paced:true})
}

function choose(g,match){
  const {i,opts,title}=g.prompt
  const index=opts.findIndex(match)
  assert.notEqual(index,-1,title)
  assert.ok(g.choose(i,index))
  return opts[index]
}

function discardOpeningHands(g){
  for(let n=0;n<10;n++)choose(g,o=>o.op==='discard')
  assert.equal(g.prompt.kind,'queue')
}

for(const k of ['d9','d11','d12','d15','d7','d1','d6']){
  const reason=cards[k].r[0].startsWith('ON PLAY')?' without a target':''
  test(cards[k].n+reason+' enters play without an entrance film',()=>{
    const g=setup('f',k)
    const {hand}=choose(g,o=>o.op==='play'&&o.k===k)
    assert.equal(g.prompt.i,1)
    for(const i of [0,1]){
      const v=g.view(i)
      assert.ok(v.E[0].rows.some(x=>x.id===hand&&x.k===k))
      assert.ok(v.effects.some(x=>x.kind==='play'&&x.id===hand))
      assert.equal(v.scene,undefined)
    }
  })
}

for(const k of ['d14','d4'])test(cards[k].n+' resolves without a film when no opposing unit is present',()=>{
  const g=setup('f',k)
  const before=g.view(0).E[0].q
  const {hand}=choose(g,o=>o.op==='play'&&o.k===k)
  assert.equal(g.prompt.i,1)
  assert.ok(!g.view(0).P[0].hand.some(x=>x.id===hand))
  for(const i of [0,1]){
    assert.deepEqual(g.view(i).E[0].q,before)
    assert.equal(g.view(i).scene,undefined)
  }
})

test('Concealer shows a Queue swap even when the same cards remain in the same Era',()=>{
  const g=setup('f','d5')
  const [first,second]=g.view(0).E[0].q
  choose(g,o=>o.op==='play'&&o.k==='d5')
  assert.equal(g.view(0).scene,undefined)
  choose(g,o=>o.cardId===second.id)
  const {E,scene}=g.view(0)
  assert.deepEqual(E[0].q,[second,first])
  assert.equal(scene.source,'d5')
  assert.deepEqual(scene,g.view(1).scene)
})

for(const move of [false,true])test('Informant '+(move?'shows a real Queue transfer':'stays quiet when the player declines the transfer'),()=>{
  const g=setup()
  discardOpeningHands(g)
  while(g.prompt.kind==='queue')assert.ok(g.advance(g.view(0).serial))
  const [first,second]=g.view(0).E[1].q
  const {hand}=choose(g,o=>o.op==='play'&&o.k==='d6'&&o.e===1)
  for(const i of [0,1])assert.equal(g.view(i).scene,undefined)
  choose(g,o=>o.label===(move?'Move card':'Keep here'))
  const {E,scene}=g.view(0)
  assert.deepEqual(E[0].q,move?[first]:[])
  assert.deepEqual(E[1].q,move?[second]:[first,second])
  assert.deepEqual(scene,g.view(1).scene)
  if(move){
    assert.equal(scene.source,'d6')
    assert.equal(scene.sourceId,hand)
  }else assert.equal(scene,undefined)
})

test('Whisperer still shows the completed move from its ON PLAY ability',()=>{
  const g=setup('f','d13')
  const {hand}=choose(g,o=>o.op==='play'&&o.k==='d13')
  assert.equal(g.view(0).scene,undefined)
  choose(g,o=>o.cardId===hand)
  const {scene,E}=g.view(0)
  assert.ok(E[1].rows.some(x=>x.id===hand))
  assert.equal(scene.source,'d13')
  assert.deepEqual(scene.moves,[{id:hand,k:'d13',i:0,from:0,to:1,via:'d13'}])
  assert.deepEqual(scene,g.view(1).scene)
})

test('An Assassin with a target still plays the hit once the victim is chosen',()=>{
  const g=setup()
  const {hand}=choose(g,o=>o.op==='play'&&o.k==='d9')
  choose(g,o=>o.op==='play'&&o.k==='d7')
  for(const i of [0,1])assert.equal(g.view(i).scene,undefined)
  choose(g,o=>o.cardId===hand)
  const {scene,P}=g.view(0)
  assert.equal(scene.kind,'assassin')
  assert.deepEqual(scene.cast,[{id:hand,k:'d9',i:0}])
  assert.deepEqual(scene,g.view(1).scene)
  assert.ok(P[0].discard.some(x=>x.id===hand))
})

test('Securing Mark Antony preserves the public reveal and result without an entrance film',()=>{
  const g=setup('r')
  discardOpeningHands(g)
  const reveal=g.view(0)
  assert.equal(reveal.resolution.k,'r1')
  assert.equal(reveal.resolution.stage,'reveal')
  assert.deepEqual(reveal.resolution,g.view(1).resolution)
  assert.ok(g.advance(reveal.serial))
  const {id}=reveal.resolution
  for(const i of [0,1]){
    const v=g.view(i)
    assert.equal(v.resolution.id,id)
    assert.equal(v.resolution.stage,'result')
    assert.ok(v.resolution.outcome)
    assert.ok(v.E[0].rows.some(x=>x.id===id&&x.secured===v.round))
    assert.equal(v.scene,undefined)
  }
})
