// A draft belongs to one open dialog. Only Confirm submits card IDs to the host.
export function arrangeQueue(dialog,commit){
 const list=dialog.querySelector('.order-list')
 const original=[...list.children]
 const status=dialog.querySelector('.order-status')
 const reset=dialog.querySelector('.order-reset'),confirm=dialog.querySelector('.order-confirm')
 const cards=()=>[...list.children]
 const changed=()=>original.some((card,i)=>card!==list.children[i])
 let drag,scrollFrame
 function label(moved){
   cards().forEach((el,i)=>el.firstElementChild.textContent=i?'#'+(i+1):'1 · Top')
   reset.disabled=!changed()
   status.textContent=moved?moved.lastElementChild.textContent+' moved to position '+(cards().indexOf(moved)+1):''
 }
 function move(el,from,to){
   if(from===to)return
   const next=cards()
   next.splice(from,1)
   next.splice(to,0,el)
   list.insertBefore(el,next[to+1]||null)
   label(el)
 }
 list.onkeydown=e=>{
   if(drag||!e.target.matches('.order-card'))return
   const from=cards().indexOf(e.target),last=list.children.length-1
   const to={ArrowLeft:Math.max(0,from-1),ArrowRight:Math.min(last,from+1),Home:0,End:last}[e.key]
   if(!Number.isInteger(to))return
   e.preventDefault()
   move(e.target,from,to)
   e.target.focus()
 }
 function update(){
   const {el,x,y,from,step,startX,startY,scroll}=drag
   const dx=x-startX+list.scrollLeft-scroll,dy=y-startY
   if(!drag.active&&Math.hypot(dx,dy)<6)return
   drag.active=true
   el.classList.add('lifted')
   el.style.transform='translate('+dx+'px,'+dy+'px)'
   const rect=list.getBoundingClientRect()
   const inside=x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom
   const to=inside?Math.max(0,Math.min(original.length-1,from+Math.round(dx/step))):from
   if(to!==drag.to){
     drag.to=to
     cards().forEach((other,i)=>{
       if(other===el)return
       const offset=i<from&&i>=to?step:i>from&&i<=to?-step:0
       other.style.transform=offset?'translateX('+offset+'px)':''
     })
   }
   // Longer Queues can extend beyond a phone's viewport.
   const speed=inside&&list.scrollWidth>list.clientWidth?(x<rect.left+28?-8:x>rect.right-28?8:0):0
   cancelAnimationFrame(scrollFrame)
   if(speed)scrollFrame=requestAnimationFrame(()=>{
     const before=list.scrollLeft
     list.scrollLeft+=speed
     if(drag&&before!==list.scrollLeft)update()
   })
 }
 function finish(drop){
   if(!drag)return
   const {el,from,to,id}=drag
   drag=null
   cancelAnimationFrame(scrollFrame)
   if(list.hasPointerCapture(id))list.releasePointerCapture(id)
   if(drop)move(el,from,to)
   el.classList.remove('lifted')
   for(const item of original)item.style.transform=''
 }
 list.onpointerdown=e=>{
   const el=e.target.closest('.order-card')
   if(!el||drag||e.button!==0||!e.isPrimary)return
   const [first,second]=cards()
   const step=second.getBoundingClientRect().left-first.getBoundingClientRect().left
   const from=cards().indexOf(el)
   drag={el,id:e.pointerId,from,to:from,step,startX:e.clientX,startY:e.clientY,scroll:list.scrollLeft}
   list.setPointerCapture(e.pointerId)
 }
 list.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   drag.x=e.clientX;drag.y=e.clientY;update()
 }
 list.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
   list.onpointermove(e)
   finish(true)
 }
 list.onpointercancel=list.onlostpointercapture=e=>{if(drag?.id===e.pointerId)finish(false)}
 const cancel=()=>finish(false)
 window.addEventListener('blur',cancel)
 dialog.addEventListener('close',()=>{
   window.removeEventListener('blur',cancel)
   cancel()
 },{once:true})
 reset.onclick=()=>{finish(false);list.replaceChildren(...original);list.scrollLeft=0;label()}
 confirm.onclick=()=>{if(!drag&&dialog.open)commit(cards().map(el=>Number(el.dataset.id)))}
 label()
}
