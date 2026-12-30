// Freeze the actual actor in midstride. Each move sheet holds two runs of
// eight paintings. The chosen pose, field centre and aperture follow the
// motion (the fighter climbs, the gun trails behind, etc.).
import {exposureAt} from './cels.js?v=1'


// Last moving cel, horizontal centre, vertical centre, width, height.
// Measured in the 224 × 126 registration proof.
const marks={
 d1:[6,114,64,151,143],d2:[5,117,68,149,145],d5:[6,114,64,147,142],d6:[7,119,64,147,140],
 d7:[6,116,70,171,153],d9:[5,115,68,154,151],d11:[6,117,69,165,153],d12:[5,115,67,171,152],
 d13:[5,122,71,165,157],d15:[7,114,64,150,146],d18:[6,94,63,146,140],d20:[5,96,63,147,140],
 f3:[6,132,69,155,154],f6:[5,120,72,162,166],f9:[6,125,70,156,157],f7:[6,129,70,156,158],
 s1:[6,112,64,158,151],s5:[6,112,98,117,67],s7:[6,112,64,158,151],
 r1:[5,160,71,164,158],r4:[6,154,69,152,154],r5:[6,145,69,149,154],r7:[6,132,71,158,157],
 r9:[5,111,73,166,164],p1:[5,127,72,186,165],p3:[6,124,71,163,158],p5:[5,118,72,160,158],
 p9:[6,117,72,190,165],luther:[5,119,72,175,164],pope:[5,119,71,178,157],
 c1:[6,117,66,158,148],c2:[6,118,66,155,145],c3:[5,112,65,146,142],
 c4:[6,109,67,151,150],c5:[6,112,65,152,143],c6:[5,107,65,147,146],
 infantry:[6,116,69,159,157],engineer:[5,131,70,163,155],paratrooper:[6,109,68,132,133],
 revolutionary:[5,123,70,171,157],armor:[6,132,66,183,119],
 artillery:[6,99,65,207,141],fighter:[5,112,61,160,117]
}
// Align the hand-painted rims. The upper glint meets the audio at 1.4 s.
const cx=[161,473,787,1100],cy=[157,469,782,1096]
const orbit=[-1,0,1,2,4,6,8,9,10,11,12,13,14,15,15,15,15]
const light=[0,0,.04,.11,.2,.32,.49,1,.75,.59,.56,.54,.52,.5,.5,.5,.5]

export function paintStasis(c,m,k,t,paintActor){
 const i=Math.min(16,exposureAt(t))
 const [stop,x,y,w,h]=k?.startsWith('b')?[6,112,63,146,152]:k?marks[k]:[0,112,61,118,118]
 paintActor(c,m,k,Math.min(i,stop))
 if(!i)return

 c.save()
 // Hold the environment and actor on the very same exposure while the
 // light curls up from the ground, closes and settles into clear glass.
 c.scale(1280/224,720/126)
 const a=light[i]
 c.globalCompositeOperation='multiply'
 c.globalAlpha=a*.67
 c.fillStyle='#244462';c.fillRect(0,0,224,126)
 c.translate(x,y);c.scale(w/260,h/260)
 c.globalCompositeOperation='screen'
 c.globalAlpha=a
 const glow=c.createRadialGradient(0,0,0,0,0,156)
 glow.addColorStop(0,'#103f58')
 glow.addColorStop(.62,'#1d526e')
 glow.addColorStop(.8,'#69b9d0')
 glow.addColorStop(.84,'#b3edff')
 glow.addColorStop(.88,'#326e8b')
 glow.addColorStop(1,'#16324900')
 c.fillStyle=glow;c.fillRect(-156,-156,312,312)
 const j=orbit[i]
 const u=cx[j%4],v=cy[j>>2]
 const paint=()=>c.drawImage(m.orbit,u-153,v-153,306,306,-153,-153,306,306)
 c.globalAlpha=1;paint()
 c.globalAlpha=.7;paint()
 c.restore()
}
