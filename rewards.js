import {shards} from './shards.js?v=1'

// One entry per scenario. Two games finishing in separate tabs cannot
// overwrite one another. Only the equipped key is shared with another player.
export function collection(store){
 const key=id=>'rwShard.'+id
 const owns=id=>Object.hasOwn(shards,id)&&store.get(key(id))==='1'
 return {
   owns,
   count:()=>Object.keys(shards).filter(owns).length,
   award({mode,win},seat){
     if((seat!==0&&seat!==1)||win!==seat||!Object.hasOwn(shards,mode)||owns(mode))return false
     store.set(key(mode),'1')
     return true
   }
 }
}
