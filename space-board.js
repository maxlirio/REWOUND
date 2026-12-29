import {parts,factions} from './space.js?v=1'

const models=['Saturn V','N1']
const artwork=(agency,n)=>'<img draggable="false" alt="" width="480" height="327" src="assets/rockets/'+['saturn-v','n1'][agency]+'-'+n+'.webp">'
const agencyOf=(v,i)=>Number(i!==v.side)
const balance=(v,i)=>v.E.reduce((sum,e)=>sum+e.rows.filter(x=>x.i===i&&x.k==='funding').length,0)
const order=parts.map((_,i)=>i).reverse()
const state=(player,n)=>!player.rocket.includes(n)?player.reinforced.includes(n)?'Rebuild':'Missing':
 player.reinforced.includes(n)?'Reinforced':player.rocket.some(id=>parts[id].requires.includes(n))?'Protected':'Exposed'
const needs=(n,built)=>parts[n].requires.filter(id=>!built.includes(id)).map(id=>parts[id].name.toLowerCase()).join(' + ')
const funding=n=>'<span class="mission-cost">'+n+' Funding</span>'

// Slots are cropped from the same painting. Keep status text and the
// dependency graph outside the picture so consecutive parts join cleanly.
function rocket(agency,player,targets=[]){
 return '<div class="vehicle" aria-label="'+models[agency]+'">'+order.map(n=>{
   const built=!player||player.rocket.includes(n)
   const interactive=targets.includes(n)
   const tag=interactive?'button':'div'
   const label=parts[n].name+(player?' · '+state(player,n):'')
   return '<'+tag+(tag==='button'?' type="button"':'')+' class="rocket-piece '+(built?'fitted':'absent')+'" data-slot="'+n+'" aria-label="'+label+'" title="'+label+'">'+artwork(agency,n)+'</'+tag+'>'
 }).join('')+'</div>'
}

export function raceSummary(v,me){
 function row(i){
   const agency=agencyOf(v,i),p=v.P[i]
   const status=p.flight?'In flight':p.rocket.length===5?'On pad':p.rocket.length+'/5'
   const track=parts.map((part,n)=>'<i title="'+part.name+' · '+state(p,n)+'" '+(p.rocket.includes(n)?'data-installed="'+n+'"':p.reinforced.includes(n)?'class="damaged"':'')+'></i>').join('')
   return '<span data-seat="'+i+'" class="program '+(p.flight?'flying ':'')+(agency?'soviet':'american')+'"><b>'+(i===me?'You':'Rival')+' · '+models[agency]+'</b><span class="milestones">'+track+'</span><span class="flight-status">'+status+'</span>'+funding(balance(v,i))+'</span>'
 }
 return '<button type="button" class="race-summary" data-a="hangar" title="Inspect both rockets and research costs">'+row(me)+'<strong>View rockets</strong>'+row(1-me)+'</button>'
}

export const raceRules='<p>Secure a Historical card to gain one Funding. At cleanup, each player gains one more and may research, in Initiative order. You can spend your Funding from any Era. The supply holds 15 tokens and each player can hold up to 10.</p>'+
 '<p>Use <b>[RESEARCH]</b> to pay for one available part. You can build guidance as soon as the engines are in. Install the capsule last.</p>'+
 '<p>Some program cards, Mercury Seven, First Spacewalk and Gemini Docking also offer <b>[SABOTAGE]</b>. Pay one Funding to remove a rival part with nothing built on it. A hit on the capsule aborts the flight. A replacement costs the usual amount and can’t be sabotaged again.</p>'+
 '<p><b>Launch</b> a complete rocket at cleanup for two Funding. <b>Secure a Historical card while in flight</b> to reach orbit and win. If the current and later Queues have no Historical cards left, contest <b>Orbital Insertion</b> in the current Queue. Securing it on the ground earns extra Funding and delays your rival.</p>'

export function hangar(v,me=0){
 const column=agency=>{
   const i=v?agency===0?v.side:1-v.side:0,p=v?.P[i]
   return '<section class="launch-column"><h3>'+models[agency]+'</h3><small>'+factions[agency]+(p?' · '+(i===me?'You':'Rival'):'')+'</small>'+rocket(agency,p)+
     (p?'<b>'+(p.flight?'In flight':p.rocket.length+'/5')+' · '+balance(v,i)+' Funding</b>':'')+'</section>'
 }
 return '<div class="rockets">'+column(0)+column(1)+'<div class="project-list">'+order.map(n=>{
   const {name,cost}=parts[n],dep=needs(n,[]),p=v?.P[me]
   const info=!p?(dep?'Needs '+dep:'Build first'):p.rocket.includes(n)?state(p,n)+' · installed':(p.reinforced.includes(n)?'Rebuild':'Unbuilt')+(needs(n,p.rocket)?' · Needs '+needs(n,p.rocket):' · Available')
   return '<div><b>'+name+'</b>'+funding(cost)+'<small>'+info+'</small></div>'
 }).join('')+'</div></div>'+raceRules+'<a class="outline wide" href="rocket-cards.html" target="_blank" rel="noopener">View and print borderless cards ↗</a>'
}

export function assembly(v,me){
 const p=v.prompt
 if(!p||p.i!==me)return ''
 // The player can still save Funding at the choice between two effects.
 if(!p.rocket){
   if(p.opts[0]?.label==='[LAUNCH]'){
     return '<div class="project-options flight-order"><img alt="" src="assets/rockets/'+(v.side===me?'saturn-v':'n1')+'-4.webp"><span><b>'+models[agencyOf(v,me)]+' · On the launch pad</b><small>Once airborne, Secure a Historical card to reach orbit.</small></span>'+
      '<button type="button" class="gold" data-a="choose:0">Launch · 2 Funding</button><button type="button" class="outline" data-a="choose:1">Wait</button></div>'
   }
   if(p.opts[0]?.label!=='[RESEARCH]'||p.opts[1]?.label!=='[SABOTAGE]')return ''
   return '<div class="project-options">'+p.opts.map((o,j)=>'<button type="button" class="outline" data-a="choose:'+j+'"><b>'+o.label+'</b><small>'+o.sub+'</small></button>').join('')+'</div>'
 }
 const building=p.rocket==='research',i=building?me:1-me,player=v.P[i],a=agencyOf(v,i)
 const slots=p.opts.map(o=>o.part).filter(n=>n!=null)
 const list=order.map(n=>{
   const {name,cost}=parts[n],installed=player.rocket.includes(n),eligible=slots.includes(n)
   const dep=needs(n,player.rocket)
   const help=installed?state(player,n):!building?'Absent':dep?'Needs '+dep:!eligible?'Save '+(cost-balance(v,me))+' more Funding':player.reinforced.includes(n)?'Rebuild and reinforce':'Ready to install'
   const tag=eligible?'button':'div'
   return '<'+tag+(tag==='button'?' type="button"':'')+' class="part-card" data-part="'+n+'">'+(eligible?artwork(a,n):'<span class="slot-no">0'+(n+1)+'</span>')+
    '<span><b>'+name+'</b><small>'+help+'</small></span>'+(eligible||building&&!installed?funding(building?cost:1):'')+'</'+tag+'>'
 }).join('')
 const skip=p.opts.findIndex(o=>o.part==null)
 return '<section aria-label="Rocket assembly" class="assembly '+p.rocket+'"><div class="project-copy">'+
   '<span class="tag">'+(building?'Your':'Rival')+' rocket · '+factions[a]+'</span><h2>'+models[a]+'</h2>'+
   '<p>'+(building?'Drag a part onto its matching slot or tap it to install.':'Drag an exposed part here or tap it to remove it. Rebuilt parts are immune.')+'</p>'+
   (building?'':'<div class="scrap-part">Sabotage · 1 Funding</div>')+
   (skip<0?'':'<button type="button" class="outline" data-a="choose:'+skip+'">Save Funding</button>')+'</div>'+
   rocket(a,player,slots)+'<div class="part-rack">'+list+'</div></section>'
}
