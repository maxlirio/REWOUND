import {cards as C} from './cards.js?v=2';
export const eras=['I','II','III','IV','V'], nums=[0,1,2,3,4], sides=[0,1];
export const scenarios={
 f:['The French Revolution','1789 – 1794','Control Robespierre and erase him with Fall of Robespierre in the same Era.','f2'],
 r:['The Ides of March','44 BC','Protectors must purge three Historical Assassins. The Republic needs two in Era V when it Secures The Ides of March.','r5'],
 w:['World War II','1940 – 1945','Capture and hold four of the five Battlefields at once. Send your Commander to retake lost ground.','w9'],
 p:['The Protestant Reformation','1415 – 1555','Hold a token majority in at least three Eras when Peace of Augsburg resolves.','p1']
};
export const pool=Array.from({length:20},(_,i)=>'d'+(i+1)), chiefs=pool.slice(0,6).map(k=>k.replace('d','c')), starter=[2,3,4,6,7,8,9,13,14,19].map(i=>'d'+i);
export const era=e=>'Era '+eras[e], unit=x=>C[x.k].p!==null, cmd=x=>chiefs.includes(x.k), rev=x=>cmd(x)||pool.includes(x.k)&&unit(x), historic=x=>!cmd(x)&&!pool.includes(x.k)&&!['pam','bull'].includes(x.k), assassin=x=>C[x.k].t==='Historical Assassin', field=x=>C[x.k].t==='Battlefield', fixed=x=>field(x)||['p10','r10'].includes(x.k), token=x=>['revolutionary','infantry','armor','fighter','engineer','artillery','paratrooper'].includes(x.k);
const repeatable=x=>x.k==='d11'||x.k==='d15';
const name=x=>C[x.k].n, adj=e=>nums.filter(i=>Math.abs(e-i)===1), rm=(a,x)=>{let i=a.indexOf(x);if(i>=0)a.splice(i,1)}, total=a=>a.reduce((s,v)=>s+v,0);
export function validSet(c){
 return !!c&&typeof c==='object'&&!Array.isArray(c)&&chiefs.includes(c.chief)&&
   Number.isInteger(c.rewind)&&c.rewind>=1&&c.rewind<=4&&
   Array.isArray(c.picks)&&c.picks.length===10&&new Set(c.picks).size===10&&c.picks.every(k=>pool.includes(k))
}
export function game(mode,players,side,init,seed,{paced=false}={}){
 if(!Object.hasOwn(scenarios,mode)||!players.every(validSet)||players[0].chief===players[1].chief)throw Error('Invalid setup');
 // Alternate only completed shots. Keep the shuffle RNG independent of cinematics.
 let fromRight=!!(seed&1)
 let uid=0,make=(k,o=null)=>({k,o,id:++uid}),rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const P=players.map(({name,chief,picks,rewind},i)=>({name,chief:make(chief,i),hand:[],deck:shuffle([...picks.map(k=>make(k,i)),...mode==='p'?[make(i===side?'luther':'pope')]:[]]),discard:[],rew:[rewind]}));
 const E=nums.map(i=>({q:[make(mode+(i*2+1)),make(mode+(i*2+2))],rows:[],flags:[0,0],hold:null}));

 const g={mode,side,P,E,stats:sides.map(()=>({play:0,secure:0,rewind:0,action:0})),init,cur:0,round:1,phase:'Play',log:[],win:null,reason:'',ban:[],effects:[],reserve:mode==='w'?{infantry:8,armor:2,fighter:2,artillery:2,engineer:2,paratrooper:2}:mode==='f'?{revolutionary:4}:{},serial:0};
 const log=s=>{g.log.unshift(s);g.log.length=Math.min(70,g.log.length)},who=i=>P[i].name, all=()=>E.flatMap(b=>b.rows), row=e=>E[e]?.rows||[], here=(e,i)=>row(e).filter(x=>x.i===i), us=(e,i)=>here(e,i).filter(unit), loc=x=>E.findIndex(b=>b.rows.includes(x)), zone=i=>loc(P[i].chief)===-1&&!E.some(b=>b.q.includes(P[i].chief));
 const muted=x=>x.silence>=g.round||historic(x)&&unit(x)&&here(loc(x),1-x.i).some(a=>a.k==='p9'&&!(a.silence>=g.round));
 const val=x=>{let e=loc(x);return x.zero===g.round||x.silence>=g.round?0:((C[x.k].p||0)+(historic(x)&&unit(x)&&E[e]?.flags[x.i]>0&&here(e,x.i).some(b=>b.k==='p8')?1:0))};
 const power=(e,i)=>total(us(e,i).map(val))+here(e-1,i).filter(x=>['f1','r2'].includes(x.k)).length+2*here(e,i).filter(x=>x.bonus>=g.round).length;
 const fits=(x,e,i=x.i)=>!!E[e]&&(!rev(x)||here(e,i).filter(a=>rev(a)&&a!==x).length<3);
 // A public scene is assembled after the last nested choice, never from
 // the prompt options. Keep private draws and rejected targets out of it.
 let recording=null
 function* record(x,e,i,iterator){
   // Stalker has no entrance film. Its only cue is the successful move
   // at the end of an Era, including when it first enters through a Queue.
   if(!paced||cmd(x)||token(x)||x.k==='d2')return yield* iterator
   const previous=recording
   const film=recording={kind:'story',source:x.k,sourceId:x.id,i,e,cast:[],moves:[],arrivals:[],losses:[],exchanges:[]}
   const flags=E.map(b=>[...b.flags])
   let complete=false
   try{yield* iterator;complete=true}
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
       g.scene=film
     }
   }
 }
 // Only public plays and revealed cards are sent to the other browser.
 function show(kind,x,i,e){
   if(Object.hasOwn(g.stats[i],kind))g.stats[i][kind]++
   if(recording&&['erase','purge'].includes(kind))recording.losses.push({...publicUnit(x),kind})
   g.effects.push({kind,k:x.k,id:x.id,o:x.o,i,e})
 }
 function draw(i,n){let p=P[i];while(n--){if(!p.deck.length)p.deck=shuffle(p.discard.splice(0));if(p.deck.length)p.hand.push(p.deck.shift())}}
 function remove(x){for(let b of E){rm(b.q,x);rm(b.rows,x);if(b.rows.length){let min=Math.min(...b.rows.map(a=>a.row));if(min>1)for(let a of b.rows)a.row-=min-1}}for(let p of P){rm(p.hand,x);rm(p.deck,x);rm(p.discard,x)}}
 function place(x,e,i){remove(x);x.i=i;x.row=Math.max(0,...here(e,1-i).map(a=>a.row))+1;row(e).push(x)}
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
   g.win=i;g.reason=reason;log(reason);throw finished}
 const finished=Symbol();
 function purge(x){const e=loc(x);if(e>=0&&unit(x))show('purge',x,x.i,e);remove(x);if(token(x))g.reserve[x.k]++;else if(!cmd(x))g.ban.push(x);log(name(x)+(token(x)?' returned to the reserve.':' purged.'));if(mode==='r'&&g.ban.filter(assassin).length>=3)win(side,'Three Historical Assassins purged.')}
 function put(x,e,top=false){remove(x);let q=E[e].q;if(top)q.unshift(x);else q.splice(q.length-Number(!!q.length&&fixed(q.at(-1))),0,x)}
 function* dest(x,i,to='discard',e){
   if(to!=='Queue'&&token(x)&&(yield* yes(i,'Return '+name(x)+' to the reserve?','Purge token','Keep in '+to,x.k)))return purge(x)
   remove(x);
   if(cmd(x)){if(to==='Queue'&&(yield* yes(x.o,'Rewind '+name(x)+' into '+era(e)+'?','Join Queue','Command Zone',x.k)))put(x,e,true);return}
   if(to==='Queue')put(x,e,true);else if(to==='hand')P[i].hand.push(x);else if(to==='deck')P[i].deck.unshift(x);else P[x.o??i].discard.push(x)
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
     if(yield* yes(a.i,'Protect '+name(x)+' with '+name(a)+'?',a.k==='p5'?'Move back':'Erase '+name(a),'Decline',a.k)){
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
 function* ask(i,title,opts,source=null,kind='choice'){
   if(!opts.length)return null;
   let index=yield {i,title,source,kind,opts:opts.map(({v,...o})=>v?.id!=null?{...o,cardId:v.id,owner:v.o}:o)};
   return opts[index].v
 }
 function* yes(i,title,y='Yes',n='Skip',k,score=2){return yield* ask(i,title,[opt(y,true,k,'',score),opt(n,false)],k)}
 function* pick(i,title,list,src,skip=false,score=x=>x.i===i?1:3){
   if(!list.length)return null
   let opts=list.map(x=>({...opt(name(x),x,x.k,loc(x)<0?'':era(loc(x))+' · '+who(x.i)+(unit(x)?' · '+val(x)+' power':''),score(x)),owner:x.o,cardId:x.id}));
   if(skip)opts.push(opt('Skip',null,null,'',1));if(opts.length===1&&['d16','d17'].includes(src)){log(title+' · '+name(list[0]));return list[0]}
   return yield* ask(i,title,opts,src)
 }
 function* which(i,title,list,k,skip=false){
   if(!list.length)return null;if(list.length===1&&!skip)return list[0];
   let opts=list.map(e=>({...opt(era(e),e,null,E[e].q[0]?name(E[e].q[0]):'Empty Queue',e===g.cur?3:2),e}));if(skip)opts.push(opt('Skip',null));return yield* ask(i,title,opts,k)
 }
 function* shift(i,k,list,targets,skip=false){
   let targetsOf=x=>targets.filter(e=>e!==loc(x)&&fits(x,e)),x=yield* pick(i,'Move a unit',list.filter(x=>targetsOf(x).length),k,skip);
   if(x){let to=yield* which(i,'Move '+name(x)+' to',targetsOf(x),k);move(x,to,k)}
 }
 function* spawn(k,e,i){if(!E[e]||!g.reserve[k])return;g.reserve[k]--;const x=make(k);yield* play(x,e,i);recording?.arrivals.push({...publicUnit(x),e})}
 function* rearrange(i,e,k){
   let es=k==='d16'?[e,...adj(e)].sort().filter(a=>E[a].q.length&&!fixed(E[a].q[0])):null;
   let list=es?es.map(a=>E[a].q[0]):E[e].q.filter(x=>!fixed(x)),ordered=[];
   while(list.length){let x=yield* pick(i,es?'Choose the top card for '+era(es[ordered.length]):'Choose position '+(ordered.length+1)+' from the top',list,k);rm(list,x);ordered.push(x)}
   if(es)es.forEach((a,j)=>E[a].q[0]=ordered[j]);else E[e].q.splice(0,ordered.length,...ordered)
 }
 function* play(x,e,i,tie=false){
   if(!fits(x,e,i)){yield* dest(x,i);log('Revisionist limit reached in '+era(e)+'.');return}
   place(x,e,i);if(!muted(x))yield* effect(x.k,x,e,i,tie)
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
   const own=us(e,i),foe=us(e,j),units=row(e).filter(unit),targets=foe.filter(y=>okErase(y,i)),take=(s,l,skip=false)=>pick(i,s,l,k,skip),eraseOne=function*(list,skip=false){return yield* erase(yield* take('Choose a unit to erase',list,skip),i)},lose=()=>dest(x,i),army=l=>l.filter(token);
   switch(k){
    case 'd1':yield* erase(yield* take('Erase an Event in '+era(e),row(e).filter(z=>C[z.k].t==='Event')),i);break;
    case 'd3':case 'f6':draw(i,2);a=yield* take(k==='d3'?'Return a card to the top of your deck':'Discard one card',P[i].hand.filter(z=>k==='d3'||z.k!=='f7'));if(a)yield* dest(a,i,k==='d3'?'deck':'discard');if(k==='d3')yield* lose();break;
    case 'd4':a=yield* take('Set opposing Power to zero',foe);if(a){a.zero=g.round;if(recording)recording.mark=publicUnit(a)};yield* lose();break;
    case 'd5':if(q.length&&!fixed(q[0])){
      let options=adj(e).filter(n=>E[n].q.length&&!fixed(E[n].q[0])).map(n=>({...opt('Swap with '+era(n),n,E[n].q[0].k,name(E[n].q[0])),cardId:E[n].q[0].id,owner:E[n].q[0].o}));
      if(q.length>1&&!fixed(q.at(-1)))options.push({...opt('Swap top and bottom',e,q.at(-1).k,name(q.at(-1))),cardId:q.at(-1).id,owner:q.at(-1).o});
      t=yield* ask(i,'Swap '+name(q[0]),options,k);
      if(t===e)[q[0],q[q.length-1]]=[q.at(-1),q[0]];else if(t!=null)[q[0],E[t].q[0]]=[E[t].q[0],q[0]]
    }break;
    case 'd6':if(e>0&&q.length&&!fixed(q[0])&&(yield* yes(i,'Send '+name(q[0])+' to '+era(e-1)+'?','Move card','Keep here',k)))put(q[0],e-1,true);break;
    case 'd7':
      yield* erase(yield* take('Choose a unit to erase',targets),i,false,cast)
      scene('assassin');break;
    case 'd8':yield* shift(i,k,units,nums);yield* lose();break;
    case 'd10':
      for(let z of own)if(loc(z)===e)yield* erase(z,i,false,cast)
      scene('bomb');yield* lose();break;
    case 'd13':yield* shift(i,k,units,adj(e));break;
    case 'd14':a=yield* take('Send to the bottom of this Queue',foe);if(a)yield* dest(a,j,'Queue',e);if(a&&q.includes(a)){put(a,e);cast.push(publicUnit(a));scene('lance')}break;
    case 'd16':case 'd17':yield* rearrange(i,e,k);break;
    case 'd18':
      a=yield* take('Copy an ON PLAY ability',own.filter(y=>y!==x&&rev(y)&&!echo.includes(y)&&C[y.k].r[0].startsWith('ON PLAY')))
      if(a){
        if(recording)recording.copied=publicUnit(a)
        yield* effect(a.k,x,e,i,false,[...echo,a])
      }
      break;
    case 'd19':g.init=i;purge(x);break;
    case 'd20':case 'r3':{
      const options=(k==='d20'?row(e):all().filter(y=>y.i===j))
        .filter(y=>C[y.k].t==='Legacy')
        .map(y=>opt(name(y),y,y.k,era(loc(y))+' · '+who(y.i),y.i===i?0:2))
      if(k==='r3')options.push(opt('+2 Power through next round','bonus',k,'',3))
      else for(const seat of sides)if(b.flags[seat]){
        const key=seat===side?'pam':'bull'
        options.push({...opt('Erase '+C[key].n,seat,key,who(seat),seat===i?0:2),flag:e+'-'+seat})
      }
      a=yield* ask(i,k==='d20'?'Erase a Legacy in '+era(e):'Choose a Legacy or effect',options,k)
      if(a==='bonus')x.bonus=g.round+1
      else if(typeof a==='number'){
        b.flags[a]--
        log((a===side?'Protestant Pamphlet':'Papal Bull')+' erased and returned to the reserve.')
      }else if(a)yield* erase(a,i)
      break
    }
    case 'f2':yield* spawn('revolutionary',e,i);yield* spawn('revolutionary',e,i);yield* dest(x,j);break;
    case 'revolutionary':if(q.length>1&&!fixed(q[0])&&(yield* yes(i,'Move '+name(q[0])+' to the bottom?','Move card','Keep on top',k)))put(q[0],e);break;
    case 'f4':yield* eraseOne(targets);if(e===4)purge(x);else put(x,e+1,true);break;
    case 'r9':case 'f5':if(e>0)yield* shift(i,k,foe,[e-1]);break;
    case 'f7':if(yield* eraseOne(own.filter(y=>y!==x),true))yield* eraseOne(targets);break;
    case 'f8':
      // Capture actual targets across nested protection choices, never the requested victim.
      if(tie){
        for(let z of units)if(loc(z)===e)yield* erase(z,i,false,cast)
      }else{
        a=yield* take('Purge an opposing unit',foe.filter(y=>!cmd(y)&&y.k!=='f7'))
        if(a){cast.push(publicUnit(a));purge(a)}
      }
      scene('terror',tie)
      purge(x);break;
    case 'f9':yield* shift(i,k,us(e-1,i),[e],true);break;
    case 'f10':a=own.find(y=>y.k==='f7');if(a&&(yield* erase(a,i)))win(i,'Robespierre fell under your control.');put(x,4);break;
    case 'r4':a=yield* take('Recruit a Historical unit',P[i].discard.filter(y=>historic(y)&&unit(y)),true);if(a){yield* play(a,e,i);recording?.arrivals.push({...publicUnit(a),e})}break;
    case 'r6':yield* shift(i,k,units,nums.slice(0,e),true);break;
    case 'r7':yield* shift(i,k,all().filter(unit),[e]);break;
    case 'r8':a=yield* take('Silence a Historical Assassin',all().filter(assassin));if(a){a.silence=g.round+1;if(recording)recording.mark=publicUnit(a)};break;
    case 'w1':yield* spawn('infantry',e,i);a=yield* take('Return a token to hand',army(us(e,i)),true);if(a){if(recording)recording.mark=publicUnit(a);yield* dest(a,i,'hand')}break;
    case 'w3':yield* spawn('armor',e,i);yield* shift(i,k,army(us(e-1,i)),[e],true);break;
    case 'w5':yield* spawn('fighter',e,i);if(e>0)yield* shift(i,k,army(foe),[e-1],true);break;
    case 'w7':yield* spawn('paratrooper',e,i);yield* spawn('engineer',e+1,i);break;
    case 'w9':yield* spawn('infantry',e,i);yield* spawn('artillery',e,i);yield* shift(i,k,army(all().filter(y=>y.i===i&&loc(y)<e)),[e],true);break;
    case 'engineer':yield* shift(i,k,army(adj(e).flatMap(n=>us(n,i))),[e],true);break;
    case 'p3':a=yield* ask(i,'Move a token into '+era(e),adj(e).flatMap(n=>sides.filter(v=>E[n].flags[v]).map(v=>({...opt(era(n)+' · '+who(v),[n,v],v===side?'pam':'bull'),flag:n+'-'+v}))).concat(opt('Skip',null)),k);if(a){E[a[0]].flags[a[1]]--;b.flags[a[1]]++}break;
    case 'p4':a=yield* take('Choose a unit for the Diet of Worms',targets);if(a){if(recording)recording.mark=publicUnit(a);t=yield* which(j,'Flip a token to save '+name(a)+'?',adj(e).filter(n=>E[n].flags[j]),k,true);if(t!=null)flip(t,j);else yield* erase(a,i)}break;
    case 'p7':{
      let count=v=>here(e,v).filter(y=>C[y.k].t==='Legacy').length+b.flags[v];if(count(i)>count(j))yield* spread(i,nums,k);else draw(i,1);break}
   }
 }

 function* spread(i,es,k){
   if(i===side&&!available())return
   let e=yield* which(i,'Choose an Era for '+(i===side?'a Pamphlet':'a conversion'),es.filter(e=>i===side||E[e].flags[1-i]),k);
   if(e!=null)i===side?flag(e,i):flip(e,1-i)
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
   if(x.k==='d11')return E[e].q.filter(y=>!historic(y))
   if(x.k==='d15')return us(e,i).filter(historic)
   return passageTargets(x,i)
 }
 function* action(x,i){
   let e=loc(x),k=x.k,a,t,j=1-i;
   const own=us(e,i),foe=us(e,j).filter(y=>okErase(y,i)),select=(s,l,skip=false)=>pick(i,s,l,k,skip);
   if(!repeatable(x))x.acted=g.round
   log(who(i)+' activates '+name(x)+'.')
   const commanded=target=>commandErase(target,i,k)
   switch(k){
    case 'c1':
      a=yield* select('Archive a friendly unit',all().filter(y=>unit(y)&&y.i===i&&loc(y)<g.cur),true);if(a){t=loc(a);yield* commanded(a);yield* commanded(yield* select('Archive a second unit',us(t,i),true))}break;
    case 'c2':case 'c6':
      a=yield* select(name(x)+' · Erase a friendly or opposing unit',passageTargets(x,i))
      if(a){
        t=loc(a);yield* commanded(a)
        if(loc(x)>=0&&fits(x,t)&&(yield* yes(i,'Move '+name(x)+' to '+era(t)+'?','Move','Stay',k)))move(x,t)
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
      a=yield* select('Transfer a friendly Historical unit',actionTargets(x,i))
      if(a){
        place(a,e,j)
        if(recording)recording.mark=publicUnit(a)
        log(who(j)+' gains control of '+name(a)+'.')
        const discard=yield* pick(j,'Discard one card',P[j].hand.filter(y=>y.k!=='f7'),k)
        if(discard){
          yield* dest(discard,j)
          show('discard',discard,j,e)
          log(who(j)+' discards '+name(discard)+'.')
        }
      }
      break
    case 'paratrooper':yield* shift(i,k,[x],nums.filter(n=>!us(n,i).length));break;
    case 'p6':if(E[e].flags[i])yield* spread(i,adj(e),k);break;
    case 'p2':case 'pope':{
     let opts=sides.filter(v=>E[e].flags[v]).map(v=>({...opt('Flip '+(v===side?'Pamphlet':'Bull'),v,v===side?'pam':'bull','',v===i?0:2),flag:e+'-'+v}));
     if(k==='pope')for(let y of foe)opts.push(opt('Erase '+name(y),y,y.k));
     a=yield* ask(i,'Choose a target',opts,k)
     if(typeof a==='number'){
       flip(e,a)
       if(k==='p2'){
         draw(i,1)
         yield* dest(x,j)
         show('discard',x,j,e)
         log(name(x)+' goes to '+who(j)+'’s discard.')
       }
     }else if(a)yield* erase(a,i)
     break
    }
   }
 }
 function* rewind(i){
   rm(P[i].rew,g.cur);g.cur--;log(who(i)+' rewinds to '+era(g.cur)+'.');
   for(let e=g.cur+1;e<5;e++){
     E[e].hold=null;
     for(let x of [...row(e)].reverse().sort((a,b)=>b.row-a.row))yield* dest(x,x.i,'Queue',e)
   }
 }
 function* turn(i){
   const p=P[i],cc=p.chief,cur=g.cur;
   let used=new Set(),spent=false;
   const free=()=>all().filter(x=>x.i===i&&!used.has(x)&&!muted(x)&&(
     x.k==='r2'||x.k==='d6'&&loc(cc)>=0&&loc(cc)!==loc(x)&&fits(cc,loc(x))||
     x.k==='fighter'&&!spent&&x.flew!==g.round))
   while(!spent||free().length){
     let options=[],ce=loc(cc)
     for(const a of free()){
       const label=a.k==='fighter'?'Air support':a.k==='r2'?'Erase '+name(a):'Move Commander to '+era(loc(a))
       options.push({...opt(label,{a,op:'free'},a.k,'Free · '+name(a),0.3),op:'free',free:true,actionId:a.id})
     }
     if(spent)options.push({...opt('End turn',{op:'end'},null,'',3),op:'end'});
     else for(let h of p.hand){
       let push=(label,op,score,e,a,sub='')=>options.push({...opt(label,{h,op,e,a},a?.k||h.k,sub,score),hand:h.id,e,op,actionId:a?.id});
       for(let e of nums.filter(e=>e===cur||e===ce||C[h.k].t==='Event'&&here(e,i).some(y=>y.k==='d12'))){
         if(fits(h,e,i))push('Play in '+era(e),'play',e===cur?(unit(h)?6:3):2,e,null,e===cur?'Current Era':'Remote play')
       }
       if(h.k==='f7')continue;
       if(zone(i)&&fits(cc,cur,i))push('Deploy '+name(cc),'deploy',7,cur,cc,era(cur)+' · +2 Power');
       if(ce>=0)for(let e of adj(ce).filter(e=>fits(cc,e)))push('Move Commander to '+era(e),'move',e===cur?6:1,e,cc);
       for(let a of all().filter(y=>y.i===i&&!muted(y)&&y.acted!==g.round&&C[y.k].r.some(r=>r.startsWith('ACTION')))){
         const passage=a.k==='c2'||a.k==='c6'
         if((passage||repeatable(a))&&!actionTargets(a,i).length)continue
         if(a.k==='p2'&&!E[loc(a)].flags.some(Boolean))continue
         if(a.k==='p6'&&(!E[loc(a)].flags[i]||!(i===side?available():adj(loc(a)).some(n=>E[n].flags[side]))))continue
         const ability=C[a.k].r.find(r=>r.startsWith('ACTION')).split(' / ').at(-1)
         push('Use '+name(a),'action',1,loc(a),a,passage?'Erase a friendly or opposing unit '+(a.k==='c2'?'after '+era(g.cur):'before '+era(loc(a))):ability)
       }
       if(us(cur,i).length)push('Erase a friendly unit','erase',0,cur);
       if(p.rew.includes(cur))push('Rewind to '+era(cur-1),'rewind',0.3,cur-1,{k:'x'+cur},'One use · rebuild later Queues');
       push('Discard only','discard',0)
     }
     if(!options.some(o=>o.hand)&&!spent)options.push(opt('Pass · no legal play',{op:'end'}));
     let {h,op,e,a}=yield* ask(i,spent?'Free abilities':'Choose a card to play or discard',options,null,'turn');
     if(op==='end')break;
     if(op==='free'){
       used.add(a)
       if(a.k==='fighter'){a.flew=g.round;yield* shift(i,a.k,[a],adj(loc(a)))}
       else if(a.k==='r2')yield* erase(a,i)
       else{log(who(i)+' uses Keeping Watch.');move(cc,loc(a))}
       continue
     }
     spent=true;
     if(op==='play'){show('play',h,i,e);log(who(i)+' plays '+name(h)+' in '+era(e)+'.');yield* record(h,e,i,play(h,e,i))}
     else{
       log(who(i)+' discards '+name(h)+'.');yield* dest(h,i);
       if(op==='rewind')show('rewind',{k:'x'+cur,o:i},i,e);
       if(op==='discard')show('discard',h,i,cur);
       if(op==='deploy'){show('deploy',cc,i,e);place(cc,e,i);log(name(cc)+' deploys in '+era(e)+'.')}
       if(op==='move'){show('move',cc,i,e);move(cc,e)}
       if(op==='action'){show('action',a,i,loc(a));yield* record(a,loc(a),i,action(a,i))}
       if(op==='erase'){
         const cast=[]
         yield* erase(yield* pick(i,'Erase a friendly unit',us(cur,i),null),i,false,cast)
         if(paced&&cast.length)g.scene={kind:'release',cast,i,e:cur}
       }
       if(op==='rewind'){
         yield* rewind(i)
         if(paced)g.scene={kind:'story',source:'x'+cur,cast:[],i,e:g.cur}
       }
     }
   }
 }
 function* battle(x,e,i){
   let j=1-i,b=E[e],k=x.k;
   const deployed=()=>row(e).filter(unit).map(publicUnit)
   if(recording){recording.kind='battle';recording.faction=i===side?'Axis':'Allies';recording.cast=deployed()}
   b.hold=i;if(E.filter(v=>v.hold===i).length>=4)win(i,'Four Battlefields under one banner.');
   switch(k){
    case 'w2':yield* spawn('fighter',2,i);break;
    case 'w4':if(yield* yes(i,'Winter reserves','Infantry in III','Armor in IV',k))yield* spawn('infantry',2,i);else yield* spawn('armor',3,i);break;
    case 'w6':yield* spawn('artillery',yield* which(i,'Place Artillery',[3,4],k),i);break;
    case 'w8':yield* spawn('engineer',4,i);yield* shift(i,k,us(e,i).filter(a=>a.k==='infantry'),[4],true);break;
    case 'w10':yield* spawn('paratrooper',yield* which(i,'Place Paratrooper',nums.filter(n=>n<e&&E[n].hold===j),k),i);break
   }
   if(i===side&&g.reserve.infantry){
     if(yield* yes(i,'Rapid Advance in '+era(e)+'?','Deploy two Infantry','Skip','wA'))for(let n=0;n<2;n++)yield* spawn('infantry',e,i);
     if(e<4&&g.reserve.infantry&&(yield* yes(j,'Regroup in '+era(e+1)+'?','Deploy Infantry','Skip','wB')))yield* spawn('infantry',e+1,j)
   }
   // Reinforcements have arrived. Snapshot both sides before the first loss.
   if(recording)recording.cast=deployed()
   for(let a of us(e,i).filter(token)){
     let y=yield* pick(i,name(a)+' · '+(a.k==='artillery'?'Barrage':'Attrition · both tokens leave'),us(e,j).filter(z=>token(z)&&val(z)<=val(a)),a.k,true);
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
 function outcome(x,e,i,before,hands,flags,rows){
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
 function* secure(x,e){
   const v=sides.map(i=>power(e,i)),tie=x.o==null&&v[0]===v[1],i=x.o??(tie?g.init:Number(v[1]>v[0]))
   if(!paced)return yield* applyCard(x,e,i,v,tie)
   const rows=new Map(all().map(y=>[y,loc(y)]))
   const before=totals(),hands=P.map(p=>p.hand.length),flags=E.map(b=>[...b.flags])
   const r=g.resolution={id:x.id,k:x.k,o:x.o,e,i,power:v,reason:x.o!=null?'owner':tie?'initiative':'power',stage:'reveal'}
   yield {kind:'queue'}
   r.stage='effect'
   let final=false
   try{yield* record(x,e,i,applyCard(x,e,i,v,tie))}
   catch(err){if(err!==finished)throw err;final=true}
   r.stage='result'
   r.outcome=final?g.reason:outcome(x,e,i,before,hands,flags,rows)
   if(final){r.winner=g.win;g.win=null}
   yield {kind:'queue'}
   if(final)g.win=r.winner
   delete g.resolution
   if(final)throw finished
 }
 function* applyCard(x,e,i,v,tie){
   show('secure',x,i,e);x.secured=g.round;log(who(i)+' Secures '+name(x)+' · '+era(e)+(x.o!=null?' · owner':tie?' · Initiative':' · '+v[0]+'–'+v[1]));
   if(historic(x)){
     for(let y of here(e-1,i).filter(z=>z.k==='f1'))yield* dest(y,1-i);
     if(mode==='p'&&!claimed[e][i]&&flag(e,i))claimed[e][i]=true
   }
   if(field(x)){yield* battle(x,e,i);return}
   if(x.k==='r10'){
     if(i!==side&&us(e,i).filter(assassin).length>=2)win(i,'Two Historical Assassins controlled the Ides.');return
   }
   if(x.k==='p10'){
     if(available()){
       const tokenSide=yield* ask(i,'Peace of Augsburg · place one token',[opt('Protestant Pamphlet',side,'pam','',i===side?4:0),opt('Papal Bull',1-side,'bull','',i!==side?4:0)],x.k)
       flag(yield* which(i,'Place the token',nums,x.k),tokenSide)
     }
     for(let j of sides)if(E.filter(b=>b.flags[j]>b.flags[1-j]).length>=3)win(j,'Token majorities in three Eras at the Peace of Augsburg.')
   }else{
     let to=e;
     if(assassin(x)){
       if(i===side&&(yield* yes(i,'Purge '+name(x)+' for Hail Caesar?','Purge','Play unit','rA',9))){if(recording)recording.condemned=true;purge(x);return}
       let ce=loc(P[i].chief);if(i!==side&&ce>=0&&ce!==e&&(yield* yes(i,'Secret Meetings','Play in '+era(ce),'Play in '+era(e),'rB')))to=ce
     }
     yield* play(x,to,i,tie)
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
       const primary=g.scene||parent
       primary.after={kind:'aftermath',source:'d9',location:x.k,cast:removed,e,i}
     }
   }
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
   if(!g.scene)g.scene=film
   else{
     let last=g.scene
     while(last.after)last=last.after
     last.after=film
   }
 }
 function* resolve(){
   g.phase='Resolve';let e=g.cur;
   for(let x;(x=E[e].q.find(eligible));)yield* secure(x,e);
   for(let n of nums)if(n!==e&&row(n).some(cmd)&&eligible(E[n].q[0]))yield* secure(E[n].q[0],n);
   g.phase='Cleanup';
   for(let i of [g.init,1-g.init]){
     let ce=loc(P[i].chief);
     if(ce<0)continue;
     while(us(ce,i).length){
       let x=yield* ask(i,'Cleanup · erase friendly units in '+era(ce)+'?', [opt('Finish cleanup',null,null,'Keep remaining units',10),...us(ce,i).map(x=>opt('Erase '+name(x),x,x.k))]);
       if(!x)break;yield* commandErase(x,i,P[i].chief.k)
     }
   }
   if(e<4&&(!E[e].q.length||E[e].q.some(x=>field(x)&&x.secured===g.round))){
     // Only forward advancement skips empty Queues. A Rewind still names
     // its destination, and a nonempty Queue may contain already Secured cards.
     let next=e+1
     while(next<4&&!E[next].q.length){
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
         if(len)yield* turn(i);
         if(!len||P[i].hand.length&&P[i].hand.every(x=>x.k==='f7')&&len===P[i].hand.length)passes++;else passes=0;
         i=1-i
       }
       yield* resolve();
       if(!P.some(p=>p.deck.length+p.hand.length+p.discard.length)&&!E.some(b=>b.q.some(eligible))){g.win=2;g.reason='Both decks and Queues are exhausted.';return}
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
     if(!prompt?.opts||i!==prompt.i||!Number.isInteger(index)||!prompt.opts[index])return false
     return step(index)
   },
   advance(serial){
     if(prompt?.kind!=='queue'||serial!==g.serial)return false
     return step()
   },
   get prompt(){return prompt}
 }
}
