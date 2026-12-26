// Keep native button clicks (including keyboard and assistive activation).
// Some embedded browsers deliver a press and release but swallow the click.
export function installControls(root,dialog,activate){
 let press=null
 const button=node=>node?.closest?.('button:not(:disabled)')
 const valid=b=>b?.isConnected&&!b.disabled&&(dialog.open?dialog:root).contains(b)
 function clear(){
   if(press)clearTimeout(press.timer)
   press=null
 }
 function cancel(){
   if(!press?.handled)clear()
 }
 window.addEventListener('pointerdown',e=>{
   clear()
   const b=button(e.target)
   if(e.isPrimary&&e.button===0&&valid(b)){
     press={b,id:e.pointerId,x:e.clientX,y:e.clientY}
   }
 },true)
 window.addEventListener('pointerup',e=>{
   const p=press
   if(!p||p.id!==e.pointerId||p.handled)return
   if(!valid(p.b)||button(document.elementFromPoint(e.clientX,e.clientY))!==p.b)return clear()
   // Give the normal click priority. Recheck the target in case the board
   // changed, an overlay opened or a touch began scrolling in the meantime.
   p.timer=setTimeout(()=>{
     if(p!==press)return
     if(!valid(p.b)||button(document.elementFromPoint(e.clientX,e.clientY))!==p.b)return clear()
     p.handled=true
     p.b.click()
   },100)
 },true)
 window.addEventListener('pointermove',e=>{
   if(press&&e.pointerId===press.id&&e.buttons&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>=7)cancel()
 },true)
 window.addEventListener('blur',cancel)
 for(const type of ['pagehide','pointercancel','scroll','keydown','contextmenu']){
   window.addEventListener(type,cancel,true)
 }
 // A delayed compatibility click must not activate the next screen.
 window.addEventListener('click',e=>{
   if(!e.detail)return
   if(press?.handled){e.preventDefault();e.stopImmediatePropagation()}
   clear()
 },true)
 function click(e){
   const b=button(e.target)
   if(valid(b)&&b.type==='button')activate(b)
 }
 root.addEventListener('click',click)
 dialog.addEventListener('click',click)
}
