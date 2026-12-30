// The host supplies legal choices. Every gesture ends in one of those choices,
// never a client-side mutation of a Queue, hand, stock or unit.
import {cards as C} from './cards.js?v=6'
import {era,cmd,token} from './engine.js?v=30'

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(action,text,style='',description='')=>'<button type="button" data-a="'+action+'" class="'+style+'"'+(description?' title="'+esc(description)+'"':'')+'>'+esc(text)+'</button>'
const indexes=p=>p.opts.map((o,index)=>({...o,index}))
const cardLabel=x=>C[x.k].n
const pad=n=>String(n).padStart(2,'0')

export function boardInput({table,view,me,choose,face,sound,motion,clearLook,handDetail,showPiece,onRelease}){
 const p=view.prompt,turn=p.kind==='turn',opts=indexes(p),chief=view.P[me].chief
 const $=s=>table.querySelector(s),bar=$('.eventbar aside'),timeline=$('.timeline'),hand=$('.hand')
 const card=id=>id!=null?$('[data-card="'+Number(id)+'"]'):null
 const column=n=>$('.era[data-era="'+Number(n)+'"]')
 const queue=n=>column(n)?.querySelector('.queue')
 const flag=id=>/^\d-\d$/.test(id)?$('[data-flag="'+id+'"]'):null
 const stock=what=>$('[data-special="'+what+'"]')
 const discard=$('.stocks .discard')
 const original=bar.innerHTML, routes=new Map(),direct=new Map(),labels=new Map()
 let dragging=null,held=null,skipClick=0,served=false,order=null
 const acting=()=>table.isConnected&&!document.querySelector('dialog[open]')
 const submit=value=>{if(acting()){sound();choose(value)}}
 const all=s=>Array.from(table.querySelectorAll(s))
 function route(from,el,title,action,index,note){
   if(!from||!el||from===el)return
   if(!routes.has(from))routes.set(from,[])
   routes.get(from).push({el,title,action,index,note:note||title})
   from.classList.add('can-drag')
 }
 function labelTarget(el,title){
   if(!labels.has(el))labels.set(el,[el.getAttribute('title'),el.getAttribute('aria-label')])
   el.title=title
   if(el.matches('button')){
     const name=el.querySelector('img')?.alt
     el.setAttribute('aria-label',name?name+' · '+title:title)
   }
 }
 function mark(el,index,act,title){
   if(!el)return
   direct.set(el,act||(()=>submit(index)))
   el.classList.add('targetable')
   if(index!=null)el.dataset.pick=index
   if(title){
     labelTarget(el,title)
     // An Era receives keyboard activation through its header.
     if(el.matches('.era'))labelTarget(el.querySelector('.erahead'),title)
   }
 }
 function clearMarks(){
   for(const el of direct.keys()){
     el.classList.remove('targetable')
     delete el.dataset.pick
   }
   direct.clear()
   for(const [control,[title,label]] of labels){
     if(title==null)control.removeAttribute('title')
     else control.title=title
     if(label==null)control.removeAttribute('aria-label')
     else control.setAttribute('aria-label',label)
   }
   labels.clear()
   held?.classList.remove('picked')
   held?.removeAttribute('aria-pressed')
   held=null
 }
 function reset(){
   if(!turn||!held)return
   clearMarks()
   bar.classList.remove('picking')
   bar.innerHTML=original
 }
 function focus(el){
   if(!el)return
   const r=el.getBoundingClientRect(),tl=timeline.getBoundingClientRect()
   if(timeline.contains(el)&&(r.left<tl.left||r.right>tl.right)){
     timeline.scrollLeft+=r.left+r.width/2-tl.left-tl.width/2
   }
 }
 function select(from,title,hint=''){
   clearMarks()
   held=from
   from.classList.add('picked')
   from.setAttribute('aria-pressed','true')
   bar.classList.add('picking')
   bar.innerHTML='<div><h3>'+esc(title)+'</h3>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</div>'
 }
 function cardActions(id,only){
   const from=card(id),moves=only||opts.filter(o=>o.hand===id)
   if(!from||!moves.length)return false
   const x=view.P[me].hand.find(x=>x.id===id)
   select(from,cardLabel(x),only?'Tap the Era to play or ✦ to pay for the Action.':'')
   for(const r of routes.get(from)||[])if(moves.some(o=>o.index===r.index)){
     // After selecting a card explicitly, tapping a ✦ chooses that
     // Action. Tapping the surrounding Era plays the card there.
     mark(r.el,r.index,r.el.dataset.piece?null:r.action,r.title)
   }
   // On a narrow board, reveal a play if all legal Eras are off screen.
   const eras=all('.era.targetable'),bounds=timeline.getBoundingClientRect()
   if(eras.length&&!eras.some(el=>{
     const r=el.getBoundingClientRect(),center=r.left+r.width/2
     return center>=bounds.left&&center<=bounds.right
   }))focus(eras[0])
   return true
 }
 function pay(from,moves,name,eraseId){
   if(!moves.length)return false
   select(from,name,'Discard a highlighted card to pay.')
   for(const o of moves)mark(card(o.hand),o.index,()=>submit(eraseId!=null?{index:o.index,eraseId}:o.index),'Discard to pay · '+name)
   return true
 }
 // Put exceptional return areas on the board only when they are needed.
 // Opposing card stacks collapse out of the header on narrow screens.
 function temporary(zone,text){
   let el=$('[data-zone="'+zone+'"]')
   if(!el){
     el=document.createElement('span')
     el.className='return-zone';el.dataset.zone=zone;el.textContent=text
     const container=turn?table:bar
     container.append(el)
   }
   return el
 }
 function zoneTarget({zone,e,i}){
   const theirs=i!=null&&i!==me
   switch(zone){
     case 'deck':return $('.stocks .deck')
     case 'discard':return !theirs?discard:$('.rivalstock .discard')?.getClientRects().length?$('.rivalstock .discard'):temporary('opposing','Opponent’s discard')
     case 'commander':{
       if(!theirs)return $('.stocks .away')||stock('deploy')
       const avatar=$('.roundbar .profile .avatar')
       return avatar?.getClientRects().length?avatar:temporary('command','Command Zone')
     }
     case 'reserve':return $('.stocks .supply')||temporary('reserve','Reserve')
     case 'purged':return $('.stocks .purged')
     case 'hand':return hand
     case 'queue':return queue(e)
     case 'lane':return column(e)?.querySelector('[data-seat="'+i+'"]')
     case 'era':return column(e)
   }
 }
 const zoneNote=d=>({deck:'Top of deck',discard:'Discard',commander:'Command Zone',reserve:'Reserve',purged:'Purge',hand:'Return to hand',queue:'Queue · '+era(d.e),lane:'Transfer',era:era(d.e)})[d.zone]
 function setupTurn(){
   const free=opts.filter(o=>o.free&&o.movingId!=null)
   const paid=new Set()
   for(const o of opts){
     if(!o.hand)continue
     const from=card(o.hand),send=()=>submit(o.index)
     if(o.op==='play')route(from,column(o.e),o.label+(o.sub&&['d5','d6'].includes(o.k)?' · '+o.sub:''),send,o.index,'Play here')
     if(o.op==='discard')route(from,discard,'Discard only',send,o.index,'Discard')
     if(o.op==='deploy'||o.op==='rewind')route(from,stock(o.op),'Discard to '+o.label,send,o.index,o.op==='deploy'?'Deploy':'Rewind')
     if(o.op==='action'){
       const src=card(o.actionId),play=opts.find(a=>a.hand===o.hand&&a.op==='play'&&a.e===o.e)
       // Where Play overlaps Activate, wait for a specific tap before spending.
       route(from,src,'Discard to '+o.label,play?()=>cardActions(o.hand,[play,o]):send,o.index,'Activate')
       route(src,from,'Discard to '+o.label,send,o.index,'Pay')
     }
     if(['deploy','rewind','move'].includes(o.op)){
       const key=o.op+o.e
       if(paid.has(key))continue
       paid.add(key)
       const src=o.op==='move'?card(chief.id):stock(o.op)
       const costs=opts.filter(a=>a.op===o.op&&a.e===o.e)
       // Keeping Watch is free even when the normal move would cost a card.
       if(o.op==='move'&&free.some(a=>a.movingId===chief.id&&a.e===o.e))continue
       route(src,column(o.e),o.label,()=>pay(src,costs,o.label),o.index,o.op==='move'?'Move here':o.op==='deploy'?'Deploy':'Rewind')
     }
   }
   for(const o of free){
     const from=card(o.movingId)
     if(o.destinations)for(const n of o.destinations)route(from,column(n),'Fly to '+era(n),()=>submit({index:o.index,to:n}),o.index,'Fly here')
     else route(from,column(o.e),o.label+' for free',()=>submit(o.index),o.index,'Free move')
   }
   const costs=opts.filter(o=>o.op==='erase')
   for(const id of costs[0]?.eraseIds||[]){
     const x=view.E[view.cur].rows.find(x=>x.id===id)
     if(!x)continue
     const src=card(id),dest=cmd(x)?$('.stocks .away'):token(x)?temporary('reserve','Return to reserve'):discard
     const name='Erase '+cardLabel(x)
     route(src,dest,name,()=>pay(src,costs,name,id),null,'Erase')
   }
   for(const o of opts.filter(o=>o.free&&o.k==='r2'))route(card(o.actionId),discard,o.label,()=>submit(o.index),o.index,'Erase')
 }
 function tapPiece(id){
   if(!turn)return false
   const source=card(id)
   if(!source)return false
   const actions=opts.filter(o=>o.op==='action'&&o.actionId===id)
   if(actions.length)return pay(source,actions,actions[0].label+' · '+era(actions[0].e))
   return false
 }
 function tapStock(op){
   const costs=opts.filter(o=>o.op===op)
   return costs.length&&pay(stock(op),costs,costs[0].label)
 }
 // Visible cards from otherwise closed piles are offered individually,
 // retaining their actual IDs even if the two decks contain the same card.
 function exposePileCards(){
   const hidden=opts.filter(o=>o.cardId!=null&&!card(o.cardId)&&
     (view.ban.some(x=>x.id===o.cardId)||view.P.some(p=>p.discard.some(x=>x.id===o.cardId))))
   if(!hidden.length)return
   const list=document.createElement('div')
   list.className='pile-picks'
   list.innerHTML=hidden.map(o=>button('choose:'+o.index,o.label)).join('')
   hidden.forEach((o,i)=>{
     const el=list.children[i]
     el.dataset.card=o.cardId
     const pile=view.mode==='b'?view.P.findIndex(p=>p.discard.some(x=>x.id===o.cardId)):-1
     const origin=pile<0?'':'<small>'+(pile===me?'Your discard':'Their discard')+'</small>'
     el.innerHTML=face(o.k,o.owner)+'<span>'+esc(cardLabel(o))+'</span>'+origin
   })
   bar.append(list)
 }
 function reorder(){
   const list=queue(p.orderEra)
   if(!list)return
   const original=opts.map(o=>card(o.cardId))
   if(original.some(el=>!el))return
   const slots=[...list.querySelectorAll('[data-queue]')]
   const draft=original.slice()
   function display(){
     let n=0
     slots.forEach((slot,i)=>{
       const el=original.includes(slot)?draft[n++]:slot
       el.querySelector('.position').textContent=pad(i+1)+(i?'':' · Top')
       list.append(el)
     })
     bar.querySelector('[data-a="reset-order"]').disabled=draft.every((el,i)=>el===original[i])
   }
   const move=(from,to)=>{
     const n=draft.indexOf(from)
     if(n<0||to<0||to>=draft.length||n===to)return
     draft.splice(n,1);draft.splice(to,0,from);display()
   }
   order={ids:()=>draft.map(el=>+el.dataset.queue),reset(){draft.splice(0,draft.length,...original);display()}}
   bar.insertAdjacentHTML('beforeend',button('reset-order','Reset','bare')+button('apply-order','Confirm order','confirm-board'))
   for(const el of original){
     el.classList.add('reordering')
     for(const target of original)route(el,target,'Place at '+target.querySelector('.position').textContent,()=>move(el,draft.indexOf(target)),null,'Place here')
     el.onkeydown=event=>{
       const n=draft.indexOf(el)
       const to={ArrowLeft:n-1,ArrowRight:n+1,ArrowUp:n-1,ArrowDown:n+1,Home:0,End:draft.length-1}[event.key]
       if(!Number.isInteger(to))return
       event.preventDefault();move(el,to);el.focus({preventScroll:true})
     }
   }
   display()
   focus(list)
   served=true
 }
 function carryFunding(note){
   const src=card(p.carry.id),dest=column(p.carry.to)
   if(!src||!dest)return
   const amounts=opts.filter(o=>o.count>0),leave=opts.find(o=>o.count===0)
   let selected=0
   src.classList.add('origin')
   const stepper=document.createElement('div')
   stepper.className='carry-count'
   if(amounts.length>1){
     stepper.innerHTML='<button type="button" aria-label="Move fewer Funding">−</button><output aria-live="polite"></output><button type="button" aria-label="Move more Funding">+</button>'
     stepper.firstElementChild.onclick=()=>update(selected+1)
     stepper.lastElementChild.onclick=()=>update(selected-1)
     bar.append(stepper)
   }
   bar.insertAdjacentHTML('beforeend',button('choose:'+leave.index,leave.label,'bare skip'))
   function update(index){
     selected=index
     const o=amounts[index],label=o.label+' to '+era(p.carry.to)
     if(amounts.length>1){
       stepper.firstElementChild.disabled=index===amounts.length-1
       stepper.lastElementChild.disabled=index===0
       stepper.querySelector('output').value=o.count+' / '+amounts.length
     }
     note.textContent='Drag '+o.count+' Funding or tap '+era(p.carry.to)+'.'
     routes.delete(src)
     route(src,dest,label,()=>submit(o.index),o.index,'Move '+o.count)
     mark(dest,o.index,null,label)
   }
   update(0)
   focus(src)
   served=true
 }
 function setupChoice(){
   bar.classList.add('targeting')
   const note=bar.querySelector('small')
   if(p.carry)return carryFunding(note)
   if(p.orderEra!=null){
     reorder()
     note.textContent='Drag the Queue cards into order, then confirm.'
     return
   }
   const waiting=[]
   let from,guide=''
   const routeChoice=(source,target,o,text,short)=>{
     if(!target)return false
     mark(target,o.index,null,text)
     if(source){
       source.classList.add('origin')
       route(source,target,text,()=>submit(o.index),o.index,short)
     }
     return true
   }
   if(p.reinforce||opts.some(o=>o.reinforce)){
     const supplies=new Map()
     for(const o of opts){
       const k=o.reinforce||p.reinforce
       if(!k){waiting.push(o);continue}
       if(!supplies.has(k)){
         const el=document.createElement('button')
         el.type='button'
         el.className='reinforcement'
         el.innerHTML=face(k,me)+'<span>'+esc(p.reinforce?C[k].n:o.label)+'</span>'
         bar.append(el)
         supplies.set(k,el)
         if(o.reinforce)el.dataset.a='choose:'+o.index
         else el.dataset.a='detail:'+k
       }
       routeChoice(supplies.get(k),column(o.e),o,o.label,C[k].n)
     }
     guide='Drag a token or tap a highlighted Era.'
   }else if(p.spending){
     for(const o of opts){
       const coin=view.E[o.e].rows.find(x=>x.i===me&&x.k==='funding')
       const src=card(coin?.id)
       if(!src){waiting.push(o);continue}
       const label='Spend 1 Funding from '+era(o.e)
       mark(src,o.index,null,label)
       route(src,$('.stocks .supply'),label,()=>submit(o.index),o.index,'Spend')
     }
     guide='Drag Funding to the supply or tap a highlighted stack.'
   }else if(p.queueEra!=null){
     const top=view.E[p.queueEra].q[0]
     from=card(top.id)
     for(const o of opts){
       const swap=p.source==='d5'
       const target=swap?card(o.cardId):o.cardId!=null?queue(p.queueEra-1):null
       if(!routeChoice(from,target,o,o.label+(o.sub?' · '+o.sub:''),swap?'Swap':'Move here'))waiting.push(o)
     }
     guide=p.source==='d5'?'Drag the top card to swap · '+opts.map(o=>o.label.replace('Swap with ','').replace('Swap top and bottom','Bottom')).join(' / '):'Drag the top card to the previous Queue.'
   }else{
     exposePileCards()
     const origin=card(p.originId)
     from=card(p.movingId)
     for(const o of opts){
       const target=card(o.cardId)||flag(o.flag)
       const drop=o.drop||p.drop
       const destination=drop?zoneTarget(drop):o.e!=null?column(o.e):null
       if(from&&destination){
         routeChoice(from,destination,o,o.label,drop?.zone==='lane'?o.label:drop?zoneNote(drop):o.label)
         guide='Drag the marked card to a highlighted destination.'
       }else if(target){
         mark(target,o.index,null,o.label)
         if(o.destinations){
           for(const to of o.destinations)route(target,column(to),'Move '+cardLabel(o)+' to '+era(to),()=>submit({index:o.index,to}),o.index,'Move here')
           guide='Drag a highlighted unit to its destination.'
         }else{
           if(origin&&origin!==target){
             origin.classList.add('origin')
             route(origin,target,o.label,()=>submit(o.index),o.index,'Choose')
           }
           if(destination){
             route(target,destination,o.label+' · '+zoneNote(drop),()=>submit(o.index),o.index,zoneNote(drop))
             guide='Drag a highlighted card or tap it to choose.'
           }else if(origin)guide='Drag the marked card onto a target or tap the target.'
         }
       }else if(destination&&o.e!=null)mark(destination,o.index,null,o.label)
       else waiting.push(o)
     }
   }
   served=direct.size>0
   if(!served&&opts.length===1&&waiting.length===1&&waiting[0].cardId==null)served=true
   if(!served)return
   // Declining or choosing a non-card bonus is always possible on the board.
   for(const o of waiting)bar.insertAdjacentHTML('beforeend',button('choose:'+o.index,o.label,'bare skip',o.sub))
   note.textContent=guide||(direct.size?'Tap a highlighted target.':'')
   focus(from||direct.keys().next().value)
 }
 // During a drag, also show destinations beyond the visible timeline.
 // These are shortcuts to the same targets, with the same action closures.
 function shortcuts(d){
   const bounds=timeline.getBoundingClientRect()
   const choices=[]
   for(const r of d.routes){
     const col=r.el.closest('[data-era]')
     if(!col)continue
     const b=r.el.getBoundingClientRect()
     if(b.left>=bounds.left&&b.right<=bounds.right)continue
     choices.push({...r,caption:era(+col.dataset.era)+(r.el.matches('[data-piece],[data-queue]')?' · '+r.el.querySelector('img')?.alt:r.el.matches('.lane')?' · '+r.note:'')})
   }
   if(!choices.length)return
   const rail=document.createElement('div')
   rail.className='drag-rail'
   rail.setAttribute('aria-hidden','true')
   rail.innerHTML=choices.map(r=>'<span>'+esc(r.caption)+'</span>').join('')
   table.append(rail)
   choices.forEach((r,i)=>{
     const el=rail.children[i]
     el.classList.add('drop-shortcut')
     d.map.set(el,{...r,el})
   })
   d.rail=rail
 }
 function inspect(source){
   if(!acting()||!source)return
   cancel()
   reset()
   clearLook()
   if(source.dataset.hand)handDetail(+source.dataset.hand)
   else showPiece(+source.dataset.piece)
 }
 function inspectEvent(event){
   const source=event.target.closest('[data-hand],[data-piece]')
   if(!source||dragging?.ghost||dragging?.swiping)return
   event.preventDefault()
   inspect(source)
 }
 function start(event){
   skipClick=0
   if(event.button!==0||!event.isPrimary||!acting()||event.target.closest('.queue-film'))return
   cancel()
   const source=event.target.closest('.can-drag')
   if(!routes.has(source))return
   let paths=routes.get(source)
   // Paying for a move is a separate, cancellable draft. During payment,
   // the selected card may only be spent on that cost.
   if(held&&direct.has(source)&&source.dataset.hand){
     paths=[{el:discard,title:'Discard to pay',note:'Pay',action:direct.get(source),index:Number(source.dataset.pick)}]
     if(held!==discard)paths.push({...paths[0],el:held})
   }
   dragging={source,routes:paths,pointer:event.pointerId,x:event.clientX,y:event.clientY,scroll:hand.scrollLeft,touch:event.pointerType==='touch'}
   if(turn&&source.matches('[data-hand],[data-piece]')){
     dragging.hold=setTimeout(()=>inspect(source),450)
   }
 }
 function lift(d){
   clearLook()
   const image=d.source.querySelector('img')
   d.ghost=image?image.cloneNode():d.source.cloneNode(true)
   d.ghost.className='carried'
   d.ghost.removeAttribute('data-a')
   d.ghost.setAttribute('aria-hidden','true')
   d.w=Math.max(54,Math.min(136,d.source.getBoundingClientRect().width*1.03))
   d.ghost.style.width=d.w+'px'
   document.body.append(d.ghost)
   d.source.classList.add('lifted')
   document.body.classList.add('holding')
   d.msg=bar.querySelector('h3')
   d.saved=d.msg.textContent
   d.map=new Map()
   for(const r of d.routes){
     const el=r.el
     el.classList.add('legal')
     if(r.index!=null)el.dataset.drop=r.index
     el.dataset.note=r.note
     d.map.set(el,r)
   }
   shortcuts(d)
   d.raf=requestAnimationFrame(scroll)
 }
 function aim(d){
   const el=document.elementFromPoint(d.cx,d.cy)?.closest('.legal,.drop-shortcut')
   const r=d.map.get(el)
   if(r===d.over&&d.aimed)return
   d.aimed=true
   d.over?.el.classList.remove('under')
   d.over=r
   r?.el.classList.add('under')
   d.msg.textContent=r?.title||'Drop on a highlighted space'
 }
 function scroll(){
   const d=dragging
   if(!d?.ghost)return
   const bounds=timeline.getBoundingClientRect()
   if(!d.over?.el.matches('.drop-shortcut')&&d.cy>bounds.top&&d.cy<bounds.bottom){
     const speed=d.cx<34?-11:d.cx>innerWidth-34?11:0
     if(speed)timeline.scrollLeft+=speed
   }
   const dy=d.cy<36?-10:d.cy>innerHeight-35?10:0
   if(dy)window.scrollBy(0,dy)
   aim(d)
   d.raf=requestAnimationFrame(scroll)
 }
 function move(event){
   const d=dragging
   if(!d||event.pointerId!==d.pointer)return
   const dx=event.clientX-d.x,dy=event.clientY-d.y
   if(!event.buttons){cancel();return}
   if(!d.ghost&&Math.hypot(dx,dy)<7)return
   clearTimeout(d.hold)
   if(!d.source.hasPointerCapture(d.pointer)){
     try{d.source.setPointerCapture(d.pointer)}catch{cancel();return}
   }
   if(d.source.dataset.hand&&d.touch&&!d.ghost&&(d.swiping||Math.abs(dx)>1.7*Math.abs(dy))&&hand.scrollWidth>hand.clientWidth){
     d.swiping=true;hand.scrollLeft=d.scroll-dx;skipClick=performance.now()+350;return
   }
   if(!d.ghost)lift(d)
   d.cx=event.clientX;d.cy=event.clientY
   // Leave the drop point exposed, especially on small unit cards.
   d.ghost.style.transform='translate3d('+(d.cx-d.w*.5)+'px,'+(d.cy-d.w*(d.touch?1.48:1.06))+'px,0) rotate('+Math.max(-6,Math.min(6,dx*.021))+'deg)'
   aim(d)
 }
 function cancel(returnCard=false){
   const d=dragging
   if(!d)return
   dragging=null
   clearTimeout(d.hold)
   if(d.raf)cancelAnimationFrame(d.raf)
   if(d.source.hasPointerCapture(d.pointer))d.source.releasePointerCapture(d.pointer)
   if(!d.ghost)return
   skipClick=performance.now()+350
   document.body.classList.remove('holding')
   d.rail?.remove()
   d.source.classList.remove('lifted')
   for(const el of d.map.keys()){
     el.classList.remove('legal','under')
     delete el.dataset.drop
     delete el.dataset.note
   }
   d.msg.textContent=d.saved
   if(!returnCard||!motion()){d.ghost.remove();return}
   const a=d.ghost.getBoundingClientRect(),b=d.source.getBoundingClientRect()
   const animation=d.ghost.animate([{transform:d.ghost.style.transform},{transform:'translate('+(b.x+(b.width-a.width)/2)+'px,'+(b.y+(b.height-a.height)/2)+'px) scale(.8)',opacity:.4}],{duration:165,easing:'ease-out'})
   animation.onfinish=animation.oncancel=()=>d.ghost.remove()
 }
 function release(event){
   const d=dragging
   if(!d||event.pointerId!==d.pointer)return
   if(!d.ghost){if(d.swiping)skipClick=performance.now()+350;cancel();return}
   d.cx=event.clientX;d.cy=event.clientY
   aim(d)
   const target=d.over
   cancel(!target)
   if(!target||!acting())return
   if(d.source.dataset.hand)onRelease({id:+d.source.dataset.hand,x:d.cx,y:d.cy,serial:view.serial})
   target.action()
 }
 function intercept(event){
   if(!acting()||event.target.closest('.queue-film'))return
   if(event.detail&&performance.now()<skipClick){
     event.preventDefault();event.stopImmediatePropagation();skipClick=0;return
   }
   const target=event.target.closest('.targetable')
   if(direct.has(target)){
     event.preventDefault();event.stopImmediatePropagation()
     direct.get(target)()
     return
   }
   if(turn&&held&&(held.contains(event.target)||!event.target.closest('button'))){
     event.preventDefault();event.stopImmediatePropagation()
     reset()
     return
   }
   if(!order)return
   const seq=event.target.closest('.reordering')
   if(!seq)return
   event.preventDefault();event.stopImmediatePropagation()
   if(held&&held!==seq){
     const r=routes.get(held).find(r=>r.el===seq)
     clearMarks();r.action()
   }else if(held)clearMarks()
   else{
     held=seq;held.classList.add('picked')
     for(const r of routes.get(seq))mark(r.el,null,()=>{clearMarks();r.action()})
   }
 }
 function escape(){
   if(dragging)cancel(true)
   else if(held){if(turn)reset();else clearMarks()}
 }
 table.addEventListener('click',intercept,true)
 table.addEventListener('pointerdown',start)
 // The table element stays mounted during the gesture. Rebuilding the
 // board retires its listeners and all drafts, including on reconnect.
 if(turn){
   setupTurn()
   table.addEventListener('contextmenu',inspectEvent)
   table.addEventListener('keydown',e=>{
     if(e.key.toLowerCase()==='i'&&!e.altKey&&!e.metaKey&&!e.ctrlKey)inspectEvent(e)
   })
 }
 else setupChoice()
 return {
   served,move,release,cancel,escape,order,
   get busy(){return !!dragging},
   lost(event){if(dragging?.pointer===event.pointerId)cancel(true)},
   tapStock,tapPiece,
   tapHand:id=>turn&&cardActions(id)
 }
}
