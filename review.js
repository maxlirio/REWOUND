// Deterministic catalogue for offline screenings and coverage tests.
// Each panel is one full-speed run of a production plan. No in-game RNG.
import {cards as C} from './cards.js'
import {pool,chiefs,unit,assassin,historic,eras} from './engine.js'
import {actionPlan,reactionCells} from './action.js'
import {battlefields,storyPlan,escortPlan,preview} from './story.js'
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
 const main={f:'The French Revolution',r:'The Ides of March',p:'The Protestant Reformation',w:'World War II'}
 for(const [letter,section]of Object.entries(main)){
   for(let j=1;j<=10;j++){
     const k=letter+j
     const plan=k==='f8'?escortPlan({k:'d6'}):k==='f7'?story(k,{losses:people(['d9','d13'])}):story(k)
     const label=k==='f8'?'Informant':battlefields.includes(k)?'Allies':k==='f7'?'Brute  /  Whisperer':''
     insert(section,String(j).padStart(2,'0')+'   '+n(k),[seat(label,plan,[k])])
   }
   if(letter==='p')for(const k of ['luther','pope'])insert(section,n(k),[seat('Starting figure',story(k),[k])])
 }
 for(const k of [...pool,'x1','x2','x3','x4']){
   const effect={d7:action('assassin',['d13']),d10:action('bomb',['d11','revolutionary','d2']),d14:action('lance',['d12'])}[k]
   insert(k[0]==='d'?'Revisionists':'Rewinds',n(k),[seat('',effect||story(k),[k])])
 }
 // The chronological overview is followed by interchangeable effects.
 const units=(section,title,choices,fn)=>insert(section,title,choices.map(k=>seat(n(k),fn(k),[k])))
 const humans=roster.filter(k=>escortPlan({k})?.key==='escort')
 units('Reign of Terror','The scaffold',humans,k=>escortPlan({k}))
 units('Reign of Terror','Equipment destroyed',['armor','artillery','fighter'],k=>escortPlan({k}))
 // Give a shared audio track only to like outcomes.
 const batches=[roster.filter(k=>!troops.includes(k)&&k!=='revolutionary'),['infantry','revolutionary','engineer','paratrooper'],['armor','artillery','fighter']]
 const run=(section,title,kind,flip=false,chief)=>{
   for(const keys of kind==='lance'?[roster]:batches)units(section,title,keys,k=>action(kind,[k],flip,chief))
 }
 run('Reign of Terror','Initiative tie','verdict')
 run('Assassin','Fire from the left','assassin')
 run('Assassin','Fire from the right','assassin',true)
 run('Time Lance','Fracture and return to Queue','lance')
 run('Time Bomb','Detonation','bomb')
 run('Erasure','Voluntary erasure','release')
 for(const k of chiefs)run('Commanders',n(k),'command',false,k)
 for(const [kind,keys] of [['bomb',['d1','f3','revolutionary','d9']],['bomb',['infantry','engineer','fighter','armor']],['bomb',['d13','c5','d11']],['verdict',['d2','revolutionary','f6']],['verdict',['d6','d9']]]){
   insert('Groups',kind==='bomb'?'Time Bomb':'Reign of Terror · Initiative tie',[seat(keys.map(n).join('  /  '),action(kind,keys),keys)])
 }
 // Exercise the neutral exposure for every substitution and both rescue branches.
 for(const k of ['d4','d8','d11','d13','d15','f4','f5','f7','f9','r4','r6','r7','r8','r9','p4','pope']){
   const allowed=t=>k==='r8'?assassin({k:t}):k==='r4'||k==='d15'?historic({k:t}):k==='d11'?!historic({k:t}):true
   const choices=roster.filter(allowed)
   const section=k[0]==='d'?'Revisionist choices':main[k[0]]+' · choices'
   for(const batch of ['d11','p4','f4','f7','pope'].includes(k)?batches:[choices]){
     units(section,n(k),batch.filter(allowed),t=>storyPlan(preview(k,t)))
   }
 }
 for(const k of ['w1','w3','w5','w9'])units('World War II · movements',n(k),troops,t=>storyPlan(preview(k,t)))
 const core=roster.filter(k=>!historic({k}))
 const french=[...core,'revolutionary','f3','f6','f9']
 const reformation=[...core,'luther','pope','p1','p3','p5','p9']
 for(const token of ['pam','bull']){
   for(const k of ['p1','p2','p3','p4','p6','p7','p10','pope']){
     const title=k==='p4'?'Diet of Worms · reprieve':n(k)
     units('Reformation · '+n(token),title,k==='p4'?reformation:[token],t=>story(k,{mark:k==='p4'?entry(t):null,losses:[],changes:[{k:token,amount:1}]}))
   }
 }
 for(const [k,protector,saved]of [['f4','f3',french],['p4','p5',reformation],['pope','p5',reformation]]){
   units('Protection',n(protector)+' · '+n(k),saved.filter(t=>t!==protector),t=>story(k,{protected:entry(t),losses:protector==='f3'?[entry('f3',2)]:[]}))
 }
 for(const own of french){
   const options=french.filter(t=>!(t===own&&own!=='revolutionary'&&(historic({k:own})||chiefs.includes(own))))
   units('Robespierre · Denounce',n(own)+'  /  opposing unit',options,t=>story('f7',{losses:people([own,t])}))
 }
 units('Rome · Hail Caesar','The conspiracy uncovered',conspirators,k=>story(k,{condemned:true}))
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
 for(const k of [...chiefs,'rA','rB','pA','pB','wA','wB'])insert('Endings',n(k),[seat(main[chiefs.includes(k)?'f':k[0]],ending(k),[k])])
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
