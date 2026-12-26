// Preferences and room tickets are optional in private or embedded browsers.
// Keep changes for this page even if the browser refuses a read or write.
export function storage(name){
 const memory=new Map()
 return {
   get(key){
     if(memory.has(key))return memory.get(key)
     try{return window[name].getItem(key)}catch{return null}
   },
   set(key,value){
     memory.set(key,value)
     try{
       const store=window[name]
       if(value===null)store.removeItem(key)
       else store.setItem(key,value)
     }catch{}
   }
 }
}
