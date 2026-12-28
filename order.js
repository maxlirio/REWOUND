import {drawCel} from './cels.js?v=1'
import {lead,shadow} from './cast.js?v=3'

// Let the gesture settle on the opening pulse, stay extended through
// the drift, then relax. Lin begins with her empty hand already raised.
const poses={
 c1:[0,1,2,3,5,6,7,8,9,10,11,11,10,9,8,7,6,5],
 c2:[0,1,2,3,5,6,6,7,7,7,7,7,7,6,6,5,3,2],
 c3:[6,6,8,9,10,11,13,14,15,15,15,15,14,13,11,10,9,8],
 c4:[0,1,3,9,10,11,12,14,14,14,14,14,14,12,11,10,9,9],
 c5:[0,1,2,3,5,6,7,8,9,11,15,15,11,9,8,7,6,5],
 c6:[0,1,2,4,5,7,8,9,9,9,9,9,9,8,7,5,4,2]
}

// Soren's transparent sheet cuts the reaching arm and cloak out of the
// later poses. Use the original uncropped paintings for those exposures.
// Contours in 416 × 234 registration coordinates follow the hood, glove,
// windswept cloak and boots. Leave the gap between his legs open.
const soren={
 9:[
   [130,42,131,36,138,26,129,24,123,19,132,10,154,1,174,3,182,7,184,13,181,29,183,39,202,42,204,49],
   [226,45,240,46,241,43,257,46,259,50,256,60,247,62,235,75,212,87,222,74,203,82],
   [45,181,57,160,49,159,37,181,35,173,25,193,23,176,37,157,57,132,28,145,36,133,10,146,15,135,33,114,12,122,19,114,3,117,16,107,52,95,46,93,75,88]
 ],
 10:[
   [134,42,133,36,141,26,128,22,126,18,131,12,153,1,176,4,185,6,188,14,185,28,188,40,198,42,200,46,209,46,211,50],
   [226,49,238,47,254,50,270,51,273,54,271,64,268,66,248,71,232,81,214,89,225,78,207,82],
   [45,177,47,170,32,184,40,164,25,183,33,161,62,125,38,140,39,135,12,148,27,127,5,138,17,121,45,100,19,105,26,101,3,105,21,97,30,96,12,99,43,86,72,93]
 ],
 11:[
   [135,42,135,37,142,26,136,25,127,19,132,12,149,4,156,1,174,3,188,7,190,16,187,28,190,41,210,46,214,51],
   [232,49,240,47,254,49,278,49,279,61,275,63,268,64,254,75,235,82,230,81,233,75,214,78,201,84],
   [48,175,51,158,36,181,38,170,35,182,23,192,40,155,52,132,28,150,30,143,11,153,30,131,16,138,23,126,6,134,18,118,47,98,56,95,40,91,24,92,7,101,20,88,43,81,64,84,87,91]
 ],
 12:[
   [137,43,135,36,143,27,135,23,129,18,132,13,148,5,159,1,180,4,188,8,190,13,187,29,189,41,207,45,211,49],
   [226,48,239,45,241,46,242,45,272,46,280,46,281,57,276,60,269,61,257,70,229,83,233,74,212,80,201,85],
   [45,181,54,161,43,175,44,169,31,187,39,160,62,127,40,148,46,132,20,143,19,141,34,129,9,142,29,115,7,127,23,109,51,90,34,89,15,96,19,93,5,101,12,90,34,80,55,81,69,86,98,90]
 ],
 14:[
   [137,42,136,36,144,25,136,23,130,19,132,13,146,6,163,1,179,4,188,8,190,15,187,28,190,40,209,44,213,49],
   [234,45,242,41,246,44,280,42,283,46,283,54,280,58,278,56,270,60,254,72,232,82,240,73,219,79,201,84],
   [53,170,43,181,46,171,42,173,59,135,48,141,36,140,19,153,26,140,13,147,12,143,22,135,10,144,33,119,15,122,23,109,3,119,15,104,1,104,15,100,31,93,27,96,53,94,67,95,88,93]
 ]
}
// Ease corners without losing the small spaces between fingers.
function outline(c,points){
 const n=points.length
 c.moveTo((points[0]+points[n-2])/2,(points[1]+points[n-1])/2)
 for(let i=0;i<n;i+=2){
   const x=points[i],y=points[i+1]
   const next=(i+2)%n,prev=(i+n-2)%n
   c.lineTo(.81*x+.19*points[prev],.81*y+.19*points[prev+1])
   c.quadraticCurveTo(x,y,.81*x+.19*points[next],.81*y+.19*points[next+1])
 }
 c.closePath()
}
// Keep the same leather glove through the extension. The original
// fourth downward reach has a relaxed hand with a distinct thumb.
// Register it at the brass cuff and turn it as the wrist straightens.
const wrists={
 9:[256,54,-.62],10:[270,58,-1.00],11:[277,55,-1.26],
 12:[279,52,-1.40],14:[281,49,-1.56]
}
function glove(c,img,pose){
 const [x,y,angle]=wrists[pose]
 c.save()
 c.translate(x,y)
 c.rotate(angle)
 c.scale(-.96,.91)
 c.translate(-234,-100)
 c.beginPath()
 outline(c,[226,101,230,98,235,97,240,99,242,103,
   242,117,241,120,239,121,239,123,236,127,232,130,230,130,
   231,128,227,131,225,131,225,129,227,126,225,127,224,126,
   225,124,229,120,230,115,227,112,223,116,220,117,219,116,
   221,112,225,108])
 c.clip()
 c.scale(.325,.325)
 drawCel(c,img,4,'order-c4')
 c.restore()
}
function reach(c,img,pose,x,y,w,h){
 const [hood,arm,tail]=soren[pose]
 const tuft=pose===14?[62,85,55,84,81,75,52,70,31,71,1,79,9,73,31,62,55,56,90,59,80,52,55,45,47,44,33,43,11,47,44,37,58,41,83,50,102,61,112,61,109,50,112,46,101,33,92,31,111,30,123,33]
   :pose<=10?[78,73,85,70,73,68,63,64,94,61,76,53,61,48,75,49,92,56,110,55,103,47,109,45,95,31,115,38]
   :[63,75,80,70,45,65,19,74,48,57,74,52,45,45,75,49,87,54,113,60,105,45,115,47,96,30,114,35]
 c.save()
 c.translate(x,y)
 c.scale(w/416,h/234)
 c.save()
 c.beginPath()
 outline(c,[...hood,...arm,189,87,181,97,169,109,159,122,179,116,199,113,208,117,214,125,
   212,138,207,148,200,164,189,176,190,181,199,188,211,189,214,191,215,196,213,198,
   201,200,166,198,168,186,161,186,157,191,151,198,138,202,126,201,110,199,98,195,89,189,84,184,79,193,70,196,56,194,45,196,
   ...tail,...tuft])
 outline(c,[162,180,170,168,173,164,167,184,162,183])
 c.clip('evenodd')
 c.scale(.325,.325)
 drawCel(c,img,pose,'order-c4')
 c.restore()
 glove(c,img,pose)
 c.restore()
}
export function paintOrder(c,m,source,j,x=0,y=0,w=1280,h=720){
 const order=poses[source]
 const pose=order[Math.min(order.length-1,j)]
 // His kneeling silhouette ends about 16 source pixels above the others.
 if(source==='c4')y+=h*16/234
 if(source==='c4'&&(pose===1||pose===3)){
   // Keep the near hand resting on the knee, trim the blue streaks
   // around the far glove before it reaches out.
   c.save()
   c.translate(x,y)
   c.scale(w/416,h/234)
   c.beginPath()
   if(pose===1)outline(c,[0,0,300,0,300,150,261,170,262,177,261,178,259,173,
     260,181,258,182,256,174,257,183,255,184,253,175,253,181,251,182,250,174,
     247,168,245,169,244,174,242,174,240,161,234,161,226,196,303,230,0,230])
   else outline(c,[0,0,225,0,252,110,241,119,241,134,239,135,238,128,237,138,235,139,
     234,127,233,140,231,140,230,127,228,137,226,136,227,126,225,126,222,132,
     220,131,221,119,217,117,214,123,216,180,240,225,0,225])
   outline(c,pose===1?[163,119,179,103,187,110]:[159,120,176,95,206,110])
   c.clip('evenodd')
   lead(c,m,pose,0,0,416,234)
   c.restore()
 }else if(source==='c4'&&soren[pose])reach(c,m.gesture,pose,x,y,w,h)
 else lead(c,m,pose,x,y,w,h)
}

// The old cutout was braced on a missing ship's bow. Set the far boot
// one pace forward under his hip and keep this planted leg independent
// of the moving folds of his coat. Measurements are in 416×234 cells.
function plant(c,atlas,pose){
 shadow(c,154,208,35)
 shadow(c,231,212,37)
 // Reuse the boot and trouser folds from pose 6. Keep
 // the joints hidden under the two leather boot cuffs.
 const leg=(path,a,b,d,e,tx,ty)=>{
   c.save()
   c.transform(a,b,d,e,tx,ty)
   c.beginPath()
   outline(c,path)
   c.clip()
   c.drawImage(atlas,832,234,416,234,0,0,416,234)
   c.restore()
 }
 leg([185,97,208,94,210,111,217,132,221,141,223,154,203,155,199,144,191,128,186,111],
     -1.11,0,-.22,1.04,423,-3)
 leg([206,153,208,145,222,146,226,154,231,167,240,186,251,220,208,218,208,196,214,182,208,170],
     -1.02,-.08,.22,1,340,13)
 leg([207,156,209,150,217,151,225,151,226,160,238,181,244,217,206,219,207,192,216,182,210,170],
     -1.08,-.08,.53,1,368,17)
 c.beginPath()
 outline(c,[0,0,415,0,415,233,251,233,251,166,231,152,216,153,203,156,186,148,180,126,181,105,173,103,163,98,171,89,141,86,0,90])
 c.clip()
 c.drawImage(atlas,416*(pose%4),234*(pose>>2),416,234,0,0,416,234)
}
// Raise the same closed glove and linked brass watch with the sleeve.
// The grip follows the cuff and stays above the watch for the whole cast.
const cuffs={
  0:[232,31,.04],1:[233,57,.18],2:[231,68,.15],3:[234,72,.09],
  5:[241,61,.18],6:[246,55,.32],7:[250,55,.43],8:[251,56,.5],9:[253,58,.52],11:[255,58,.54],15:[255,58,.54]
}
function pendant(c,atlas,hand,pose){
 const [x,y,swing]=cuffs[pose]
 c.save()
 c.beginPath()
 // Pose 6 contains a loose duplicate stroke under the scarf.
 const tail=pose===6?[0,98,112,97,111,81,27,78,0,92]:[]
 outline(c,[0,0,x-4,0,x-4,y-6,x+2,y+1,x+1,y+6,x-4,y+12,x-2,y+55,x+9,170,416,170,416,234,0,234,...tail])
 c.clip()
 c.drawImage(atlas,416*(pose%4),234*(pose>>2),416,234,0,0,416,234)
 c.restore()
 // Register the free sleeve and glove beneath the scarf in exposures
 // where the source omits them. Its lowered wrist follows the shoulder.
 if(pose===2||pose>=7){
   c.save()
   const dx=pose===2?-3:pose===7?-4:-7
   c.translate(dx,pose===2?3:-2)
   c.beginPath()
   const seam=pose===2?[151,98,165,88,181,79,175,98,172,113]:
     pose===7?[151,99,169,92,176,91,172,104,172,112]:
     pose===8?[153,107,170,98,178,93,172,110,171,116]:
     [146,110,161,105,168,104,176,100,174,110,172,115]
   outline(c,[138,117,...seam,177,129,174,139,164,144,137,131])
   c.clip()
   c.drawImage(atlas,416,234,416,234,0,0,416,234)
   c.restore()
 }
 c.translate(x,y)
 c.rotate(swing)
 c.scale(.81,.81)
 c.translate(-235,-92)
 c.beginPath()
 outline(c,[221,90,235,77,295,77,295,151,244,152,242,118,245,101,238,101,233,99,225,98])
 c.clip()
 c.drawImage(hand,1248,0,416,234,0,0,416,234)
}

const corrected=new WeakMap()
export function prepareOrder({source},images,surface){
 if(!surface||!['c2','c5'].includes(source))return
 const atlas=images.lead
 if(!corrected.has(atlas)){
   const sheet=surface(atlas.width,atlas.height),c=sheet.getContext('2d')
   for(const pose of new Set(poses[source])){
     c.save()
     c.translate(416*(pose%4),234*(pose>>2))
     if(source==='c2')plant(c,atlas,pose)
     else pendant(c,atlas,images.pendant,pose)
     c.restore()
   }
   corrected.set(atlas,sheet)
 }
 images.lead=corrected.get(atlas)
}
