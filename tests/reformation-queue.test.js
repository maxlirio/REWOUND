import test from 'node:test'
import assert from 'node:assert/strict'
import {game,starter,era} from '../engine.js'

function reformation(seed){
 const picks=['d5',...starter.slice(1)]
 const players=[0,1].map(i=>({name:'Seat '+i,chief:'c'+(i+1),picks,rewind:4}))
 const g=game('p',players,0,0,seed,{paced:true})
 function choose(match){
   const {i,opts,title}=g.prompt
   const j=opts.findIndex(match)
   assert.notEqual(j,-1,title)
   assert.ok(g.choose(i,j))
   return opts[j]
 }
 const discard=()=>choose(o=>o.op==='discard')
 function advance(e,save){
   const hand=g.view(0).P[0].hand
   choose(o=>o.op===(e?'move':'deploy')&&o.e===e&&hand.find(x=>x.id===o.hand).k!==save)
   discard()
 }
 function resolve(){
   while(g.prompt.kind==='queue')assert.ok(g.advance(g.view(0).serial))
 }
 const play=(k,e)=>choose(o=>o.op==='play'&&o.k===k&&o.e===e)
 return {g,choose,advance,discard,play,resolve}
}

function queues(g,seat=0){
 return g.view(seat).E.map(b=>b.q.map(x=>x.id))
}
function checkBoth(g,expected,sourceId){
 for(const seat of [0,1]){
   assert.deepEqual(queues(g,seat),expected)
   assert.equal(g.view(seat).scene?.sourceId,sourceId)
 }
}
function checkTransfer(g,e,targetId){
 assert.equal(g.prompt.source,'d6')
 assert.equal(g.prompt.queueEra,e)
 assert.equal(g.prompt.opts.find(o=>o.label==='Move card')?.cardId,targetId)
}

test('Era I explains why Informant cannot move the Queue and still enables Keeping Watch',()=>{
 const {g,advance,play,choose}=reformation(3)
 advance(0,'d6')
 advance(1,'d6')
 const before=queues(g)
 const {sub,hand}=play('d6',0)
 assert.match(sub,/no previous Era/)
 assert.match(g.view(0).effects.find(f=>f.id===hand).notice,/no previous Era/)
 checkBoth(g,before,undefined)
 choose(o=>o.free&&o.actionId===hand)
 assert.equal(g.view(0).P[0].deployed,0)
 assert.deepEqual(queues(g),before)
})

// Blue can reach II, III or IV with the Commander during the first round.
for(const e of [1,2,3])test('Informant sends the top card of '+era(e)+' to the preceding Queue',()=>{
 const {g,advance,play,choose}=reformation(3)
 for(let n=0;n<=e;n++)advance(n,'d6')
 const expected=queues(g)
 const {hand}=play('d6',e)
 checkTransfer(g,e,expected[e][0])
 assert.equal(g.prompt.i,0)
 assert.deepEqual(queues(g),expected)
 choose(o=>o.label==='Move card')
 expected[e-1].unshift(expected[e].shift())
 checkBoth(g,expected,hand)
})

for(const move of [true,false])test('Informant offers an empty Era I Queue and Red can '+(move?'send the card':'decline'),()=>{
 const {g,discard,resolve,play,choose}=reformation(0)
 for(let n=0;n<10;n++)discard()
 resolve()
 assert.equal(g.view(1).cur,1)
 const expected=queues(g)
 assert.deepEqual(expected[0],[])
 const {hand}=play('d6',1)
 assert.equal(g.prompt.i,1)
 checkTransfer(g,1,expected[1][0])
 assert.deepEqual(g.view(0).prompt,{i:1})
 choose(o=>o.label===(move?'Move card':'Keep here'))
 if(move)expected[0].push(expected[1].shift())
 checkBoth(g,expected,move?hand:undefined)
})

for(const target of [0,2,1])test('Concealer in Era II swaps with '+(target===1?'its own bottom card':era(target)),()=>{
 const {g,advance,play,choose}=reformation(3)
 advance(0,'d5')
 advance(1,'d5')
 const expected=queues(g)
 const {hand}=play('d5',1)
 assert.equal(g.prompt.source,'d5')
 assert.equal(g.prompt.queueEra,1)
 assert.deepEqual(queues(g),expected)
 const options=Object.fromEntries(g.prompt.opts.map(o=>[o.label,o.cardId]))
 assert.deepEqual(options,{
   'Swap with Era I':expected[0][0],
   'Swap with Era III':expected[2][0],
   'Swap top and bottom':expected[1][1]
 })
 const index=target===1?1:0
 choose(o=>o.cardId===expected[target][index])
 const top=expected[1][0]
 expected[1][0]=expected[target][index]
 expected[target][index]=top
 checkBoth(g,expected,hand)
})

// Ending the round in V secures Charles V, leaving only the fixed treaty.
// Arriving one turn later leaves Charles V available to move.
function reachEraV(early){
 const match=reformation(1)
 const {g,advance,discard,resolve,choose}=match
 for(let e=0;e<4;e++)advance(e)
 if(early)advance(4)
 else {discard();discard()}
 resolve()
 if(!early){choose(o=>o.e===0);resolve()}
 choose(o=>o.label==='Finish cleanup')
 discard()
 if(!early)advance(4,'d6')
 assert.deepEqual(g.view(0).E[4].q.map(x=>x.k),early?['p10']:['p9','p10'])
 return match
}

for(const early of [false,true])test('Informant in Era V '+(early?'leaves the protected Peace of Augsburg alone':'moves Charles V above the protected treaty'),()=>{
 const {g,play,choose}=reachEraV(early)
 const expected=queues(g)
 const {hand,sub}=play('d6',4)
 if(early){
   assert.equal(g.prompt.i,1)
   assert.match(sub,/Peace of Augsburg is protected/)
   assert.match(g.view(0).effects.find(f=>f.id===hand).notice,/Peace of Augsburg is protected/)
   assert.ok(g.view(0).log.some(s=>/Peace of Augsburg is protected/.test(s)))
 }else{
   checkTransfer(g,4,expected[4][0])
   choose(o=>o.label==='Move card')
   expected[3].unshift(expected[4].shift())
 }
 checkBoth(g,expected,early?undefined:hand)
})

test('Concealer can swap with an adjacent Reformation Legacy while Peace of Augsburg stays fixed',()=>{
 const {g,play,choose}=reachEraV(false)
 const expected=queues(g)
 const {hand}=play('d5',4)
 assert.equal(g.prompt.queueEra,4)
 assert.deepEqual(g.prompt.opts.map(o=>o.label),['Swap with Era IV'])
 choose(o=>o.k==='p8'&&o.cardId===expected[3][0])
 const top=expected[4][0]
 expected[4][0]=expected[3][0]
 expected[3][0]=top
 checkBoth(g,expected,hand)
})
