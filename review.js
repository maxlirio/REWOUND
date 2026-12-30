// Deterministic catalogue for offline screenings and coverage tests.
// Each panel is one full-speed run of a production plan. No in-game RNG.
import {cards as C} from './cards.js'
import {pool,chiefs,blackChiefs,assassin,historic,eras} from './engine.js'
import {actionPlan,reactionCells} from './action.js'
import {battlefields,storyPlan,escortPlan,preview,canTarget} from './story.js'
import {matchups,troops,fieldScenes,encounter,battlePlan} from './battle.js'
export const roster=Object.keys(reactionCells)
const n=k=>C[k].n, entry=(k,id=1)=>({k,id})
const conspirators=roster.filter(k=>assassin({k}))
const people=keys=>keys.map((k,j)=>entry(k,j+1))
const seat=(actor,plan,ids=[])=>({actor,plan,ids})
function groups(items,min,max){
 const result=[]
 for(let bits=1;bits<(1<<items.length);bits++){
   const cast=items.filter((_,j)=>bits&(1<<j))
   if(cast.length>=min&&cast.length<=max)result.push(cast)
 }
 return result
}
export function review(){
 const pages=[]
 const insert=(section,title,panels,size=4)=>{
   for(let i=0;i<panels.length;i+=size){
     const items=panels.slice(i,i+size)
     const p=items[0].plan
     const frames=p.key==='ending'?300:['story','battle'].includes(p.key)?84:94
     pages.push({section,title,items,frames})
   }
 }
 const story=(k,props={})=>storyPlan({...preview(k),...props})
 const action=(kind,keys,right=false,chief)=>actionPlan(kind,people(keys),right,chief)
 const main={f:'The French Revolution',r:'The Ides of March',p:'The Protestant Reformation',w:'World War II',s:'The Shard of Time Travel',b:'The Black Death'}
 for(const [letter,section]of Object.entries(main)){
   for(let j=1;j<=10;j++){
     const k=letter+j
     const plan=k==='f8'?escortPlan({k:'d6'}):k==='f7'?story(k,{losses:people(['d9','d13'])}):story(k)
     const label=k==='f8'?'Informant':battlefields.includes(k)?'Allies':k==='f7'?'Brute  /  Whisperer':''
     insert(section,String(j).padStart(2,'0')+'   '+n(k),[seat(label,plan,[k])])
   }
   if(letter==='b')for(const k of ['bn','bn1','bn2','bn3','bn4','bn5','bp','bp1','bp2','bp3','bp4','bp5','bA','bB'])insert(section,n(k),[seat(C[k].t,story(k),[k])])
   if(letter==='p')for(const k of ['luther','pope'])insert(section,n(k),[seat('Starting figure',story(k),[k])])
   if(letter==='s')insert(section,n('funding'),[seat('Token',story('funding'),['funding'])])
 }
 for(const k of [...pool,'x1','x2','x3','x4']){
   const effect={d7:action('assassin',['d13']),d10:action('bomb',['d11','revolutionary','d2']),d14:action('lance',['d12'])}[k]
   insert(k[0]==='d'?'Revisionists':'Rewinds',n(k),[seat('',effect||story(k),[k])])
 }
 // Compare the same shared characters in each campaign. The
 // cameras carry the local architecture through the effect.
 const common=(title,ids,build)=>insert('Across the scenarios',title,Object.keys(main).filter(mode=>mode!=='b'||!chiefs.includes(ids[0])).map((mode,i)=>seat(main[mode],build(mode,i%2),ids)))
 for(const source of ['d4','d8','d11','d13']){
   common(n(source)+'  /  '+n('d6'),[source,'d6'],(mode,i)=>{
     const s=preview(source,'d6')
     for(const actor of [s.mark,...s.losses,...s.moves])if(actor)actor.i=i
     return storyPlan({...s,mode})
   })
 }
 for(const [name,k] of [['assassin','d7'],['lance','d14'],['bomb','d10'],['release','d6'],['aftermath','d9'],...chiefs.map(k=>['command',k])]){
   const t=name==='aftermath'?'d9':'d6'
   const title=name==='aftermath'?'Hired Muscle':name==='release'?'Voluntary erasure':n(k)
   common(title+'  /  '+n(t),[k,t],(mode,i)=>actionPlan(name,[{k:t,id:3,i}],false,k,{mode}))
 }
 // The chronological overview is followed by interchangeable effects.
 const units=(section,title,choices,fn)=>insert(section,title,choices.map(k=>seat(n(k),fn(k),[k])))
 const humans=roster.filter(k=>escortPlan({k})?.key==='escort')
 units('Reign of Terror','The scaffold',humans,k=>escortPlan({k}))
 // Give a shared audio track only to like outcomes.
 const batches=[roster.filter(k=>!troops.includes(k)&&k!=='revolutionary'),['infantry','revolutionary','engineer','paratrooper'],['armor','artillery','fighter']]
 const run=(section,title,kind,flip=false,chief)=>{
   for(const keys of kind==='lance'?[roster]:batches)units(section,title,keys.filter(k=>canTarget(kind,k,chief)),k=>action(kind,[k],flip,chief))
 }
 run('Reign of Terror','Initiative tie','verdict')
 run('Assassin','Fire from the left','assassin')
 run('Assassin','Fire from the right','assassin',true)
 run('Time Lance','To the bottom of the Queue','lance')
 run('Time Bomb','Detonation','bomb')
 run('Erasure','Voluntary erasure','release')
 for(const k of [...chiefs,...blackChiefs])run('Commanders',n(k),'command',false,k)
 for(const [kind,keys] of [['bomb',['d1','f3','revolutionary','d9']],['bomb',['infantry','engineer','fighter','armor']],['bomb',['d13','c5','d11']],['verdict',['d2','revolutionary','f6']],['verdict',['d6','d9']]]){
   insert('Groups',kind==='bomb'?'Time Bomb':'Reign of Terror · Initiative tie',[seat(keys.map(n).join('  /  '),action(kind,keys),keys)])
 }
 // These use the same targets as the gallery. Keep distinct decisions,
 // including the second unit moved by a recruited or copied ability.
 for(const k of ['d4','d8','d11','d13','d15','f4','f5','f9','r4','r6','r7','r8','r9','p4','pope','s4','s7','s8','b1','b2','b5','b6','b8','b9','b10','bn','bp','bn1','bn2','bn3','bn4','bn5','bp1','bp2','bp3','bp4','bp5','bA','bB']){
   const section=k[0]==='d'?'Revisionist choices':main[k[0]]+' · choices'
   for(const batch of k==='f4'?batches:[roster]){
     units(section,n(k),batch.filter(t=>canTarget(k,t)),t=>storyPlan(preview(k,t)))
   }
 }
 for(const source of ['d1','d20','b4','d11']){
   const targets=Object.keys(C).filter(k=>canTarget(source,k)&&(source!=='d11'||C[k].p===null))
   insert(source==='b4'?main.b+' · choices':'Revisionist choices',n(source),targets.map(k=>seat(n(k),storyPlan(preview(source,k)),[k])))
 }
 const rescue=main.b+' · choices'
 for(const [k,loss] of [['bA','b5'],['bn5','bp1']]){
   const s=preview(k,'b7')
   s.protected=s.losses[0]
   s.losses=[{k:loss,id:52,i:0,kind:'erase'}]
   insert(rescue,n(k),[seat(n(loss)+' · protection',storyPlan(s),[k,loss,'b7'])])
 }
 insert(rescue,n('bp2'),[seat('Two passengers and the Preservationist',story('bp2',{moves:['b2','b6','bp'].map((k,i)=>({k,id:51+i,i:0,from:3,to:1,via:'bp2'}))}),['bp2','b2','b6','bp'])])
 const section=main.s+' · choices'
 const cost=amount=>[{k:'funding',amount,e:2,i:0}]
 const cases=[
   ['s4','Two Funding',{changes:cost(-2),losses:[]}],
   ['s7','Secure an Event',{moves:[],changes:cost(-3)}],
   ['s8','Empty shard',{restored:null}],
   ['funding','All 15 tokens',{moves:Array.from({length:15},(_,j)=>({k:'funding',id:51+j,i:0,from:2,to:3,via:'funding'}))}]
 ]
 for(const [k,label,props]of cases)insert(section,n(k),[seat(label,story(k,props),[k])])
 for(const k of ['w1','w3','w5','w7','w9'])units('World War II · movements',n(k),troops,t=>storyPlan(preview(k,t)))
 insert('World War II · movements',n('w1'),troops.map(k=>{
   const s=preview('w1',k)
   s.losses=[{...s.mark,kind:'purge'}]
   return seat(n(k)+' · purge',storyPlan(s),[k])
 }))
 const self=k=>({k,id:50,i:0,from:2,to:3,via:'d13'})
 insert('Revisionist choices',n('d13'),[seat('Moves himself',story('d13',{moves:[self('d13')]}),['d13'])])
 // Each comparison page shares one soundtrack. Echo uses the copied
 // card's recording when it erases an Event or a Legacy.
 const copies=roster.filter(t=>canTarget('d18',t)&&t!=='d7')
 const byAudio=new Map()
 for(const k of copies){
   const plan=storyPlan(preview('d18',k))
   if(!byAudio.has(plan.audio))byAudio.set(plan.audio,[])
   byAudio.get(plan.audio).push(seat(n(k),plan,[k]))
 }
 for(const batch of byAudio.values())insert('Revisionist choices',n('d18'),batch)
 // Echo copying Assassin uses the normal Assassin film and both directions
 // above. A copied Whisperer can select Echo, the original, or a third unit.
 units('Echo · Whisperer','Move a unit',roster,t=>story('d18',{moves:preview('d13',t).moves.map(m=>({...m,id:52}))}))
 insert('Echo · Whisperer','Move a unit',['d13','d18'].map(k=>seat(n(k)+' (friendly)',story('d18',{moves:[{...self(k),id:k==='d13'?51:50}]}),['d18','d13',k])))
 for(const via of ['r7','r9']){
   const options=roster.filter(t=>canTarget(via,t)&&t!=='r4')
   units('Rome · Recruitment',n('r4')+'  /  '+n(via),options,t=>{
     const scene=preview('r4',via)
     scene.moves=[{k:t,id:52,i:via==='r7'?0:1,from:via==='r7'?0:1,to:via==='r7'?1:0,via}]
     return storyPlan(scene)
   })
 }
 const french=roster.filter(t=>canTarget('f7',t))
 const reformation=roster.filter(t=>canTarget('p4',t))
 for(const token of ['pam','bull']){
   for(const k of ['p1','p2','p3','p4','p6','p7','p10','pope']){
     const title=k==='p4'?'Diet of Worms · reprieve':n(k)
     units('Reformation · '+n(token),title,k==='p4'?reformation:[token],t=>story(k,{mark:k==='p4'?entry(t):null,losses:[],changes:[{k:token,amount:1}]}))
   }
 }
 for(const [k,protector]of [['f4','f3'],['f10','f3'],['p4','p5'],['pope','p5']]){
   const saved=roster.filter(t=>canTarget(k,t)&&t!==protector)
   units('Protection',n(protector)+' · '+n(k),saved,t=>{
     const scene=preview(k,t)
     scene.protected=scene.losses[0]
     scene.losses=protector==='f3'?[entry('f3',2)]:[]
     if(protector==='p5')scene.moves=[{...scene.protected,from:scene.e,to:scene.e-1,via:'p5'}]
     return storyPlan(scene)
   })
 }
 for(const own of french){
   // Both players may field the same Revisionist. There is just one of
   // each historical person and one of each commander across the table.
   const options=french.filter(t=>!(t===own&&own!=='revolutionary'&&(historic({k:own})||chiefs.includes(own))))
   units('Robespierre · Denounce',n(own)+'  /  opposing unit',options,t=>story('f7',{losses:[own,t].map((k,i)=>({k,i,id:i+1,kind:k==='revolutionary'?'purge':'erase'}))}))
 }
 units('Rome · Hail Caesar','The conspiracy uncovered',conspirators,k=>story(k,{condemned:true,moves:[],arrivals:[]}))
 insert('Rome · The Senate','Caesar escapes',[seat('The plot fails',story('r10',{assassinated:false,cast:[]}))])
 insert('Rome · The Senate','The Ides of March',groups(conspirators,2,4).map(g=>seat(g.map(n).join('  /  '),story('r10',{assassinated:true,cast:people(g)}),g)))
 // At default power the archive has a finite directed match list. The engine
 // honours temporary modifiers in actual matches.
 for(const [a,b]of matchups){
   const s=fieldScenes(encounter('w2','Allies',a+'-'+b))[0]
   insert(a==='artillery'?'Barrage':'Attrition',n(a)+'  attacks  '+n(b),[seat(a==='artillery'?'Artillery survives':'Both tokens leave play',battlePlan(s),[a,b])])
 }
 for(const k of battlefields){
   for(const side of ['Axis','Allies'])insert('Battlefield captures',n(k),[seat(side,battlePlan(encounter(k,side)),[k,side])])
 }
 const ending=(k,cast=[])=>({key:'ending',movie:k,cast,cuts:[],files:{},audio:'films/'+k+'.mp4'})
 for(const k of [...chiefs,'rA','rB','pA','pB','wA','wB','sA','bA','bB'])insert('Endings',n(k),[seat(main[chiefs.includes(k)?'f':k[0]],ending(k),[k])])
 for(const k of ['rA','rB','wA','wB','pA','pB']){
   const r=k[0]==='r',w=k[0]==='w',pam=k==='pA'?'pam':'bull'
   const casts=r?groups(conspirators,k==='rA'?3:2,k==='rA'?3:4):w?groups(battlefields,4,4):groups([0,1,2,3,4],3,5)
   insert('Endings · victory casts',n(k),casts.map(g=>{
     const cast=g.map(t=>r||w?{k:t}:{k:pam,e:t})
     const label=r||w?g.map(n).join('  /  '):n(pam)+'  ·  '+g.map(t=>eras[t]).join('   ')
     return seat(label,ending(k,cast),[k,...g])
   }))
 }
 return pages
}
