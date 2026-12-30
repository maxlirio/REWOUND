import {file} from './cast.js?v=4'
import {phaseAway} from './rupture.js?v=12'

// The aircraft is a single full-frame painting with its wheels up. Keep
// the land far below it, including when a shared spell has several targets.
export function loadFlight(files,sky=true){
 files.airborne=file('airborne')
 if(sky)files.sky=file('sky')
}
export function sky(c,m){
 c.drawImage(m.sky,0,0,1280,720)
}
export function flight(c,m,x,y,w,left=false){
 c.save()
 if(left){c.translate(2*x,0);c.scale(-1,1)}
 c.drawImage(m.airborne,x-w/2,y-w*9/32,w,w*9/16)
 c.restore()
}

// One clock for the moving plane and its wash. At contact the fuselage
// crosses (640, 353), the same point where the painted Lance lands.
// In tall split screens both the approach and the wings fit the lane.
export function flyby(c,m,target,t,at,end,visibleWidth=1280){
 sky(c,m)
 const s=t-at
 const scale=Math.min(1,visibleWidth/1024)
 const x=640+scale*s*146,y=353-scale*s*51
 const w=scale*(824+s*80)
 phaseAway(c,m,target,s/(end-at),x-w/2,y-w*9/32,w,w*9/16)
}
