// Sheets are consecutive paintings in reading order. Use the audio clock,
// not a timer that accumulates drift if a frame decodes slowly.
export const fps=5
export const exposureAt=t=>Math.max(0,Math.floor(t*fps+1e-6))
export const roll=k=>'films/story/run-'+k+'.webp'
const offsets={d13:[24,0]}
export function drawCel(c,img,index,key){
 const w=img.width/4,h=img.height/4
 const [ox,oy]=offsets[key]||[0,0]
 // Use one fixed aperture across all frames, including the end of a row.
 const cut=Math.min(w-Math.abs(ox),h*16/9-Math.abs(oy)*16/9)*(img.width>3200?.998:key==='sandglass'?.86:.962)
 const u=(index%4+.5)*w+ox*.5,v=(Math.floor(index/4)+.5)*h+oy*.5
 c.drawImage(img,u-cut/2,v-cut*9/32,cut,cut*9/16,0,0,1280,720)
}
// Short lead-ins still reach the last pose. The long versions hold the
// final exposure until the media track ends.
export function rollAt(c,img,t,duration=3.2,key,first=0,length=16){
 const ticks=Math.max(2,Math.min(length,Math.ceil(duration*fps-1e-6)))
 const at=Math.min(ticks-1,exposureAt(t))
 drawCel(c,img,first+Math.round((length-1)*at/(ticks-1)),key)
}


