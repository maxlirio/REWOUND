import {cards as C} from './cards.js?v=6';
import {shards} from './shards.js?v=3';
export const eras=['I','II','III','IV','V'], nums=[0,1,2,3,4], sides=[0,1];
export const scenarios={
 f:['The French Revolution','1789 – 1794','Control Robespierre and erase him with Fall of Robespierre in the same Era.','f2'],
 r:['The Ides of March','44 BC','Protectors must purge three Historical Assassins. The Republic needs two in Era V when it Secures The Ides of March.','r5'],
 w:['World War II','1940 – 1945','Capture and hold four of the five Battlefields at once. Send your Commander to retake lost ground.','w9'],
 p:['The Protestant Reformation','1415 – 1555','Hold a token majority in at least three Eras when Peace of Augsburg resolves.','p1'],
 s:['The Shard of Time Travel','The future','When Going Public is Secured while Era V is current, the player with fewer purged Revisionists wins. Initiative breaks a tie.','s8'],
 b:['The Black Death','1347 – 1351','The Nihilist wins when six Historical units are purged. The Preservationist wins with Initiative during cleanup in Era V.','b5']
};
export const pool=Array.from({length:20},(_,i)=>'d'+(i+1)), chiefs=pool.slice(0,6).map(k=>k.replace('d','c')), starter=[2,3,4,6,7,8,9,13,14,19].map(i=>'d'+i);
export const blackChiefs=['bn','bp'], blackDeck=chief=>blackChiefs.includes(chief)?nums.map(n=>chief+(n+1)):[];
export const isCitizen=x=>/^b([1-9]|10)$/.test(x.k);
const deckCard=x=>pool.includes(x.k)||/^b[np][1-5]$/.test(x.k)
export const era=e=>'Era '+eras[e], unit=x=>C[x.k].p!==null, cmd=x=>chiefs.includes(x.k)||blackChiefs.includes(x.k), rev=x=>cmd(x)||deckCard(x)&&unit(x), historic=x=>!x.temporary&&!cmd(x)&&!deckCard(x)&&!['pam','bull'].includes(x.k), assassin=x=>C[x.k].t==='Historical Assassin', field=x=>C[x.k].t==='Battlefield', fixed=x=>field(x)||['p10','r10'].includes(x.k), token=x=>['revolutionary','infantry','armor','fighter','engineer','artillery','paratrooper','funding'].includes(x.k);
const repeatable=x=>x.k==='d11'||x.k==='d15';
const name=x=>C[x.k].n, adj=e=>nums.filter(i=>Math.abs(e-i)===1), rm=(a,x)=>{let i=a.indexOf(x);if(i>=0)a.splice(i,1)}, total=a=>a.reduce((s,v)=>s+v,0);
export function validSet(c,mode){
 const count=mode==='b'?5:10
 return !!c&&typeof c==='object'&&!Array.isArray(c)&&(mode==='b'?blackChiefs:chiefs).includes(c.chief)&&
   (c.shard==null||typeof c.shard==='string'&&Object.hasOwn(shards,c.shard))&&
   (mode==='s'&&c.rewind==null||Number.isInteger(c.rewind)&&c.rewind>=1&&c.rewind<=4)&&
   Array.isArray(c.picks)&&c.picks.length===count&&new Set(c.picks).size===count&&c.picks.every(k=>pool.includes(k))
}
export function game(mode,players,side,init,seed,{paced=false}={}){
 if(!Object.hasOwn(scenarios,mode)||!players.every(p=>validSet(p,mode))||players[0].chief===players[1].chief)throw Error('Invalid setup');
 if(mode==='b'&&players[side]?.chief!=='bn')throw Error('Invalid Black Death sides')
 // Alternate only completed shots. Keep the shuffle RNG independent of cinematics.
 let fromRight=!!(seed&1)
 let uid=0,make=(k,o=null)=>({k,o,id:++uid}),rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const P=players.map(({name,chief,picks,rewind},i)=>({name,chief:make(chief,i),hand:[],deck:shuffle([...picks.map(k=>make(k,i)),...blackDeck(chief).map(k=>make(k,i)),...mode==='p'?[make(i===side?'luther':'pope')]:[]]),discard:[],rew:mode==='s'?[]:[rewind]}));
 for(const i of sides)if(players[i].shard)Object.assign(P[i],{shard:players[i].shard,shardUsed:false})
 const E=nums.map(i=>({q:[make(mode+(i*2+1)),make(mode+(i*2+2))],rows:[],flags:[0,0],hold:null}));

 const g={mode,side,P,E,stats:sides.map(()=>({play:0,secure:0,rewind:0,action:0})),init,cur:0,round:1,phase:'Play',log:[],win:null,reason:'',ban:[],effects:[],reserve:mode==='w'?{infantry:8,armor:2,fighter:2,artillery:2,engineer:2,paratrooper:2}:mode==='f'?{revolutionary:4}:mode==='s'?{funding:15}:{},serial:0};
 const log=s=>{g.log.unshift(s);g.log.length=Math.min(70,g.log.length)},who=i=>P[i].name, all=()=>E.flatMap(b=>b.rows), row=e=>E[e]?.rows||[], here=(e,i)=>row(e).filter(x=>x.i===i), us=(e,i)=>here(e,i).filter(unit), loc=x=>E.findIndex(b=>b.rows.includes(x)), zone=i=>loc(P[i].chief)===-1&&!E.some(b=>b.q.includes(P[i].chief));
 const muted=x=>x.silence>=g.round||historic(x)&&unit(x)&&here(loc(x),1-x.i).some(a=>a.k==='p9'&&!(a.silence>=g.round));
 const val=x=>{
   const e=loc(x)
   if(x.zero===g.round||x.silence>=g.round)return 0
   if(mode==='b'&&isCitizen(x)){
     if(here(e,1-x.i).some(a=>a.k==='bn1'&&!muted(a)))return 0
     if(x.k==='b3'&&here(e,x.i).filter(isCitizen).length===1)return C[x.k].p+1
   }
   return (C[x.k].p||0)+(historic(x)&&unit(x)&&E[e]?.flags[x.i]>0&&here(e,x.i).some(b=>b.k==='p8')?1:0)
 };
 const power=(e,i)=>total(us(e,i).map(val))+here(e-1,i).filter(x=>['f1','r2'].includes(x.k)).length+2*here(e,i).filter(x=>x.bonus>=g.round).length;
 const fits=(x,e,i=x.i)=>!!E[e]&&(!rev(x)||here(e,i).filter(a=>rev(a)&&a!==x).length<3);
 const discardable=x=>x.k!=='f7'&&(mode!=='s'||!unit(x))
 const legacy=x=>C[x.k].t==='Legacy'
 // A card already in a starting Queue can be moved by a Queue effect.
 // The Shard objective also prevents Legacies from changing Queues.
 const canChangeQueues=x=>mode!=='s'||!legacy(x)
 const funding=(i,e)=>(e==null?all():row(e)).filter(x=>x.k==='funding'&&x.i===i)
 const purgedBy=i=>g.ban.filter(x=>x.o===i&&rev(x))
 const delayed=new Set()
 // Eames finishes his own play before the Event's reveal and decisions.
 let nextEvent=null
 // A public scene is assembled after the last nested choice, never from
 // the prompt options. Keep private draws and rejected targets out of it.
 let recording=null
 function appendScene(film,primary=g.scene){
   if(!paced)return
   if(!primary){g.scene=film;return}
   let last=primary
   while(last.after)last=last.after
   last.after=film
 }
 const story=(source,e,i)=>({kind:'story',source,i,e,cast:[],moves:[],arrivals:[],losses:[],exchanges:[]})
 function* record(x,e,i,iterator){
   if(!paced||cmd(x)&&mode!=='b'||token(x)){yield* iterator;return}
   const previous=recording
   const film=recording={...story(x.k,e,i),sourceId:x.id}
   const flags=E.map(b=>[...b.flags])
   // An explicit false means the play had no effect. Keep its public
   // accounting for the Queue, and let independent triggers play alone.
   let complete=false,showFilm=true
   try{showFilm=(yield* iterator)!==false;complete=true}
   catch(err){if(err===finished)complete=true;throw err}
   finally{
     recording=previous
     if(complete&&!g.scene){
       if(x.k==='r10'){
         film.cast=us(e,i).filter(assassin).map(publicUnit)
         film.assassinated=g.win===i&&i!==side
       }
       if(mode==='p')film.changes=E.flatMap((b,n)=>sides.flatMap(j=>{
         const amount=b.flags[j]-flags[n][j]
         return amount?[{e:n,i:j,k:j===side?'pam':'bull',amount}]:[]
       }))
       if(previous&&mode==='b'){
         if(showFilm)appendScene(film,previous)
       }else if(showFilm)g.scene=film
       else if(film.after)g.scene=film.after
     }
   }
   return film
 }
 // Only public plays and revealed cards are sent to the other browser.
 function show(kind,x,i,e){
   if(Object.hasOwn(g.stats[i],kind))g.stats[i][kind]++
   if(recording&&['erase','purge'].includes(kind))recording.losses.push({...publicUnit(x),kind})
   // The capsule closes on the whole experiment. Keep the public result
   // without a separate impact between choices or during cleanup.
   if(kind==='purge'&&(recording?.source==='s3'||g.phase==='Cleanup'&&delayed.has(x)))return
   g.effects.push({kind,k:x.k,id:x.id,o:x.o,i,e})
 }
 function draw(i,n){
   const p=P[i],before=p.hand.length
   while(n--){if(!p.deck.length)p.deck=shuffle(p.discard.splice(0));if(p.deck.length)p.hand.push(p.deck.shift())}
   if(mode==='b'&&recording&&p.hand.length>before)(recording.changes??=[]).push({k:'draw',i,amount:p.hand.length-before})
   return p.hand.length>before
 }
 function remove(x,moving=false){
   const from=mode==='s'&&!moving?loc(x):-1
   for(let b of E){
     rm(b.q,x);rm(b.rows,x)
     if(b.rows.length){let min=Math.min(...b.rows.map(a=>a.row));if(min>1)for(let a of b.rows)a.row-=min-1}
   }
   for(let p of P){rm(p.hand,x);rm(p.deck,x);rm(p.discard,x)}
   if(from>=0){
     delayed.delete(x)
     legacyChanged(x,from)
   }
 }
 function place(x,e,i){
   const moving=mode==='s'&&loc(x)>=0
   remove(x,moving);x.i=i;x.row=Math.max(0,...here(e,1-i).map(a=>a.row))+1;row(e).push(x)
   if(mode==='s'&&!moving)legacyChanged(x,e)
 }
 // Project Rewind rewards entering/leaving play, not moving between Eras.
 // Funding is a Legacy too, so exclude the token before dispatching the gain.
 function legacyChanged(x,e){
   if(x.k!=='s2'&&!token(x)&&legacy(x)&&all().some(a=>a.i===x.i&&a.k==='s2'&&!muted(a)))gainFunding(x.i,e)
 }
 function fundingChange(i,e,amount){
   if(!paced)return
   let film=recording
   if(!film){film=story('funding',e,i);appendScene(film)}
   // Iconoclast already shows the erased coin, including when Echo copies it.
   else if(!/^s\d+$/.test(film.source)&&film.mark?.k!=='funding'){
     while(film.after)film=film.after
     if(film.source!=='funding')film=film.after=story('funding',e,i)
   }
   const changes=film.changes??=[]
   const item=changes.find(a=>a.i===i&&a.e===e&&Math.sign(a.amount)===Math.sign(amount))
   if(item)item.amount+=amount
   else changes.push({k:'funding',e,i,amount})
 }
 function gainFunding(i,e){
   if(!g.reserve.funding)return
   g.reserve.funding--
   place(make('funding'),e,i)
   fundingChange(i,e,1)
   log(who(i)+' gains Funding in '+era(e)+'.')
   return true
 }
 function move(x,e,via){
   if(!x||!fits(x,e))return false
   recording?.moves.push({...publicUnit(x),from:loc(x),to:e,via})
   place(x,e,x.i)
   log(name(x)+' moves to '+era(e)+'.')
   return true
 }
 function win(i,reason){
   if(mode==="r")g.cast=(i===side?g.ban:us(4,i)).filter(assassin).map(publicUnit)
   if(mode==="w")g.cast=E.filter(b=>b.hold===i).flatMap(b=>b.q.filter(field)).map(publicUnit)
   if(mode==="p")g.cast=nums.filter(e=>E[e].flags[i]>E[e].flags[1-i]).map(e=>({k:i===side?"pam":"bull",i,e}))
   if(mode==='b')g.cast=(i===side?g.ban:all()).filter(isCitizen).map(publicUnit)
   g.win=i;g.reason=reason;log(reason);throw finished}
 const finished=Symbol();
 // Shard Armor disappears instead of entering the reserve or a player's piles.
 function dismiss(x){
   const e=loc(x)
   if(e<0)return
   show('purge',x,x.i,e)
   remove(x)
   log('The temporary Armor leaves '+era(e)+'.')
 }
 function purge(x){
   if(x.temporary)return dismiss(x)
   const e=loc(x)
   if(e>=0&&unit(x))show('purge',x,x.i,e)
   if(e>=0&&x.k==='funding')fundingChange(x.i,e,-1)
   remove(x)
   if(token(x))g.reserve[x.k]++
   else if(!cmd(x))g.ban.push(x)
   log(name(x)+(token(x)?' returned to the reserve.':cmd(x)?' returned to the Command Zone.':' purged.'))
   if(mode==='r'&&g.ban.filter(assassin).length>=3)win(side,'Three Historical Assassins purged.')
   if(mode==='b'&&isCitizen(x)&&g.ban.filter(isCitizen).length>=6)win(side,'The Nihilist purged six Historical units.')
 }
 function put(x,e,top=false){
   // Scenario setup can start a Legacy in a Queue. Reordering one already
   // there is different from sending a played Legacy back during a Rewind.
   if(legacy(x)&&!E.some(b=>b.q.includes(x)))return
   remove(x)
   const q=E[e].q
   if(top)q.unshift(x)
   else q.splice(q.length-Number(!!q.length&&fixed(q.at(-1))),0,x)
 }
 function* dest(x,i,to='discard',e){
   if(x.temporary)return dismiss(x)
   if(to==='Queue'&&!cmd(x))return put(x,e,true)
   if(to!=='Queue'&&token(x)){
     const back={...opt('Purge token',true,x.k,'',2),drop:{zone:'reserve',i}}
     const keep={...opt('Keep in '+to,false),drop:{zone:to,i}}
     if(yield* ask(i,'Return '+name(x)+' to the reserve?',[back,keep],x.k,{movingId:x.id}))return purge(x)
   }
   remove(x);
   if(cmd(x)){
     // Removal has already put the Commander in its owner's Command Zone.
     if(to==='Queue'&&(yield* yes(x.o,'Rewind '+name(x)+' into '+era(e)+'?','Join Queue','Command Zone',x.k,2,{id:x.id,drop:{zone:'queue',e}})))put(x,e,true)
     return
   }
   if(to==='hand')P[i].hand.push(x);else if(to==='deck')P[i].deck.unshift(x);else P[x.o??i].discard.push(x)
 }
 // A token may change hands or be returned to the supply without
 // refreshing either player's once-per-Era Objective. Rewinds preserve both.
 const claimed=nums.map(()=>[false,false])
 const available=()=>total(E.map(b=>total(b.flags)))<15
 function flag(e,i){
   if(!E[e]||!available())return false
   E[e].flags[i]++
   return true
 }
 function flip(e,i){if(E[e]?.flags[i]){E[e].flags[i]--;E[e].flags[1-i]++}}
 const publicUnit=({id,k,i})=>({id,k,i})
 const okErase=(x,i)=>!(x.k==='r5'&&x.i!==i&&!muted(x));
 function* erase(x,i,force=false,cast=null){
   if(!x||(!force&&!okErase(x,i)))return false;
   let e=loc(x),orig=x;if(e<0)return false;
   if(unit(x)&&!force)for(let a of row(e).filter(a=>a!==x&&!muted(a)&&(a.k==='f3'||a.i===x.i&&(a.k==='r1'||a.k==='p5'&&fits(x,e-1))))){
     const protection=a.k==='p5'?{id:x.id,e:e-1}:{id:a.id,drop:removalDrop(a,discardDrop(a.i))}
     if(yield* yes(a.i,'Protect '+name(x)+' with '+name(a)+'?',a.k==='p5'?'Move back':'Erase '+name(a),'Decline',a.k,2,protection)){
       if(recording)recording.protected=publicUnit(x);if(a.k==='p5'){move(x,e-1);return false}x=a;break
     }
   }
   if(!muted(x)){if(x.k==='p1')draw(x.i,2);if(x.k==='luther'){flag(e,side);flag(e+1,side)}}
   cast?.push(publicUnit(x));if(!token(x))show('erase',x,x.i,e);log(name(x)+' erased in '+era(e)+'.');
   // Only the unit actually erased after any protection effects is purged.
   if(token(x))purge(x);
   else yield* dest(x,i);
   return orig===x
 }
 const opt=(label,v,k,sub='',score=1)=>({label,v,k,sub,score});
 const discardDrop=i=>({zone:'discard',i}),purgeDrop={zone:'purged'}
 // A card's owner, not necessarily its current controller, receives its
 // discard. Tokens and Commanders have their own return zones.
 function removalDrop(x,drop){
   if(cmd(x))return {zone:'commander',i:x.o}
   if(token(x)&&loc(x)>=0)return {zone:'reserve',i:x.i}
   if(drop.zone==='discard'&&x.o!=null&&x.o!==drop.i)return discardDrop(x.o)
   return drop
 }
 function shownOption({v,...o},drop){
   if(v?.id==null)return o
   if(drop?.zone==='discard'||drop?.zone==='purged'){
     const target=removalDrop(v,drop)
     if(target!==drop)o.drop=target
   }
   return {...o,cardId:v.id,owner:v.o}
 }
 function* ask(i,title,opts,source=null,context={}){
   if(!opts.length)return null;
   const index=yield {i,title,source,kind:'choice',...context,opts:opts.map(o=>shownOption(o,context.drop))};
   // A validated drag can supply both parts of a move in one step. Integer
   // choices continue to ask for an Era, including in older clients and AI.
   if(typeof index==='object')return {...opts[index.index].v,to:index.to,eraseId:index.eraseId}
   return opts[index].v
 }
 function* yes(i,title,y='Yes',n='Skip',k,score=2,move=null){
   const accept=opt(y,true,k,'',score)
   if(move?.drop)accept.drop=move.drop
   else if(move)accept.e=move.e
   return yield* ask(i,title,[accept,opt(n,false)],k,move?{movingId:move.id}:{})
 }
 function* pick(i,title,list,src,skip=false,score=x=>x.i===i?1:3,context={},targetsOf=null){
   if(!list.length)return null
   let opts=list.map(x=>({...opt(name(x),x,x.k,loc(x)<0?'':era(loc(x))+' · '+who(x.i)+(unit(x)?' · '+val(x)+' power':''),score(x)),owner:x.o,cardId:x.id}));
   if(targetsOf)for(const o of opts){
     o.destinations=targetsOf(o.v)
     o.v={a:o.v}
   }
   if(skip)opts.push(opt('Skip',null,null,'',1));if(opts.length===1&&src==='d16'){log(title+' · '+name(list[0]));return list[0]}
   return yield* ask(i,title,opts,src,context)
 }
 function* which(i,title,list,k,skip=false,context={}){
   if(!list.length)return null;if(list.length===1&&!skip)return list[0];
   let opts=list.map(e=>({...opt(era(e),e,null,E[e].q[0]?name(E[e].q[0]):'Empty Queue',e===g.cur?3:2),e}));if(skip)opts.push(opt('Skip',null));return yield* ask(i,title,opts,k,context)
 }
 function* transfer(i,title,list,k,targetsOf,skip=false,score){
   const choices=list.filter(x=>targetsOf(x).length)
   const choice=yield* pick(i,title,choices,k,skip,score,{},targetsOf)
   if(!choice)return {}
   const {a}=choice
   const to=choice.to??(yield* which(i,'Move '+name(a)+' to',targetsOf(a),k,false,{movingId:a.id}))
   return {a,to}
 }
 // Sanctuary and Triage replace a purge, never an erasure. The Lost
 // Register targets a discard pile where neither protection applies.
 function* purgeCitizen(x){
   if(!x)return false
   const e=loc(x)
   for(const a of row(e)){
     if(a===x||muted(a)||!(a.k==='bp1'||a.k==='b5'&&a.i===x.i))continue
     if(yield* yes(a.i,'Protect '+name(x)+' with '+name(a)+'?','Erase '+name(a),'Decline',a.k,a.i===side?-1:5,{id:a.id,drop:discardDrop(a.i)})){
       if(recording)recording.protected=publicUnit(x)
       yield* erase(a,a.i)
       log(name(a)+' prevented the purge of '+name(x)+'.')
       return false
     }
   }
   if(e<0&&recording)recording.losses.push({...publicUnit(x),kind:'purge'})
   purge(x)
   return true
 }
 let lastCleanSlate=0
 function* cleanSlate(e){
   if(lastCleanSlate===g.round)return false
   const target=yield* pick(side,'A Clean Slate · purge a Historical unit in '+era(e)+'?',row(e).filter(isCitizen),'bA',true,a=>a.i===side?4:8,{drop:purgeDrop})
   if(!target)return false
   // Declining keeps the ability available. A prevented attempt spends it.
   lastCleanSlate=g.round
   yield* purgeCitizen(target)
   return true
 }
 function* livingRecord(e){
   const blue=1-side,diff=power(e,blue)-power(e,side)
   const winner=diff===0?g.init:diff>0?blue:side
   log(who(winner)+' wins the '+era(e)+' Power check'+(diff===0?' on Initiative.':'.'))
   if(winner!==blue)return false
   const target=yield* pick(blue,'The Living Record · erase one Historical unit in '+era(e),row(e).filter(isCitizen),'bB',false,undefined,{drop:discardDrop(blue)})
   return yield* erase(target,blue)
 }
 // The two smaller machines have local accounts. Other costs explicitly
 // permit spending from across the timeline. Never spend another side's coins.
 const budget=(x,i)=>funding(i,['s3','s6'].includes(x.k)?loc(x):null)
 // Donovan's passive compares the Legacy's and Donovan's positions, even
 // for remote actions. Use this both when offering and paying for an action.
 const minimum=(x,i,cost)=>mode==='s'&&cost>1&&legacy(x)&&x.i===i&&
   all().some(d=>d.k==='s1'&&d.i===i&&!muted(d)&&loc(d)<loc(x))?cost-1:cost
 function* payFunding(x,i,cost){
   const coins=budget(x,i),low=minimum(x,i,cost)
   if(coins.length<low)return false
   if(low<cost&&(coins.length<cost||(yield* yes(i,'Use '+C.s1.n+'’s discount?','Pay '+low+' Funding','Pay '+cost+' Funding','s1',5))))cost=low
   for(let left=cost;left;left--){
     const positions=[...new Set(coins.map(loc))]
     const e=left===coins.length?positions[0]:yield* which(i,'Spend Funding · '+left+' left to pay',positions,x.k,false,{spending:true})
     const coin=coins.find(a=>loc(a)===e)
     rm(coins,coin);purge(coin)
   }
   return true
 }
 function* combustion(x,i){
   const canPay=funding(i).length>=2
   const candidates=all().filter(a=>a.i===i&&rev(a)&&!cmd(a))
   if(canPay&&(!candidates.length||(yield* yes(i,'Unscheduled Combustion','Purge two Funding','Purge a Revisionist',x.k,7)))){
     yield* payFunding(x,i,2)
   }else if(candidates.length){
     purge(yield* pick(i,'Purge a friendly Revisionist',candidates,x.k,false,undefined,{originId:x.id,drop:purgeDrop}))
   }else log(who(i)+' has neither two Funding nor an eligible Revisionist.')
   return canPay||candidates.length>0
 }
 const travelTo=(x,from,earlier=false)=>nums.filter(n=>(earlier?n<from:n!==from)&&fits(x,n))
 const eamesTargets=x=>us(loc(x),x.i).filter(y=>travelTo(y,loc(x),true).length)
 function* research(x,i){
   const e=loc(x),{a,to}=yield* transfer(i,'Move a friendly unit into a previous Era',eamesTargets(x),x.k,y=>travelTo(y,e,true))
   purge(funding(i,e)[0])
   move(a,to,x.k)
 }
 function* shift(i,k,list,targets,skip=false){
   const {a,to}=yield* transfer(i,'Move a unit',list,k,x=>targets.filter(e=>e!==loc(x)&&fits(x,e)),skip)
   if(a)move(a,to,k)
 }
 function* spawn(k,e,i){if(!E[e]||!g.reserve[k])return;g.reserve[k]--;const x=make(k);yield* play(x,e,i);recording?.arrivals.push({...publicUnit(x),e})}
 // Use the same legal targets for the hand preview and the actual ON PLAY
 // decision. A move can fill an empty Queue, a swap needs two real cards.
 function queuePlay(k,e){
   const q=E[e].q,top=q[0]
   if(k==='d6'&&e===0)return {blocked:'Era I has no previous Era.'}
   if(!top)return {blocked:'The '+era(e)+' Queue is empty.'}
   if(fixed(top))return {blocked:name(top)+' is protected.'}
   if(k==='d6'){
     if(!canChangeQueues(top))return {blocked:name(top)+' cannot change Queues.'}
     const sub='Send '+name(top)+' to '+era(e-1)
     return {sub,title:sub+'?',opts:[opt('Move card',top,top.k,'Top of '+era(e-1),2),opt('Keep here',null,null,'Leave in '+era(e))]}
   }
   const opts=[]
   const add=(n,card,label)=>opts.push({...opt(label,n,card.k,name(card)),cardId:card.id,owner:card.o})
   if(canChangeQueues(top))for(const n of adj(e)){
     const other=E[n].q[0]
     if(other&&!fixed(other)&&canChangeQueues(other))add(n,other,'Swap with '+era(n))
   }
   if(q.length>1&&!fixed(q.at(-1)))add(e,q.at(-1),'Swap top and bottom')
   if(!opts.length)return {blocked:'No eligible card to swap with '+name(top)+'.'}
   const sub='Swap with '+opts.map(o=>o.v===e?'bottom card':era(o.v)).join(' / ')
   return {sub,title:'Swap '+name(top),opts}
 }
 function* changeQueue(k,e,i){
   const {title,opts,blocked}=queuePlay(k,e)
   if(blocked){
     const text=C[k].n+' · '+blocked
     log(text)
     const play=g.effects.find(f=>f.kind==='play'&&f.i===i&&f.k===k)
     if(play)play.notice=text
     return false
   }
   const q=E[e].q,top=q[0]
   const target=yield* ask(i,title,opts,k,{queueEra:e})
   if(target==null)return false
   if(k==='d6'){
     put(top,e-1,true)
     log('Informant moved '+name(top)+' from '+era(e)+' to '+era(e-1)+'.')
   }else{
     const other=E[target].q,index=target===e?q.length-1:0
     log('Concealer swapped '+name(top)+' in '+era(e)+' with '+name(other[index])+' in '+era(target)+'.')
     ;[q[0],other[index]]=[other[index],top]
   }
   return true
 }
 function* revise(i,e){
   const q=E[e].q,list=q.filter(x=>!fixed(x)),ordered=[]
   if(list.length<2)return false
   while(list.length>1){
     const opts=list.map(x=>({label:name(x),cardId:x.id,k:x.k,owner:x.o,score:x.i===i?1:3}))
     const choice=yield {i,kind:'choice',source:'d17',orderEra:e,title:'Rearrange the '+era(e)+' Queue',opts}
     // Human players submit the entire draft. Keep single choices available
     // to the Archivist and clients already in a match.
     if(Array.isArray(choice)){
       const byId=new Map(list.map(x=>[x.id,x]))
       ordered.push(...choice.map(id=>byId.get(id)))
       break
     }
     ordered.push(...list.splice(choice,1))
   }
   if(list.length===1)ordered.push(list[0])
   let j=0,changed=false
   for(let n=0;n<q.length;n++)if(!fixed(q[n])){
     if(q[n]!==ordered[j])changed=true
     q[n]=ordered[j++]
   }
   return changed
 }
 function* fracture(i,e,k){
   const es=[e,...adj(e)].sort().filter(a=>E[a].q.length&&!fixed(E[a].q[0])&&canChangeQueues(E[a].q[0]))
   const list=es.map(a=>E[a].q[0]),ordered=[]
   while(list.length){
     const to=es[ordered.length]
     const x=yield* pick(i,'Choose the top card for '+era(to),list,k,false,undefined,{drop:{zone:'queue',e:to}})
     rm(list,x);ordered.push(x)
   }
   const changed=ordered.some((x,j)=>x!==E[es[j]].q[0])
   es.forEach((a,j)=>E[a].q[0]=ordered[j])
   return changed
 }
 function* play(x,e,i,tie=false){
   if(!fits(x,e,i)){yield* dest(x,i);log('Revisionist limit reached in '+era(e)+'.');return false}
   if(x.k==='s4'&&P[i].hand.includes(x)){
     const options=[
       {...opt('Opponent',true,x.k,'',6),drop:{zone:'lane',e,i:1-i}},
       {...opt('Keep control',false),drop:{zone:'lane',e,i}}
     ]
     if(yield* ask(i,'Who controls Unscheduled Combustion?',options,x.k,{movingId:x.id})){
       i=1-i
       if(recording)recording.i=i
       log(who(i)+' takes control of Unscheduled Combustion.')
     }
   }
   place(x,e,i)
   if(muted(x))return false
   const changed=yield* effect(x.k,x,e,i,tie)
   // Entering play and earning a scenario's Secure reward are separate
   // from resolving the card itself. Inspect only its completed effect.
   if(!recording||recording.sourceId!==x.id)return
   if(legacy(x)){
     if(x.k==='f1'||x.k==='r2')return e<4
     if(x.k==='bn1'){
       const affected=us(e,1-i).find(y=>isCitizen(y)&&y.zero!==g.round)
       if(affected)recording.mark=publicUnit(affected)
       return !!affected
     }
     return x.k==='p8'&&E[e].flags[i]>0&&us(e,i).some(historic)
   }
   const {mark,moves,arrivals,losses,restored}=recording
   return !!(changed||mark||moves.length||arrivals.length||losses.length||restored)
 }
 function* effect(k,x,e,i,tie=false,echo=[]){
   let j=1-i,b=E[e],q=b.q,a,t,u;
   // Resolve protection first. Store only the public participants who actually left.
   const cast=[]
   function scene(kind,tie=false){
     if(!paced||!cast.length)return
     g.scene={kind,i,e,tie,cast}
     if(recording?.copied)g.scene.copied=recording.copied
     if(kind==='assassin'){
       g.scene.fromRight=fromRight
       fromRight=!fromRight
     }
   }
   const own=us(e,i),foe=us(e,j),units=row(e).filter(unit),targets=foe.filter(y=>okErase(y,i))
   const take=(s,l,skip=false,drop)=>pick(i,s,l,k,skip,undefined,{originId:x.id,...drop&&{drop}})
   const eraseOne=function*(list,skip=false){return yield* erase(yield* take('Choose a unit to erase',list,skip,discardDrop(i)),i)},lose=()=>dest(x,i),army=l=>l.filter(token);
   switch(k){
    case 'd1':yield* erase(yield* take('Erase an Event in '+era(e),row(e).filter(z=>C[z.k].t==='Event'),false,discardDrop(i)),i);break;
    case 'd3':case 'f6':{
      const drew=draw(i,2)
      a=yield* take(k==='d3'?'Return a card to the top of your deck':'Discard one card',P[i].hand.filter(z=>k==='d3'||z.k!=='f7'),false,k==='d3'?{zone:'deck',i}:discardDrop(i))
      if(a)yield* dest(a,i,k==='d3'?'deck':'discard')
      if(k==='d3')yield* lose()
      return drew||!!a
    }
    case 'd4':a=yield* take('Set opposing Power to zero',foe);if(a){a.zero=g.round;if(recording)recording.mark=publicUnit(a)};yield* lose();break;
    case 'd5':case 'd6':return yield* changeQueue(k,e,i)
    case 'd7':
      yield* erase(yield* take('Choose a unit to erase',targets,false,discardDrop(i)),i,false,cast)
      scene('assassin');break;
    case 'd8':yield* shift(i,k,units,nums);yield* lose();break;
    case 'd10':
      for(let z of own)if(loc(z)===e)yield* erase(z,i,false,cast)
      scene('bomb');yield* lose();break;
    case 'd13':yield* shift(i,k,units,adj(e));break;
    case 'd14':
      a=yield* take('Send to the bottom of this Queue',foe,false,{zone:'queue',e})
      if(a)yield* dest(a,j,'Queue',e)
      if(a&&q.includes(a)){put(a,e);cast.push(publicUnit(a));scene('lance')}
      return !!a
    case 'd16':return yield* fracture(i,e,k)
    case 'd17':return yield* revise(i,e)
    case 'd18':
      a=yield* take('Copy an ON PLAY ability',own.filter(y=>y!==x&&rev(y)&&!echo.includes(y)&&C[y.k].r[0].startsWith('ON PLAY')))
      if(a){
        if(recording)recording.copied=publicUnit(a)
        return yield* effect(a.k,x,e,i,false,[...echo,a])
      }
      break;
    case 'd19':t=g.init;g.init=i;purge(x);return t!==i;
    case 'd20':case 'r3':{
      const options=(k==='d20'?row(e):all().filter(y=>y.i===j))
        .filter(y=>C[y.k].t==='Legacy')
        .map(y=>opt(name(y),y,y.k,era(loc(y))+' · '+who(y.i),y.i===i?0:2))
      if(k==='r3')options.push(opt('+2 Power through next round','bonus',k,'',3))
      else for(const seat of sides)if(b.flags[seat]){
        const key=seat===side?'pam':'bull'
        options.push({...opt('Erase '+C[key].n,seat,key,who(seat),seat===i?0:2),flag:e+'-'+seat,drop:{zone:'reserve',i:seat}})
      }
      a=yield* ask(i,k==='d20'?'Erase a Legacy in '+era(e):'Choose a Legacy or effect',options,k,{originId:x.id,drop:discardDrop(i)})
      // Flags are counts, not cards. The chosen seat (including zero) identifies the token.
      if(k==='d20'&&recording&&a!=null)recording.mark=typeof a==='number'?{k:a===side?'pam':'bull',i:a}:publicUnit(a)
      if(a==='bonus'){x.bonus=g.round+1;return true}
      else if(typeof a==='number'){
        b.flags[a]--
        log((a===side?'Protestant Pamphlet':'Papal Bull')+' erased and returned to the reserve.')
      }else if(a)yield* erase(a,i)
      break
    }
    case 'f2':yield* spawn('revolutionary',e,i);yield* spawn('revolutionary',e,i);yield* dest(x,j);break;
    case 'revolutionary':if(q.length>1&&!fixed(q[0])){
      const send={...opt('Move card',true,k,'',2),drop:{zone:'queue',e}}
      if(yield* ask(i,'Move '+name(q[0])+' to the bottom?',[send,opt('Keep on top',false)],k,{movingId:q[0].id}))put(q[0],e)
    }break;
    case 'f4':yield* eraseOne(targets);if(e===4)purge(x);else put(x,e+1,true);break;
    case 'r9':case 'f5':if(e>0)yield* shift(i,k,foe,[e-1]);break;
    case 'f7':if(yield* eraseOne(own.filter(y=>y!==x),true))yield* eraseOne(targets);break;
    case 'f8':
      // Capture actual targets across nested protection choices, never the requested victim.
      if(tie){
        for(let z of units)if(loc(z)===e)yield* erase(z,i,false,cast)
      }else{
        a=yield* take('Purge an opposing unit',foe.filter(y=>!cmd(y)&&y.k!=='f7'),false,purgeDrop)
        if(a){cast.push(publicUnit(a));purge(a)}
      }
      scene('terror',tie)
      purge(x);break;
    case 'f9':yield* shift(i,k,us(e-1,i),[e],true);break;
    case 'f10':a=own.find(y=>y.k==='f7');if(a&&(yield* erase(a,i)))win(i,'Robespierre fell under your control.');put(x,4);break;
    case 'r4':a=yield* take('Recruit a Historical unit',P[i].discard.filter(y=>historic(y)&&unit(y)),true,{zone:'lane',e,i});if(a){yield* play(a,e,i);recording?.arrivals.push({...publicUnit(a),e})}break;
    case 'r6':yield* shift(i,k,units,nums.slice(0,e),true);break;
    case 'r7':yield* shift(i,k,all().filter(unit),[e]);break;
    case 'r8':a=yield* take('Silence a Historical Assassin',all().filter(assassin));if(a){a.silence=g.round+1;if(recording)recording.mark=publicUnit(a)};break;
    case 'w1':yield* spawn('infantry',e,i);a=yield* take('Return a token to hand',army(us(e,i)),true,{zone:'hand',i});if(a){if(recording)recording.mark=publicUnit(a);yield* dest(a,i,'hand')}break;
    case 'w3':yield* spawn('armor',e,i);yield* shift(i,k,army(us(e-1,i)),[e],true);break;
    case 'w5':yield* spawn('fighter',e,i);if(e>0)yield* shift(i,k,army(foe),[e-1],true);break;
    case 'w7':yield* spawn('paratrooper',e,i);yield* spawn('engineer',e+1,i);break;
    case 'w9':yield* spawn('infantry',e,i);yield* spawn('artillery',e,i);yield* shift(i,k,army(all().filter(y=>y.i===i&&loc(y)<e)),[e],true);break;
    case 'engineer':yield* shift(i,k,army(adj(e).flatMap(n=>us(n,i))),[e],true);break;
    case 'p3':
      a=yield* ask(i,'Move a token into '+era(e),adj(e).flatMap(n=>sides.filter(v=>E[n].flags[v]).map(v=>({...opt(era(n)+' · '+who(v),[n,v],v===side?'pam':'bull'),flag:n+'-'+v}))).concat(opt('Skip',null)),k,{drop:{zone:'era',e}})
      if(a){E[a[0]].flags[a[1]]--;b.flags[a[1]]++}
      return !!a
    case 'p4':a=yield* take('Choose a unit for the Diet of Worms',targets,false,discardDrop(i));if(a){if(recording)recording.mark=publicUnit(a);t=yield* which(j,'Flip a token to save '+name(a)+'?',adj(e).filter(n=>E[n].flags[j]),k,true);if(t!=null)flip(t,j);else yield* erase(a,i)}break;
    case 'p7':{
      let count=v=>here(e,v).filter(y=>C[y.k].t==='Legacy').length+b.flags[v]
      if(count(i)>count(j))return yield* spread(i,nums,k)
      return draw(i,1)
    }
    case 's1':return gainFunding(i,e)
    case 's4':return yield* combustion(x,i)
    case 's7':{
      const top=q[0],coins=funding(i,e)
      if(eligible(top)&&C[top.k].t==='Event'&&(top.o==null||top.o===i)&&coins.length>=3){
        coins.forEach(purge)
        nextEvent={x:top,i,e}
        return true
      }
      break
    }
    case 's8':
      a=yield* take('Recover a purged Revisionist',purgedBy(i),false,discardDrop(i))
      if(a){
        if(recording)recording.restored=publicUnit(a)
        rm(g.ban,a);yield* dest(a,i)
        log(who(i)+' recovers '+name(a)+' into their discard.')
      }
      yield* dest(x,all().some(y=>y.i===j&&y.k==='s5')?j:i)
      break
    case 's10':put(x,4);return true
    case 'bn2':case 'bn3':{
      const inPlay=k==='bn2'
      a=yield* take('Purge a Historical unit '+(inPlay?'you control here':'from your discard'),(inPlay?own:P[i].discard).filter(isCitizen),false,purgeDrop)
      try{
        if((yield* purgeCitizen(a))&&inPlay)draw(i,1)
      }finally{purge(x)}
      return !!a
    }
    case 'bn4':{
      const target=yield* transfer(i,'Bring a Historical unit into '+era(e),adj(e).flatMap(row).filter(isCitizen),k,()=>[e],false,y=>y.i===i?5:1)
      if(target.a)move(target.a,e,k)
      break
    }
    case 'bn5':{
      const ahead=power(e,i)>power(e,j)
      const removes=y=>ahead&&isCitizen(y)
      const opts=foe.map(y=>({...opt((removes(y)?'Purge ':'Erase ')+name(y),y,y.k,era(e),removes(y)?8:2),drop:removes(y)?purgeDrop:removalDrop(y,discardDrop(i))}))
      a=yield* ask(i,'A World Without Us · choose an opposing unit',opts,k,{originId:x.id})
      try{
        if(a&&removes(a))yield* purgeCitizen(a)
        else yield* erase(a,i)
      }finally{purge(x)}
      return !!a
    }
    case 'bp2':{
      const people=units.filter(isCitizen)
      const first=yield* transfer(i,'Move up to two Historical units to an earlier Era',people,k,()=>nums.slice(0,e),true,()=>4)
      if(first.a){
        move(first.a,first.to,k)
        const second=yield* transfer(i,'Move a second Historical unit to '+era(first.to)+'?',people.filter(y=>y!==first.a),k,()=>[first.to],true,()=>4)
        if(second.a)move(second.a,first.to,k)
        const chief=P[i].chief
        if(loc(chief)===e&&fits(chief,first.to)&&(yield* yes(i,'Take '+name(chief)+' to '+era(first.to)+'?','Move','Stay',k,0,{id:chief.id,e:first.to})))move(chief,first.to,k)
      }
      yield* lose();break
    }
    case 'bp3':case 'b4':{
      const event=k==='b4'
      const list=event?P[i].discard.filter(y=>C[y.k].t==='Event'):P.flatMap(p=>p.discard).filter(isCitizen)
      a=yield* pick(i,event?'Recover an Event from your discard?':'Recover a Historical unit from either discard',list,k,event,()=>4,{originId:x.id,drop:{zone:'hand',i}})
      if(a){
        if(recording)recording.restored=publicUnit(a)
        yield* dest(a,i,'hand')
        if(!event)draw(i,1)
      }
      return !!a
    }
    case 'bp4':{
      const guide=yield* transfer(i,'Move one Historical unit to an adjacent Era?',units.filter(isCitizen),k,()=>adj(e),true)
      if(guide.a){
        move(guide.a,guide.to,k)
        if(fits(x,guide.to)&&(yield* yes(i,'Move '+name(x)+' with '+name(guide.a)+'?','Move','Stay',k,guide.to===g.cur?4:0,{id:x.id,e:guide.to})))move(x,guide.to,k)
      }
      break
    }
    case 'bp5':case 'b9':{
      const second=k==='bp5'
      const list=second?P.flatMap(p=>p.discard).filter(isCitizen):P[i].discard.filter(y=>isCitizen(y)&&C[y.k].p===1)
      a=yield* pick(i,second?'Play a Historical unit from either discard':'Play a Historical unit with 1 printed Power?',list,k,!second,()=>4,{originId:x.id,drop:{zone:'lane',e,i}})
      if(a){
        yield* record(a,e,i,play(a,e,i))
        recording?.arrivals.push({...publicUnit(a),e})
        if(second){g.init=i;log(who(i)+' gains Initiative.')}
      }
      if(second)purge(x)
      return !!a
    }
    case 'b1':{
      const dir=yield* transfer(i,'Move a friendly Revisionist?',own.filter(rev),k,y=>adj(e).filter(n=>fits(y,n)),true,
        y=>e===g.cur&&cmd(y)?-1:e<g.cur?3:1)
      if(dir.a)move(dir.a,dir.to,k)
      break
    }
    case 'b6':if(e>0)yield* shift(i,k,units.filter(y=>y!==x),[e-1],true);break
    case 'b7':return draw(i,own.some(y=>y!==x&&isCitizen(y))?2:1)
    case 'b8':{
      const chief=P[i].chief
      if(loc(chief)>=0&&loc(chief)!==e&&fits(chief,e)&&(yield* yes(i,'Summon '+name(chief)+' to '+era(e)+'?','Move','Stay',k,3,{id:chief.id,e})))move(chief,e,k)
      break
    }
    case 'b10':yield* eraseOne(units.filter(y=>y!==x),true);break
   }
 }

 function* spread(i,es,k){
   if(i===side&&!available())return
   let e=yield* which(i,'Choose an Era for '+(i===side?'a Pamphlet':'a conversion'),es.filter(e=>i===side||E[e].flags[1-i]),k);
   if(e!=null)i===side?flag(e,i):flip(e,1-i)
   return e!=null
 }
 // Safe Passage looks beyond the current Era. Last Train looks behind
 // Grey himself. Neither restricts the controller of the target.
 function passageTargets(x,i){
   return all().filter(y=>unit(y)&&okErase(y,i)&&(x.k==='c2'?loc(y)>g.cur:loc(y)<loc(x)))
 }
 // Capture the real victim, including any protector that replaced the selection.
 // Each new player decision starts a fresh step, so never replay a prior erasure.
 function* commandErase(target,i,source){
   const cast=[],e=target?loc(target):-1
   const removed=yield* erase(target,i,false,cast)
   if(paced&&cast.length&&unit(cast[0]))g.scene={kind:'command',source,i,e,cast}
   return removed
 }
 // Validate these repeatable Actions at payment time and use the same
 // target list when the card resolves. Each use still costs a discard.
 function actionTargets(x,i){
   const e=loc(x)
   if(x.k==='bn')return us(e,i).filter(isCitizen)
   if(x.k==='bp')return row(e).filter(isCitizen)
   if(x.k==='d11')return E[e].q.filter(y=>!historic(y))
   if(x.k==='d15')return us(e,i).filter(historic)
   return passageTargets(x,i)
 }
 function* action(x,i){
   let e=loc(x),k=x.k,a,t,j=1-i;
   const own=us(e,i),foe=us(e,j).filter(y=>okErase(y,i))
   const select=(s,l,skip=false,drop=discardDrop(i))=>pick(i,s,l,k,skip,undefined,{originId:x.id,drop})
   if(!repeatable(x))x.acted=g.round
   log(who(i)+' activates '+name(x)+'.')
   const commanded=target=>commandErase(target,i,k)
   switch(k){
    case 'bn':case 'bp':{
      const red=k==='bn'
      a=yield* select(red?'Purge a friendly Historical unit':'Erase a Historical unit',actionTargets(x,i),false,red?purgeDrop:discardDrop(i))
      const removed=red?yield* purgeCitizen(a):yield* erase(a,i)
      if(removed&&e!==g.cur&&fits(x,g.cur)&&(yield* yes(i,'Move '+name(x)+' to '+era(g.cur)+'?','Move','Stay',k,5,{id:x.id,e:g.cur})))move(x,g.cur,k)
      return !!a
    }
    case 'b2':{
      const other=yield* transfer(i,'Take a friendly unit to '+era(e+1)+'?',own.filter(y=>y!==x),k,y=>fits(y,e+1)?[e+1]:[],true,()=>4)
      move(x,e+1,k)
      if(other.a)move(other.a,e+1,k)
      break
    }
    case 'c1':
      a=yield* select('Archive a friendly unit',all().filter(y=>unit(y)&&y.i===i&&loc(y)<g.cur),true);if(a){t=loc(a);yield* commanded(a);yield* commanded(yield* select('Archive a second unit',us(t,i),true))}break;
    case 'c2':case 'c6':
      a=yield* select(name(x)+' · Erase a friendly or opposing unit',passageTargets(x,i))
      if(a){
        t=loc(a);yield* commanded(a)
        if(loc(x)>=0&&fits(x,t)&&(yield* yes(i,'Move '+name(x)+' to '+era(t)+'?','Move','Stay',k,2,{id:x.id,e:t})))move(x,t)
      }
      break;
    case 'c3':yield* commanded(yield* select('Erase in the Current Era',row(g.cur).filter(y=>unit(y)&&okErase(y,i))));break;
    case 'c4':if(yield* commanded(yield* select('Erase a friendly unit',own)))yield* commanded(yield* select('Erase an opponent as well?',foe,true));break;
    case 'c5':yield* commanded(yield* select('Erase a friendly card',all().filter(y=>y.i===i)));break;
    case 'd11':a=yield* select('Erase a non-Historical card',actionTargets(x,i));if(a){
       if(recording)recording.losses.push({...publicUnit(a),kind:'erase'})
       yield* dest(a,i)
     }break;
    case 'd15':
      a=yield* select('Transfer a friendly Historical unit',actionTargets(x,i),false,{zone:'lane',e,i:j})
      if(a){
        place(a,e,j)
        if(recording)recording.mark=publicUnit(a)
        log(who(j)+' gains control of '+name(a)+'.')
        const discard=yield* pick(j,'Discard one card',P[j].hand.filter(discardable),k,false,undefined,{drop:discardDrop(j)})
        if(discard){
          yield* dest(discard,j)
          show('discard',discard,j,e)
          log(who(j)+' discards '+name(discard)+'.')
        }
      }
      break
    case 'paratrooper':yield* shift(i,k,[x],nums.filter(n=>!us(n,i).length));break;
    case 's3':
      if(yield* payFunding(x,i,2)){
        // Funding is the cost. Resolve each purge independently in card order.
        if(foe.length)purge(yield* pick(i,'Purge one opposing unit',foe,k,false,y=>rev(y)&&!cmd(y)?6:1,{originId:x.id,drop:purgeDrop}))
        if(own.length)purge(yield* pick(i,'Purge one friendly unit',own,k,false,y=>rev(y)&&!cmd(y)?1:6,{originId:x.id,drop:purgeDrop}))
      }
      break
    case 's5':funding(j,e).forEach(purge);break
    case 's6':{
      const {a,to}=yield* transfer(i,'Move a unit or Kairos 2.0',[...row(e).filter(unit),x],k,y=>travelTo(y,e),false,
        y=>y===x?3:y.i===i?0:rev(y)&&!cmd(y)?9:6)
      if((yield* payFunding(x,i,1))&&move(a,to,k)&&unit(a)){
        delayed.add(a)
        log(name(a)+' will be purged at round end if still in play.')
      }
      break
    }
    case 's9':
      if(yield* payFunding(x,i,3)){
        g.stats[i].rewind++
        yield* rewind(i,2)
      }
      break
    case 'p6':return E[e].flags[i]>0&&(yield* spread(i,adj(e),k));
    case 'p2':case 'pope':{
     let opts=sides.filter(v=>E[e].flags[v]).map(v=>({...opt('Flip '+(v===side?'Pamphlet':'Bull'),v,v===side?'pam':'bull','',v===i?0:2),flag:e+'-'+v}));
     if(k==='pope')for(let y of foe)opts.push({...opt('Erase '+name(y),y,y.k),drop:removalDrop(y,discardDrop(i))})
     a=yield* ask(i,'Choose a target',opts,k,{originId:x.id})
     if(typeof a==='number'){
       flip(e,a)
       if(k==='p2'){
         draw(i,1)
         yield* dest(x,j)
         show('discard',x,j,e)
         log(name(x)+' goes to '+who(j)+'’s discard.')
       }
     }else if(a)yield* erase(a,i)
     return a!=null
    }
   }
 }
 function* rewind(i,destination=g.cur-1){
   rm(P[i].rew,g.cur);g.cur=destination;log(who(i)+' rewinds to '+era(g.cur)+'.');
   for(let e=g.cur+1;e<5;e++){
     E[e].hold=null;
     for(let x of [...row(e)].reverse().sort((a,b)=>b.row-a.row)){
       yield* dest(x,x.i,'Queue',e)
     }
   }
 }
 // Value the actual board and public discard piles. A one-use purge
 // without a target is better saved as payment for a move or Action.
 function blackPlayScore(h,e,i){
   const foe=us(e,1-i),own=us(e,i),hereNow=e===g.cur
   switch(h.k){
     case 'bn1':return foe.some(isCitizen)?8:hereNow?4:1
     case 'bn2':return own.some(isCitizen)?11:-2
     case 'bn3':return P[i].discard.some(isCitizen)?12:-2
     case 'bn4':{
       const targets=adj(e).flatMap(row).filter(isCitizen)
       if(targets.some(y=>y.i===i))return hereNow?9:7
       return targets.length?0:hereNow?6:2
     }
     case 'bn5':return foe.some(isCitizen)&&power(e,i)>power(e,1-i)?11:foe.length?5:-2
     case 'bp1':return hereNow?7:2
     case 'bp2':return e>0&&row(e).some(isCitizen)?5:-1
     case 'bp3':return P.some(p=>p.discard.some(isCitizen))?8:-1
     case 'bp5':return P.some(p=>p.discard.some(isCitizen))?hereNow?10:5:-2
     case 'd19':return i===g.init?0:g.cur===4?14:6
     case 'd10':return -1
     case 'd7':case 'd14':return foe.length?8:hereNow?5:2
     case 'd6':return i===side&&hereNow&&e>0&&E[e].q.length?1:hereNow?5:2
     case 'd13':return hereNow&&foe.length?7:2
     case 'd2':return hereNow?7:2
     case 'd20':return here(e,1-i).some(legacy)?8:here(e,i).some(legacy)?0:hereNow?5:2
     default:return hereNow?(unit(h)?6:3):2
   }
 }
 function blackMoveScore(i,from,e){
   if(i===side&&from===g.cur&&e===from+1&&P[i].hand.length===1&&E[e].q.some(isCitizen)){
     // A forward Commander can secure in the next Era even after losing
     // this one, then activate No Trace there on the following round.
     const lead=power(from,i)-power(from,1-i)
     if(lead<0||lead===0&&g.init!==i||lead>2||!E[from].q.length)return 9
   }
   return e===g.cur?6:Math.abs(g.cur-e)<Math.abs(g.cur-from)?5:-1
 }
 // The host offers exactly the targets the Shard can resolve. Inspecting
 // those public choices or backing out never spends a player's Shard.
 function riftDestinations(x){
   return (loc(x)===g.cur?nums:[g.cur]).filter(e=>e!==loc(x)&&fits(x,e))
 }
 function lastEntryTargets(i){
   return us(g.cur,i).filter(x=>rev(x)&&!cmd(x)&&C[x.k].p===1)
 }
 function shardTargets(i){
   const {shard,shardUsed,discard}=P[i],e=g.cur,j=1-i
   if(!shard||shardUsed)return []
   const agent=x=>rev(x)&&!cmd(x)
   switch(shard){
     case 'f':return us(3,j).filter(agent)
     case 'r':return all().filter(x=>cmd(x)&&x.i===j&&us(loc(x),i).length>=2&&!(x.silence>=g.round))
     case 'w':return power(e,i)<=power(e,j)?[e]:[]
     case 'p':return discard.filter(x=>x.o===i&&(
       x.k==='d3'||x.k==='d4'&&us(e,j).some(y=>val(y)>0)||
       x.k==='d8'&&row(e).some(y=>unit(y)&&riftDestinations(y).length)))
     case 's':return all().filter(x=>x.i===i&&agent(x)&&riftDestinations(x).length)
     case 'b':return lastEntryTargets(j).length?lastEntryTargets(i):[]
   }
   return []
 }
 function* useShard(i,targets){
   const p=P[i],{shard}=p,e=g.cur,title=shards[shard].name
   const spend=()=>{
     p.shardUsed=true
     log(who(i)+' uses '+title+'.')
   }
   if(shard==='w'){
     spend()
     // This reinforcement belongs to the Shard, never to the WWII supply.
     const tank={...make('armor'),temporary:true}
     place(tank,e,i)
     show('summon',tank,i,e)
     log(who(i)+' summons Armor in '+era(e)+' for this round.')
     return
   }
   const choices={
     f:['Erase a Revisionist in Era IV',discardDrop(i)],
     r:['Silence the opposing Commander'],
     p:['Reprint an Event in '+era(e),{zone:'lane',e,i}],
     s:['Move a Revisionist through '+era(e)],
     b:['Choose a friendly 1-Power Revisionist in '+era(e),purgeDrop]
   }
   const [label,drop]=choices[shard]
   const selected=yield* pick(i,title+' · '+label,targets,null,true,()=>3,{shard,drop},shard==='s'?riftDestinations:null)
   if(!selected)return
   if(shard==='b'){
     // Both choices are provisional until the player confirms the pair.
     const opposing=yield* pick(i,title+' · Choose an opposing 1-Power Revisionist in '+era(e),lastEntryTargets(1-i),null,true,()=>3,{shard,drop})
     if(!opposing)return
     spend()
     purge(selected)
     purge(opposing)
     return
   }
   if(shard==='s'){
     const {a}=selected
     const to=selected.to??(yield* which(i,'Move '+name(a)+' to',riftDestinations(a),null,true,{shard,movingId:a.id}))
     if(to==null)return
     spend()
     move(a,to)
     return
   }
   spend()
   const x=selected
   switch(shard){
     case 'f':{
       const cast=[]
       yield* erase(x,i,false,cast)
       // Use the scaffold only for a matching figure. A bodyguard can
       // replace the chosen unit, or move it away from the blade entirely.
       if(paced&&cast.length)g.scene={kind:pool.includes(cast[0].k)?'terror':'release',i,e:3,cast,shard}
       break
     }
     case 'r':
       x.silence=g.round
       log(name(x)+' loses its Power and Action for this round.')
       break
     case 'p':
       log(who(i)+' reprints '+name(x)+' in '+era(e)+'.')
       yield* record(x,e,i,play(x,e,i))
       purge(x)
       break
   }
 }
 function* turn(i){
   const p=P[i],cc=p.chief,cur=g.cur;
   let used=new Set(),spent=false;
   const free=()=>all().filter(x=>x.i===i&&!used.has(x)&&!muted(x)&&(
     x.k==='r2'||x.k==='d6'&&loc(cc)>=0&&loc(cc)!==loc(x)&&fits(cc,loc(x))||
     x.k==='s7'&&funding(i,loc(x)).length&&eamesTargets(x).length||
     x.k==='fighter'&&!spent&&x.flew!==g.round))
   while(!spent||free().length){
     let options=[],ce=loc(cc)
     const eraseIds=us(cur,i).map(x=>x.id)
     // A late Queue swap can move Going Public out of the current Era.
     // Give the practice opponent a reason to contest that Queue remotely.
     const goal=mode==='s'&&cur===4?E.findIndex(b=>b.q.some(x=>x.k==='s10')):-1
     const diverted=goal>=0&&goal<cur
     for(const a of free()){
       const label=a.k==='fighter'?'Air support':a.k==='r2'?'Erase '+name(a):a.k==='s7'?'Spend 1 Funding to move a unit back':'Move Commander to '+era(loc(a))
       const value=diverted&&a.k==='d6'&&loc(a)===goal?12:0.3
       const move=a.k==='d6'?{movingId:cc.id,e:loc(a)}:a.k==='fighter'?{movingId:a.id,destinations:adj(loc(a)).filter(n=>fits(a,n))}:{}
       options.push({...opt(label,{a,op:'free'},a.k,'Free · '+name(a),value),op:'free',free:true,actionId:a.id,...move})
     }
     if(spent)options.push({...opt('End turn',{op:'end'},null,'',3),op:'end'});
     else for(let h of p.hand){
       const keep=mode==='b'&&['bn2','bn5','d19'].includes(h.k)?1.5:0
       let push=(label,op,score,e,a,sub='')=>options.push({...opt(label,{h,op,e,a},a?.k||h.k,sub,op==='play'?score:score-keep),hand:h.id,e,op,actionId:a?.id});
       for(let e of nums.filter(e=>e===cur||e===ce||C[h.k].t==='Event'&&here(e,i).some(y=>y.k==='d12'))){
         if(fits(h,e,i)){
           const value=mode==='b'?blackPlayScore(h,e,i):h.k==='s8'&&purgedBy(i).length?11:h.k==='s4'?8:e===cur?(unit(h)?6:3):2
           const queue=h.k==='d5'||h.k==='d6'?queuePlay(h.k,e):null
           push('Play in '+era(e),'play',value,e,null,queue?queue.blocked||queue.sub:e===cur?'Current Era':'Remote play')
         }
       }
       if(!discardable(h))continue;
       if(zone(i)&&fits(cc,cur,i))push('Deploy '+name(cc),'deploy',diverted?10:7,cur,cc,era(cur)+' · +2 Power');
       if(ce>=0)for(let e of adj(ce).filter(e=>fits(cc,e))){
         const value=diverted?(Math.abs(goal-e)<Math.abs(goal-ce)?10:0):mode==='b'?blackMoveScore(i,ce,e):e===cur?6:1
         push('Move Commander to '+era(e),'move',value,e,cc)
       }
       for(let a of all().filter(y=>y.i===i&&!muted(y)&&y.acted!==g.round&&C[y.k].r.some(r=>r.startsWith('ACTION')))){
         const passage=a.k==='c2'||a.k==='c6'
         if((passage||repeatable(a)||blackChiefs.includes(a.k))&&!actionTargets(a,i).length)continue
         if(a.k==='b2'&&loc(a)===4)continue
         if(a.k==='p2'&&!E[loc(a)].flags.some(Boolean))continue
         if(a.k==='p6'&&(!E[loc(a)].flags[i]||!(i===side?available():adj(loc(a)).some(n=>E[n].flags[side]))))continue
         if(a.k==='s3'&&budget(a,i).length<minimum(a,i,2))continue
         if(a.k==='s5'&&!funding(1-i,loc(a)).length)continue
         if(a.k==='s6'&&!budget(a,i).length)continue
         if(a.k==='s9'&&(cur<=2||budget(a,i).length<minimum(a,i,3)))continue
         const ability=C[a.k].r.find(r=>r.startsWith('ACTION')).split(' / ').at(-1)
         const score=a.k==='bn'?10:a.k==='bp'?8:a.k==='b2'&&loc(a)<cur?7:a.k==='s5'||a.k==='s6'?7:a.k==='s3'?5:a.k==='s9'&&purgedBy(i).length>purgedBy(1-i).length?8:1
         push('Use '+name(a),'action',score,loc(a),a,passage?'Erase a friendly or opposing unit '+(a.k==='c2'?'after '+era(g.cur):'before '+era(loc(a))):ability)
       }
       if(eraseIds.length){
         push('Erase a friendly unit','erase',0,cur)
         options.at(-1).eraseIds=eraseIds
       }
       if(p.rew.includes(cur))push('Rewind to '+era(cur-1),'rewind',0.3,cur-1,{k:'x'+cur},'One use · rebuild later Queues');
       push('Discard only','discard',0)
     }
     if(!options.some(o=>o.hand)&&!spent)options.push(opt('Pass · no legal play',{op:'end'}));
     const targets=spent?[]:shardTargets(i)
     if(targets.length){
       const {name,text}=shards[p.shard]
       options.push({...opt(name,{op:'shard'},null,text),op:'shard',free:true,shard:p.shard})
     }
     let {h,op,e,a,to,eraseId}=yield* ask(i,spent?'Free abilities':'Choose a card to play or discard',options,null,{kind:'turn'});
     if(op==='end')break;
     if(op==='shard'){yield* useShard(i,targets);continue}
     if(op==='free'){
       used.add(a)
       if(a.k==='fighter'){
         a.flew=g.round
         if(to==null)yield* shift(i,a.k,[a],adj(loc(a)))
         else move(a,to,a.k)
       }
       else if(a.k==='r2')yield* erase(a,i)
       else if(a.k==='s7')yield* record(a,loc(a),i,research(a,i))
       else{log(who(i)+' uses Keeping Watch.');move(cc,loc(a))}
       continue
     }
     spent=true;
     if(op==='play'){
       show('play',h,i,e);log(who(i)+' plays '+name(h)+' in '+era(e)+'.')
       yield* record(h,e,i,play(h,e,i))
       if(nextEvent)yield* secureEvent()
     }
     else{
       log(who(i)+' discards '+name(h)+'.');yield* dest(h,i);
       // Only a physical Rewind is spent. Kairos 3.0 rewinds without one.
       if(op==='rewind'){
         const card=make('x'+cur,i)
         show('rewind',card,i,e)
         purge(card)
       }
       if(op==='discard')show('discard',h,i,cur);
       if(op==='deploy'){show('deploy',cc,i,e);place(cc,e,i);log(name(cc)+' deploys in '+era(e)+'.')}
       if(op==='move'){show('move',cc,i,e);move(cc,e)}
       if(op==='action'){show('action',a,i,loc(a));yield* record(a,loc(a),i,action(a,i))}
       if(op==='erase'){
         const cast=[]
         const friends=us(cur,i)
         const victim=eraseId==null?yield* pick(i,'Erase a friendly unit',friends,null,false,undefined,{drop:discardDrop(i)}):friends.find(x=>x.id===eraseId)
         yield* erase(victim,i,false,cast)
         if(paced&&cast.length)g.scene={kind:'release',cast,i,e:cur}
       }
       if(op==='rewind'){
         yield* rewind(i)
         if(paced)g.scene={kind:'story',source:'x'+cur,cast:[],i,e:g.cur}
       }
     }
   }
   return spent
 }
 function* battle(x,e,i){
   let j=1-i,b=E[e],k=x.k;
   const deployed=()=>row(e).filter(unit).map(publicUnit)
   if(recording){recording.kind='battle';recording.faction=i===side?'Axis':'Allies';recording.cast=deployed()}
   b.hold=i;if(E.filter(v=>v.hold===i).length>=4)win(i,'Four Battlefields under one banner.');
   switch(k){
    case 'w2':yield* spawn('fighter',2,i);break;
    case 'w4':{
      const options=[{...opt('Infantry in III',true,k,'',2),e:2,reinforce:'infantry'},{...opt('Armor in IV',false),e:3,reinforce:'armor'}]
      if(yield* ask(i,'Winter reserves',options,k))yield* spawn('infantry',2,i)
      else yield* spawn('armor',3,i)
      break
    }
    case 'w6':yield* spawn('artillery',yield* which(i,'Place Artillery',[3,4],k,false,{reinforce:'artillery'}),i);break;
    case 'w8':yield* spawn('engineer',4,i);yield* shift(i,k,us(e,i).filter(a=>a.k==='infantry'),[4],true);break;
    case 'w10':yield* spawn('paratrooper',yield* which(i,'Place Paratrooper',nums.filter(n=>n<e&&E[n].hold===j),k,false,{reinforce:'paratrooper'}),i);break
   }
   if(i===side&&g.reserve.infantry){
     const offer=(seat,title,label,k,to)=>ask(seat,title,[{...opt(label,true,k,'',2),e:to,reinforce:'infantry'},opt('Skip',false)],k)
     if(yield* offer(i,'Rapid Advance in '+era(e)+'?','Deploy two Infantry','wA',e))for(let n=0;n<2;n++)yield* spawn('infantry',e,i)
     if(e<4&&g.reserve.infantry&&(yield* offer(j,'Regroup in '+era(e+1)+'?','Deploy Infantry','wB',e+1)))yield* spawn('infantry',e+1,j)
   }
   // Reinforcements have arrived. Snapshot both sides before the first loss.
   if(recording)recording.cast=deployed()
   for(let a of us(e,i).filter(token)){
     let y=yield* pick(i,name(a)+' · '+(a.k==='artillery'?'Barrage':'Attrition · both tokens leave'),us(e,j).filter(z=>token(z)&&val(z)<=val(a)),a.k,true,undefined,{originId:a.id,drop:purgeDrop});
     if(y){
       const mutual=a.k!=='artillery'
       recording?.exchanges.push({attacker:a.id,defender:y.id,mutual})
       purge(y);if(mutual)purge(a)
     }
   }
 }
 // A paced room yields on both sides of the real card effect. No later
 // Queue entry is chosen until any nested choices and this step finish.
 const totals=()=>E.map((b,e)=>sides.map(i=>power(e,i)))
 function outcome(x,e,i,before,hands,flags,rows,recorded){
   const changes=[],arrivals=new Map()
   for(const y of all()){
     if(y===x||!unit(y)||rows.has(y))continue
     const label=who(y.i)+' gains '+name(y)+' in '+era(loc(y))
     arrivals.set(label,(arrivals.get(label)||0)+1)
   }
   for(const [label,count] of arrivals)changes.push(label+(count>1?' × '+count:''))
   for(const [y,from] of rows){
     if(!unit(y)||from===loc(y))continue
     changes.push(name(y)+(loc(y)<0?' left '+era(from):' moved to '+era(loc(y))))
   }
   if(mode==='s'){
     for(let film=recorded;film;film=film.after)for(const change of film.changes||[]){
       if(change.k==='funding')changes.push(who(change.i)+' '+(change.amount>0?'+':'')+change.amount+' Funding in '+era(change.e))
     }
     if(recorded?.restored)changes.push(name(recorded.restored)+' recovered')
   }
   for(let n of nums)for(let j of sides){
     const delta=power(n,j)-before[n][j],tokens=E[n].flags[j]-flags[n][j]
     if(delta)changes.push(who(j)+' '+(delta>0?'+':'')+delta+' Power in '+era(n))
     if(tokens)changes.push(who(j)+' '+(tokens>0?'+':'')+tokens+' token'+(Math.abs(tokens)===1?'':'s')+' in '+era(n))
   }
   for(let j of sides){
     const delta=P[j].hand.length-hands[j]
     if(delta>0)changes.push(who(j)+' +'+delta+' in hand')
   }
   if(field(x))changes.unshift(who(i)+' holds '+era(e))
   else if(g.ban.includes(x))changes.push(name(x)+' purged')
   else if(loc(x)<0){
     const owner=P.findIndex(p=>p.discard.includes(x)),q=E.findIndex(b=>b.q.includes(x))
     if(owner>=0)changes.push('Sent to '+who(owner)+'’s discard')
     else if(q>=0)changes.push('In the '+era(q)+' Queue')
   }
   return changes.length?changes.join(' · '):loc(x)>=0?'In play in '+era(loc(x)):'Effect resolved'
 }
 function* secureEvent(){
   const {x,i,e}=nextEvent,phase=g.phase
   nextEvent=null
   g.phase='Resolve'
   yield* secure(x,e,i)
   g.phase=phase
 }
 function* secure(x,e,byEames){
   const v=sides.map(i=>power(e,i)),tie=byEames==null&&x.o==null&&v[0]===v[1],i=byEames??x.o??(tie?g.init:Number(v[1]>v[0]))
   const reason=byEames!=null?'eames':x.o!=null?'owner':tie?'initiative':'power'
   if(!paced){
     yield* applyCard(x,e,i,v,tie,reason)
     if(nextEvent)yield* secureEvent()
     return
   }
   const rows=new Map(all().map(y=>[y,loc(y)]))
   const before=totals(),hands=P.map(p=>p.hand.length),flags=E.map(b=>[...b.flags])
   const r=g.resolution={id:x.id,k:x.k,o:x.o,e,i,power:v,reason,stage:'reveal'}
   yield {kind:'queue'}
   r.stage='effect'
   let final=false,recorded
   try{recorded=yield* record(x,e,i,applyCard(x,e,i,v,tie,reason))}
   catch(err){if(err!==finished)throw err;final=true}
   r.stage='result'
   r.outcome=final?g.reason:outcome(x,e,i,before,hands,flags,rows,recorded)
   if(final){r.winner=g.win;g.win=null}
   yield {kind:'queue'}
   if(final)g.win=r.winner
   delete g.resolution
   if(final)throw finished
   if(nextEvent)yield* secureEvent()
 }
 function* applyCard(x,e,i,v,tie,reason){
   show('secure',x,i,e);x.secured=g.round;log(who(i)+' Secures '+name(x)+' · '+era(e)+(reason==='eames'?' · Dr. Eames':x.o!=null?' · owner':tie?' · Initiative':' · '+v[0]+'–'+v[1]));
   if(historic(x)){
     for(let y of here(e-1,i).filter(z=>z.k==='f1'))yield* dest(y,1-i);
     if(mode==='p'&&!claimed[e][i]&&flag(e,i))claimed[e][i]=true
     if(mode==='s')gainFunding(i,e)
   }
   if(field(x)){yield* battle(x,e,i);return}
   if(x.k==='r10'){
     if(i!==side&&us(e,i).filter(assassin).length>=2)win(i,'Two Historical Assassins controlled the Ides.');return
   }
   if(x.k==='s10'&&g.cur===4){
     put(x,4)
     const [a,b]=sides.map(j=>purgedBy(j).length)
     const winner=a===b?g.init:Number(a>b)
     g.cast=purgedBy(winner).map(publicUnit)
     win(winner,'Going Public · '+a+'–'+b+' purged Revisionists. '+(a===b?'Initiative breaks the tie.':who(winner)+' lost fewer Revisionists.'))
   }
   let resolved
   if(x.k==='p10'){
     resolved=false
     if(available()){
       const tokenSide=yield* ask(i,'Peace of Augsburg · place one token',[opt('Protestant Pamphlet',side,'pam','',i===side?4:0),opt('Papal Bull',1-side,'bull','',i!==side?4:0)],x.k)
       resolved=flag(yield* which(i,'Place the token',nums,x.k),tokenSide)
     }
     for(let j of sides)if(E.filter(b=>b.flags[j]>b.flags[1-j]).length>=3)win(j,'Token majorities in three Eras at the Peace of Augsburg.')
   }else{
     let to=e;
     if(assassin(x)){
       if(i===side){
         const condemn={...opt('Purge',true,'rA','',9),drop:purgeDrop}
         if(yield* ask(i,'Purge '+name(x)+' for Hail Caesar?',[condemn,opt('Play unit',false)],'rA',{movingId:x.id})){
           if(recording)recording.condemned=true
           purge(x)
           return
         }
       }else{
         const ce=loc(P[i].chief)
         if(ce>=0&&ce!==e)to=yield* ask(i,'Secret Meetings',[
           {...opt('Play in '+era(ce),ce,'rB','',2),e:ce},
           {...opt('Play in '+era(e),e),e}
         ],'rB',{movingId:x.id})
       }
     }
     resolved=yield* play(x,to,i,tie)
     if(mode==='b'&&i===side&&isCitizen(x))yield* record({k:'bA'},e,i,cleanSlate(e))
   }
   if(C[x.k].t==='Event'){
     // Hired Muscle resolves after the Event. A bodyguard can replace a
     // Brute here, too. Never fold this cast into the triggering action.
     const removed=[],parent=recording
     recording=null
     try{
       for(const y of all().filter(z=>z.k==='d9'))yield* erase(y,y.i,false,removed)
     }finally{recording=parent}
     if(paced&&removed.length){
       appendScene({kind:'aftermath',source:'d9',location:x.k,cast:removed,e,i},g.scene||parent)
     }
   }
   return resolved
 }
 const eligible=x=>x&&x.secured!==g.round&&(!['r10','p10'].includes(x.k)||g.cur===4);
 function pursue(from,to){
   const moves=[]
   for(const x of row(from).filter(y=>y.k==='d2')){
     if(!muted(x)&&move(x,to)&&paced)moves.push({...publicUnit(x),from,to})
   }
   if(!moves.length)return
   const {id,i}=moves[0]
   const film={kind:'story',source:'d2',sourceId:id,i,e:to,moves,cast:[],arrivals:[],losses:[],exchanges:[]}
   // Erasing the final Commander during cleanup may already have staged
   // a film on this step. Preserve that shot and follow it in the new Era.
   appendScene(film)
 }
 function* carryFunding(from,to){
   for(const i of [g.init,1-g.init]){
     const coins=funding(i,from),n=coins.length
     if(!n)continue
     const options=Array.from({length:n+1},(_,j)=>{
       const count=n-j
       return {...opt(count?'Move '+count+' Funding':'Leave all here',count,'funding',era(from)+' → '+era(to),count===n?5:1),count}
     })
     const count=yield* ask(i,'Carry Funding to '+era(to)+'?',options,'funding',{carry:{id:coins[0].id,to}})
     if(!count)continue
     const film=story('funding',from,i)
     for(const coin of coins.slice(0,count)){
       place(coin,to,i)
       film.moves.push({...publicUnit(coin),from,to,via:'funding'})
     }
     log(who(i)+' moves '+count+' Funding from '+era(from)+' to '+era(to)+'.')
     appendScene(film)
   }
 }
 function finishTrips(){
   // Kairos 2.0 plays once on activation. The later purge is rules-only.
   for(const target of delayed)if(loc(target)>=0)purge(target)
   delayed.clear()
 }
 function* resolve(){
   g.phase='Resolve';let e=g.cur;
   for(let x;(x=E[e].q.find(eligible));)yield* secure(x,e);
   for(let n of nums)if(n!==e&&row(n).some(cmd)&&eligible(E[n].q[0]))yield* secure(E[n].q[0],n);
   if(mode==='b')yield* record({k:'bB'},e,1-side,livingRecord(e))
   g.phase='Cleanup';
   if(mode==='b'&&e===4&&g.init!==side)win(1-side,'The Preservationist has Initiative at cleanup in Era V.')
   if(mode==='s')finishTrips()
   for(const x of all().filter(y=>y.temporary))dismiss(x)
   for(let i of [g.init,1-g.init]){
     let ce=loc(P[i].chief);
     if(ce<0)continue;
     while(us(ce,i).length){
       let x=yield* ask(i,'Cleanup · erase friendly units in '+era(ce)+'?', [opt('Finish cleanup',null,null,'Keep remaining units',10),...us(ce,i).map(x=>opt('Erase '+name(x),x,x.k))],null,{drop:discardDrop(i)});
       if(!x)break;yield* commandErase(x,i,P[i].chief.k)
     }
   }
   if(e<4&&(mode==='b'||!E[e].q.length||E[e].q.some(x=>field(x)&&x.secured===g.round))){
     // Only forward advancement skips empty Queues. A Rewind still names
     // its destination, and a nonempty Queue may contain already Secured cards.
     let next=e+1
     while(mode!=='b'&&next<4&&!E[next].q.length){
       log(era(next)+' skipped · empty Queue.')
       next++
     }
     if(mode==='p'){
       for(let n=0;n<E[e].flags[side];n++)flag(next,side);
       // Snapshot the Bulls in the closing Era before flipping. A new
       // Bull never triggers a second conversion during the same closing.
       const bulls=E[e].flags[1-side]
       for(let n=0;n<bulls;n++)flip(e,side)
     }
     if(mode==='s')yield* carryFunding(e,next)
     pursue(e,next)
     g.cur=next
   }
   g.init=1-g.init;g.round++
 }
 function* run(){
   try{
     while(true){
       g.phase='Play';log('Round '+g.round+' · '+era(g.cur)+' · '+who(g.init)+' has Initiative.');
       sides.forEach(i=>draw(i,5));let i=g.init,passes=0;
       while(P.some(p=>p.hand.length)&&passes<2){
         let len=P[i].hand.length;
         const spent=len&&(yield* turn(i))
         if(!spent)passes++;else passes=0;
         i=1-i
       }
       yield* resolve();
       if(mode!=='b'&&!P.some(p=>p.deck.length+p.hand.length+p.discard.length)&&!E.some(b=>b.q.some(eligible))){g.win=2;g.reason='Both decks and Queues are exhausted.';return}
       if(!P.some(p=>p.deck.length+p.hand.length+p.discard.length))yield* ask(g.init,'Both decks are empty',[opt('Resolve next round',true)])
     }
   }catch(err){if(err!==finished)throw err}
 }
 const it=run();let prompt=it.next().value;
 function view(i){
   let data={...g,P:P.map((p,j)=>({...p,deck:p.deck.length,hand:i===j?p.hand:p.hand.length,historicalInHand:p.hand.filter(historic).length,deployed:loc(p.chief),zone:zone(j)})),E:E.map((b,e)=>({...b,power:sides.map(v=>power(e,v)),rows:b.rows.map(x=>({...x,power:val(x),muted:muted(x)}))})),prompt:prompt?.kind==='queue'||prompt?.i===i?prompt:prompt?{i:prompt.i}:null};
   return structuredClone(data)
 }
 function step(index){
   g.serial++;g.effects=[];delete g.scene;prompt=it.next(index).value;return true
 }
 return {view,
   choose(i,index){
     if(!prompt?.opts||i!==prompt.i)return false
     if(Array.isArray(index)){
       if(prompt.orderEra==null||index.length!==prompt.opts.length)return false
       const ids=new Set(prompt.opts.map(o=>o.cardId))
       for(const id of index)if(!ids.delete(id))return false
     }else if(index&&typeof index==='object'){
       const {index:n,to,eraseId}=index
       if(!Number.isInteger(n))return false
       const option=prompt.opts[n]
       if(eraseId!==undefined){
         if(to!==undefined||!Number.isInteger(eraseId)||!option?.eraseIds?.includes(eraseId))return false
       }else if(!Number.isInteger(to)||!option?.destinations?.includes(to))return false
     }else if(!Number.isInteger(index)||!prompt.opts[index])return false
     return step(index)
   },
   advance(serial){
     if(prompt?.kind!=='queue'||serial!==g.serial)return false
     return step()
   },
   get prompt(){return prompt}
 }
}
