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
export function rupture(c,m,actor,phase,x=0,y=0,w=1280,h=720){
 const n=exposureIndex(phase,actor.result==='queue')
 if(n<7)tile(c,article(m,'glass-',actor),3,3,n,x,y,w,h)
}
