import {tile,article} from './cast.js?v=1'

// Every glass plate carries only the subject's pigment, misaligned facets
// and the painted splinters. The last cell is clear. No scenery is sampled
// to draw, stretch or translate any shard.
export function exposureIndex(phase,returns=false){
 if(phase<0)return 0
 if(returns){
   const poses=[1,2,4,7,4,2,0]
   return poses[Math.min(6,Math.floor(phase*7))]
 }
 return Math.min(7,1+Math.floor(phase*7.5))
}
function paintFracture(c,m,actor,n,x,y,w,h){
 if(n<7)tile(c,article(m,'glass-',actor),3,3,n,x,y,w,h)
}
export function rupture(c,m,actor,phase,x=0,y=0,w=1280,h=720){
 paintFracture(c,m,actor,exposureIndex(phase,actor.result==='queue'),x,y,w,h)
}
// Keep one silhouette in place. The first crack lands on the opening pulse
// at 0.8 s. The split follows the glass cue and leaves the same set empty.
const solo=[0,0,0,0,1,1,1,1,1,2,3,4,4,5,6,6]
export function selfRupture(c,m,actor,frame){
 paintFracture(c,m,actor,solo[frame]??7,0,0,1280,720)
}
