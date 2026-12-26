import {cards as C} from './cards.js';
import {scenarios as S,pool,chiefs,starter,game,validSet,nums,eras,era,unit,fixed,field,cmd} from './engine.js';
import {roomCode,connect} from './room.js';
const $=s=>document.querySelector(s),root=$('#app'),dlg=$('#dialog'), esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={
 add:'M12 4v16M4 12h16',door:'M13 3h7v18h-7M3 12h13m-6-6 6 6-6 6',
 bot:'M3 3l5 1 12 12-4 4L4 8zM14 18l4-4m-1 3 5 5M21 3l-5 1-3 3m-6 6-3 3 4 4 3-3M2 22l5-5m-2-3 5 5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 cards:'M7 18l-3 1L1 6l9-2m7 2 3-1 3 13-4 1M8 6h9v14H8z',
 close:'M5 5l14 14M5 19 19 5',arrow:'M3 12h17m-7-7 7 7-7 7',back:'M21 12H4m7-7-7 7 7 7',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 copy:'M8 8h12v13H8zM4 16V3h12', link:'M10 14l4-4M9 7l2-2a5 5 0 0 1 8 8l-2 2m-2 2-2 2a5 5 0 0 1-8-8l2-2',
 check:'M3 12l6 6L21 6',time:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v6l3 2',
 crown:'M3 7l5 4 4-7 4 7 5-4-2 11H5zM5 21h14',list:'M6 6h15M6 12h15M6 18h15M2 6h.5M2 12h.5M2 18h.5',
 flag:'M5 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',eye:'M1 12Q12-4 23 12 12 28 1 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 info:'M12 7v.5M12 11v6M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const btn=(a,t,cl='',attrs='')=>'<button type="button" data-a="'+a+'" class="'+cl+'" '+attrs+'>'+t+'</button>';
const pic=(k,cl='')=>'<img alt="" draggable="false" class="'+cl+'" src="assets/'+k+'.webp">';
const faceURL=(k,owner=me)=>'faces/'+k+(owner===1&&/^[dx]\d+$/.test(k)?'-red':'')+'.webp';
const face=(k,owner=me)=>'<img class="face'+(C[k].t==='Battlefield'?' wideface':'')+'" alt="'+esc(C[k].n)+'" src="'+faceURL(k,owner)+'" draggable="false">';
const tag=t=>'<span class="tag">'+t+'</span>', disabled=v=>v?'disabled':'', tip=t=>'title="'+esc(t)+'" aria-label="'+esc(t)+'"';
const dialog=(html,cl='')=>{dlg.className=cl;dlg.innerHTML=btn('close',icon('close'),'corner',tip('Close'))+html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const title=(t,k)=>tag(k)+'<h2>'+t+'</h2>';
let msgTimer;
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('#toast').classList.remove('on'),3300)}
let audio,muted=localStorage.rwMute==='1';
function sound(done=false){
 if(muted)return;
 try{audio??=new AudioContext();let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;
 o.type='sine';o.frequency.setValueAtTime(done?950:410,t);o.frequency.exponentialRampToValueAtTime(done?480:170,t+.065);a.gain.setValueAtTime(.045,t);a.gain.exponentialRampToValueAtTime(.0001,t+(done?.36:.11));o.connect(a).connect(audio.destination);o.start();o.stop(t+.4)}catch{}
}
const coin=()=>crypto.getRandomValues(new Uint32Array(1))[0], rand=a=>a[coin()%a.length];
let screen='home',practice=false,me=0,code='',net=null,status='',mode='f',side=0,init=0,chief='c1',picks=[...starter],names=['',''],sets=[null,null],mine=false,engine=null,view=null,filter='Deck',offer=null,botTimer,guestInfo=null,roundId=0;
const other=()=>1-me, label=i=>esc(names[i]||['Blue','Red'][i]), role=i=>mode==='f'?'Revisionist':C[mode+(side===i?'A':'B')].n;
const settings=()=>btn('sound',icon(muted?'mute':'sound'),'bare',tip(muted?'Enable sounds':'Mute sounds'))+btn('full',icon('full'),'bare',tip('Fullscreen (F)'));
const header=(extra='')=>'<header>'+btn('home','<img src="mark.svg" alt=""> Rewound','brand')+extra+'<div class="tools">'+btn('guide',icon('book')+'<span>How to play</span>','bare',tip('How to play'))+settings()+'</div></header>';
function home(){
 screen='home';document.body.className='home';
 root.innerHTML='<div class="border"></div><div class="topbar">'+btn('guide',icon('book')+' How to play','bare')+btn('archive',icon('cards')+' Card archive','bare')+'<div class="tools">'+settings()+'</div></div>'+
 '<section class="hero"><div class="seal"><i></i><img alt="" src="mark.svg"><i></i></div><h1>Rewound</h1><div class="subtitle">History belongs to the victor.</div><div class="buttons">'+
 btn('create',icon('add')+'Create room','gold','id="create"')+btn('join',icon('door')+'Join room','outline','id="join"')+
 btn('practice',icon('bot')+'Practice against AI','bare practice','id="practice"')+
 '</div></section><footer><span>Two players</span><b>◆</b><span>Four scenarios</span><b>◆</b><span>Five eras</span></footer>';
}
function nameField(){return '<label>Display name<input id="name" maxlength="18" placeholder="Revisionist" autocomplete="nickname" value="'+esc(localStorage.rwName||'')+'"></label>'}
function joinForm(c=''){
 dialog(title('Join a room','Online duel')+'<form id="joinform">'+nameField()+'<label>Room code<input id="room" autocomplete="off" placeholder="ABC123" maxlength="8" value="'+esc(c)+'" required></label><button class="gold wide">Join room '+icon('arrow')+'</button></form>');
 $('#joinform').onsubmit=e=>{e.preventDefault();const k=$('#room').value.trim().toUpperCase();if(!/^[A-Z2-9]{6}$/.test(k)){$('#room').setCustomValidity('Enter the six-character room code.');$('#room').reportValidity();return}rememberName(1);dlg.close();startRoom(k,1)};
 $('#room').oninput=()=>$('#room').setCustomValidity('');(c?$('#name'):$('#room')).focus()
}
function rememberName(i){names[i]=$('#name').value.trim().slice(0,18)||['Blue','Red'][i];if($('#name').value.trim())localStorage.rwName=names[i];else localStorage.removeItem('rwName')}
function scenarios(ai){
 screen='scenarios';practice=ai;document.body.className='inner';
 root.innerHTML=header()+'<section class="shell"><div class="pagehead">'+title('Choose a scenario',ai?'Practice · Single player':'Create room · Online duel')+'</div><div class="scenarios">'+
 Object.entries(S).map(([k,[n,date,goal,img]],i)=>btn('scenario:'+k,pic(img)+'<div>'+tag('0'+(i+1)+' &nbsp; / &nbsp; '+date)+'<h3>'+n+'</h3><p>'+goal+'</p></div>','scenario '+(mode===k?'picked':''))).join('')+
 '</div><div class="proceed">'+nameField()+btn('begin',ai?'Choose deck '+icon('arrow'):'Create room '+icon('arrow'),'gold')+'</div></section>'
}
function resetLobby(){chief='c1';picks=[...starter];mine=false;sets=[null,null];offer=null;engine=null;view=null;guestInfo=null}
function startRoom(k,i){
 resetLobby();me=i;code=k;side=coin()%2;init=coin()%2;
 if(!i){names[1]=practice?'The Archivist':'';roundId=coin()}
 if(practice){status='Practice';screen='setup';return setup()}
 screen=i?'connecting':'setup';status='Connecting…';setup();
 net=connect(code,i===0,s=>{
   status=s;
   if(screen==='battle'){updateConnection();if(s==='Connected'&&engine)sync();else if(s!=='Connected')toast(s)}
   else setup()
 },receive)
}
function receive(m){
 if(!me){
  if(m.type==='sync'){sync();return}
  if(m.id!==roundId)return
  if(m.type==='name'&&!engine&&typeof m.n==='string'&&m.n.trim()){names[1]=m.n.slice(0,18);if(!engine)setup();sync();return}
  if(m.type==='ready'&&!engine&&validSet(m)&&names[1]){
   if(sets[0]?.chief===m.chief){net.send({type:'taken'});return}
   sets[1]={chief:m.chief,picks:m.picks,name:names[1]};
   if(!mine&&chief===m.chief)chief=chiefs.find(k=>k!==m.chief);
   checkStart()
  }
  if(m.type==='move'&&engine&&m.serial===view.serial)act(1,m.index);
  if(m.type==='end'&&engine)finish(1,m.what)
 }else{
  if(m.type==='taken'){toast('That Commander was claimed. Choose another.');mine=false;setup()}
  if(m.type==='lobby'&&S[m.mode]){
   if(roundId!==m.id){mine=false;dlg.close();view=null;chief='c2';offer=null}
   roundId=m.id;side=m.side;init=m.init;mode=m.mode;names[0]=m.name;guestInfo=m.chief;
   if(!m.joined)net.send({type:'name',id:roundId,n:names[1]});
   if(guestInfo===chief)chief=chiefs.find(k=>k!==guestInfo);
   mine=m.ready;screen='setup';setup()
  }
  if(m.type==='state'&&m.v){roundId=m.id;offer=m.offer;mode=m.v.mode;side=m.v.side;names=m.v.P.map(p=>p.name);refresh(m.v)}
 }
}
function sync(){
 if(!net||me)return;
 net.send(engine?{type:'state',id:roundId,v:engine.view(1),offer}:{type:'lobby',id:roundId,side,init,mode,name:names[0],joined:!!names[1],ready:!!sets[1],chief:sets[0]?.chief})
}
function updateConnection(){const el=$('#connection');if(el){el.textContent=status;el.classList.toggle('online',status==='Connected'||practice||status==='Room open')}}
const indicator=()=>'<span id="connection" class="tag"></span>';
function setup(){
 document.body.className='inner';
 if(screen==='connecting'){root.innerHTML=header()+'<div class="waiting">'+title(code,'Joining room')+indicator()+btn('leave','Back to menu','outline')+'</div>';updateConnection();return}
 let scroll=window.scrollY;
 const taken=me?guestInfo:sets[1]?.chief;
 const lobby=practice?tag('Practice duel'):'<div class="roomstrip">'+btn('copy',tag('Room')+'<strong>'+code+'</strong>'+icon('copy'),'code',tip('Copy room code'))+btn('link',icon('link')+' Invite link','bare')+indicator()+'</div>';
 let objective=mode==='f'?S.f[2]:C[mode+(side===me?'A':'B')].r.at(-1);
 root.innerHTML=header()+'<section class="shell build"><div class="lobby">'+lobby+'<div>'+tag('Opponent')+' <b>'+esc(names[other()]||'Waiting for player…')+'</b> '+(taken?icon('check'):'')+'</div></div>'+
 (!practice&&!me?'<p class="roomtip">Share the code or invite link with one friend. Keep this tab open until the duel ends.</p>':'')+
 '<div class="mission">'+pic(S[mode][3])+'<div>'+tag(role(me)+' · '+(init===me?'You have Initiative':'Opponent has Initiative'))+'<h2>'+S[mode][0]+'</h2><p>'+esc(objective)+'</p></div>'+btn('objective',icon('flag')+' Briefing','outline')+'</div>'+
 '<div class="sectionhead"><h3>Choose a Commander</h3>'+tag('01 / 02')+'</div><div class="chiefs">'+chiefs.map(k=>btn('chief:'+k,pic(k)+'<strong>'+C[k].n+'</strong><span>'+(k===taken?'Chosen by opponent':C[k].r[0].split(' / ')[1])+'</span>','chief '+(k===chief?'picked':''),disabled(mine||k===taken))).join('')+'</div>'+
 '<p class="ability"><b>'+C[chief].n+' · </b>'+C[chief].r[1]+'</p>'+
 '<div class="sectionhead"><h3>Build your deck</h3>'+btn('preset','Starter deck','bare')+tag('02 / 02')+'</div><p>Choose 10 cards. Tap a card to inspect it or change your selection.'+(mode==='p'?' '+C[me===side?'luther':'pope'].n+' joins as your eleventh card.':'')+'</p>'+
 '<div class="pool">'+pool.map(k=>btn('detail:'+k,face(k)+'<span>'+C[k].n+'</span>'+(picks.includes(k)?icon('check'):''),'poolcard '+(picks.includes(k)?'picked':''))).join('')+'</div></section>'+
 '<div class="ready"><div><b>'+picks.length+' / 10</b> cards · '+C[chief].n+'</div>'+btn('ready',mine?'Waiting for opponent…':practice?'Start duel '+icon('arrow'):'Ready up '+icon('check'),'gold',disabled(mine||picks.length!==10||me&&status!=='Connected'))+'</div>';
 updateConnection();window.scrollTo(0,scroll)
}
function ready(){
 if(mine||picks.length!==10)return;
 const set={name:names[me],chief,picks:[...picks]};mine=true;
 if(me){net.send({type:'ready',id:roundId,...set});setup();return}
 sets[0]=set;if(practice)sets[1]={name:names[1],chief:rand(chiefs.filter(k=>k!==chief)),picks:[...starter]};
 checkStart()
}
function checkStart(){
 if(!sets.every(Boolean)){setup();sync();return}
 engine=game(mode,sets,side,init,coin());publish()
}
function publish(){
 refresh(engine.view(0));sync();
 if(practice&&view.prompt?.i===1){
   clearTimeout(botTimer);botTimer=setTimeout(()=>{
     let opts=engine.prompt.opts;
     const score=o=>o.score+Math.random()*1.8+(o.op==='play'&&['f7','f10','r4','r5','r7','r9','pope','luther'].includes(o.k)?6:0)+(o.op==='move'&&mode==='w'&&view.E[o.e].hold!==1?4:0);
     let best=opts.map((o,i)=>[score(o),i]).sort((a,b)=>b[0]-a[0])[0][1];act(1,best)
   },740)
 }
}
// Animate public movement without delaying the game engine or exposing either deck.
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
function point(el,x,y){
 const r=el?.getBoundingClientRect()
 if(!r||!r.width)return {x,y}
 return {x:Math.min(innerWidth-18,Math.max(18,r.left+r.width/2)),y:Math.min(innerHeight-18,Math.max(18,r.top+r.height/2))}
}
function fly(effect,start,delay){
 const {k,o,i,e,id,kind}=effect
 if(!C[k])return
 const target=document.querySelector('[data-piece="'+Number(id)+'"]')||document.querySelector('[data-a="era:'+Number(e)+'"] .lane.'+color(i))
 const end=kind==='discard'?point($('.profile.'+color(i)+' .piles'),innerWidth/2,70):point(target,innerWidth/2,innerHeight*.38)
 const center={x:innerWidth/2,y:innerHeight*.46}
 const origin=start||point($('.profile.'+color(i)),center.x,60)
 const img=document.createElement('img')
 img.alt='';img.className='flight '+color(i);img.src=faceURL(k,o??i)
 document.body.append(img)
 const at=(p,scale,angle)=>'translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')'
 const erase=kind==='erase',compact=kind==='secure'||erase
 const animation=img.animate(erase?[
   {transform:at(origin,.5,0),opacity:1},{transform:at(origin,.72,-4),opacity:.9,offset:.45},{transform:at({x:origin.x,y:origin.y-60},.18,9),opacity:0}
 ]:[
   {transform:at(origin,.42,i===me?-9:9),opacity:.3},
   {transform:at(center,1,-2),opacity:1,offset:.34},
   {transform:at(center,1,0),opacity:1,offset:.62},
   {transform:at(end,.26,5),opacity:0}
 ],{duration:compact?480:670,delay,easing:'ease-in-out'})
 animation.onfinish=animation.oncancel=()=>img.remove()
 if(target&&!erase)target.animate([{filter:'brightness(1)'},{filter:'brightness(1.85)'},{filter:'brightness(1)'}],{duration:360,delay:delay+(compact?340:485)})
}
function refresh(v){
 const old=view,changed=!old||v.serial!==old.serial||v.win!==old.win
 const animate=changed&&motion()&&!document.hidden&&v.win===null
 const effects=animate&&old?(v.effects||[]):[]
 const origins=effects.map(f=>{
   const query=f.kind==='secure'?'[data-queue="'+Number(f.id)+'"]':f.kind==='play'||f.kind==='discard'?'[data-a="hand:'+Number(f.id)+'"]':'[data-piece="'+Number(f.id)+'"]'
   const el=$(query)
   return el?point(el,innerWidth/2,innerHeight*.35):null
 })
 view=v;
 if(changed){
   if(dlg.open)dlg.close()
   document.querySelectorAll('.flight').forEach(el=>el.remove())
   if(v.prompt?.i===me)sound(true)
 }
 if(screen!=='battle')window.scrollTo(0,0)
 screen='battle';document.body.className='battle';board(old?.cur!==v.cur)
 if(animate){
   const ids=new Set(old?.P[me].hand.map(x=>x.id)||[])
   let deal=0
   for(const x of v.P[me].hand)if(!ids.has(x.id)){
     const el=$('[data-a="hand:'+x.id+'"]')
     el?.animate([{transform:'perspective(600px) translate(-60px,45px) rotateY(80deg) rotate(-9deg)',opacity:0},{transform:'none',opacity:1}],{duration:370,delay:deal++*62,easing:'ease-out',fill:'backwards'})
   }
   effects.forEach((f,i)=>fly(f,origins[i],Math.min(i*245,980)))
 }
 if(changed&&v.prompt?.i===me&&v.prompt.kind!=='turn'&&v.win===null){
   setTimeout(()=>{if(view?.serial===v.serial&&screen==='battle'&&!dlg.open)showOptions()},effects.length?520:0)
 }
}

function act(i,index){if(view.win!==null||!engine)return;if(engine.choose(i,index)){publish()}}
function choose(index){
 if(!view||view.prompt?.i!==me||!view.prompt.opts[index]||view.win!==null)return;
 if(!practice&&status!=='Connected'){toast('Waiting for the room to reconnect.');return}
 dlg.close();if(me)net.send({type:'move',index,serial:view.serial,id:roundId});else act(0,index)
}
function finish(i,what){
 if(view.win!==null)return;
 if(what==='draw'&&!practice&&offer!==1-i){offer=i;publish();return}
 if(what==='decline'){offer=null;publish();return}
 if(!['resign','draw'].includes(what))return;
 clearTimeout(botTimer);
 const end={win:what==='draw'?2:1-i,reason:what==='draw'?'The duel ended in a draw.':names[i]+' conceded the duel.',prompt:null};
 const base=engine;engine={view:n=>({...base.view(n),...end})};publish()
}
function leave(){
 net?.close();net=null;clearTimeout(botTimer);dlg.close();names=['',''];resetLobby();practice=false;me=0;code='';roundId=0;history.replaceState(null,'',location.pathname);home()
}


function preview(k,owner=me){
 let c=C[k];return '<article class="inspect">'+face(k,owner)+'<div>'+tag(c.t+(c.p!==null?' · '+c.p+' Power':''))+'<h2>'+esc(c.n)+'</h2>'+c.r.map(t=>t.toUpperCase()===t&&t.length<80?tag(esc(t)):'<p>'+esc(t)+'</p>').join('')+'</div></article>'
}
function detail(k,owner=me){
 if(!C[k])return;let selected=picks.includes(k);
 dialog(preview(k,owner)+(screen==='setup'&&pool.includes(k)&&!mine?btn('toggle:'+k,selected?'Remove from deck':picks.length>=10?'Remove another card first':'Add to deck','gold wide',disabled(!selected&&picks.length>=10)):''),'detail')
}
function guide(){
 dialog(title('How to play','Field manual')+'<div class="how">'+[
 ['Choose your side','Pick a scenario and one of six unique Commanders. Take ten cards from the shared selection. The Reformation adds your Objective’s figure. Each player draws five.'],
 ['Spend one card per turn','Play into the Current Era or your Commander’s Era. Or discard to deploy or move your Commander, activate an Action, erase a friendly unit, or Rewind. Erased tokens must be purged and immediately return to the shared reserve. Up to three Revisionists per side per Era.'],
 ['Secure the Queue','Once both hands are empty, resolve the Current Era, then one top card in each other Commander Era. Higher Power Secures a shared card. Initiative breaks ties. Player cards always go to their owner. Each card can be Secured only once per round.'],
 ['Change the past','Rewind one Era using its matching single-use card. Later rows return to their Queues in play order. Inspect an Era anytime to view its Queue and both sides.'],
 ['Win your scenario','Use the flag to check your Objective. Resolve choices as they appear. During cleanup you can erase friendly units with your Commander. Initiative passes and each side draws five more.']
 ].map(([n,t],i)=>'<div><b>0'+(i+1)+'</b><section><h3>'+n+'</h3><p>'+t+'</p></section></div>').join('')+'</div><a class="outline wide" href="rules.pdf" target="_blank" rel="noopener">Open full rulebook ↗</a>','large')
}
function archive(){
 let groups={Deck:pool,Commanders:chiefs,Rewinds:['x1','x2','x3','x4'],France:['f','revolutionary'],Rome:['r'],WWII:['w','infantry','armor','engineer','artillery','paratrooper','fighter'],Reformation:['p','luther','pope','pam','bull']},ids=groups[filter];
 if(ids[0].length===1)ids=[...Array.from({length:10},(_,i)=>ids[0]+(i+1)),...ids[0]==='f'?[]:[ids[0]+'A',ids[0]+'B'],...ids.slice(1)];
 dialog(title('Card archive','Field manual')+'<nav>'+Object.keys(groups).map(f=>btn('filter:'+f,f,filter===f?'picked':'')).join('')+'</nav><div class="library">'+ids.map(k=>btn('read:'+k,face(k)+'<b>'+esc(C[k].n)+'</b>')).join('')+'</div>','large')
}
function objective(){
 let n=me===side?'A':'B';
 dialog(title(S[mode][0],'Objective · '+role(me))+'<p>'+S[mode][2]+'</p>'+(mode==='f'?preview('f10'):preview(mode+n)+preview(mode+(n==='A'?'B':'A')))+(view?'<p>Purged · '+(view.ban.map(x=>esc(C[x.k].n)).join(', ')||'None')+'</p><p>'+Object.entries(view.reserve).map(([k,n])=>C[k].n+' × '+n).join(' · ')+'</p>':''),'large')
}
const color=i=>i===0?'blue':i===1?'red':'';
function listCard(x,sub=''){
 return btn('detail:'+x.k+':'+(x.o??me),face(x.k,x.o)+'<span><b>'+esc(C[x.k].n)+'</b><small>'+esc(sub)+'</small></span>'+(unit(x)?'<strong>'+(x.power??C[x.k].p)+'</strong>':''),'linecard '+color(x.i??x.o))
}
function queueFace(x,j){
 return '<span class="position">'+(x.secured===view.round?'✓ ':'')+String(j+1).padStart(2,'0')+(j===0?' · Top':'')+'</span>'+face(x.k,x.o)
}
function inspectEra(n){
 const b=view.E[n];
 const line=i=>'<div><h4 class="'+color(i)+'">'+label(i)+' · '+b.power[i]+' Power</h4>'+b.rows.filter(x=>x.i===i).map(x=>listCard(x,'Row '+x.row+(x.acted===view.round?' · Action used':'')+(x.muted?' · Silenced':'')+(x.spy===view.round?' · Double Agent (−2× Power this round)':''))).join('')+(b.flags[i]?listCard({k:i===side?'pam':'bull',i},'× '+b.flags[i]):'')+'</div>';
 const cards=b.q.map((x,index)=>{
   const desc=[x.o!=null?names[x.o]+'’s card':field(x)&&b.hold!=null?'Held by '+names[b.hold]:'Shared',fixed(x)?'Protected':'',x.secured===view.round?'Secured this round':''].filter(Boolean).join(' · ');
   return btn('zoom:'+n+':'+index,queueFace(x,index)+'<small>'+esc(desc)+'</small>','expanded',tip('Inspect '+C[x.k].n))
 }).join('');
 dialog(tag('Face-up Queue · '+b.q.length+' cards')+'<h2>'+era(n)+(view.cur===n?' · Current':'')+'</h2><div class="spread">'+(cards||'<p>Queue empty</p>')+'</div><div class="rowdetail">'+line(other())+line(me)+'</div>','large era-view')
}
function showOptions(){
 const p=view?.prompt;
 if(!p||p.i!==me||p.kind==='turn'||view.win!==null)return;
 const caption=p.source?C[p.source].n:era(view.cur)+' · '+view.phase;
 const sources=p.opts.map(o=>o.k?{k:o.k,o:o.owner}:o.e!=null?view.E[o.e].q[0]:null)
 const shared=sources[0]&&sources.every(x=>x?.k===sources[0].k)&&!p.opts.some(o=>o.cardId!=null||o.e!=null)
 const full=p.opts.map((o,i)=>{
   let x=sources[i];
   if(shared||!x)return '';
   return btn('choose:'+i,face(x.k,x.o??me)+'<span>'+esc(o.label)+'</span>'+(o.sub?'<small>'+esc(o.sub)+'</small>':''),'pickcard',tip(o.label+' '+(o.sub||'')))
 }).join('')
 const rest=p.opts.map((o,i)=>shared||!sources[i]?choice(o,i,false):'').join('')
 const ref=shared?sources[0].k:!full?p.source:null;
 dialog(title(esc(p.title),esc(caption))+(full?'<div class="spread options">'+full+'</div>':'')+
 '<div class="alternatives">'+(ref?face(ref):'')+'<div>'+rest+btn('close',icon('eye')+' View board','bare')+'</div></div>','large decision')
}

function player(i){
 let p=view.P[i],mine=i===me;
 return '<div class="profile '+color(i)+'">'+btn('detail:'+p.chief.k,pic(p.chief.k),'avatar',tip(C[p.chief.k].n))+'<div><b>'+label(i)+(mine?' · You':'')+(view.init===i?' <em title="Initiative">◆</em>':'')+'</b><small>'+C[p.chief.k].n+' · '+(p.zone?'Command Zone':p.deployed<0?'In Queue':era(p.deployed))+'</small></div>'+
 btn('piles:'+i,icon('cards')+(mine?p.hand.length:p.hand)+' · '+p.deck+' · '+p.discard.length,'bare piles',tip('Hand · Deck · Discard'))+'</div>'
}
function pile(i){
 let p=view.P[i];dialog(title(label(i),'Card piles')+tag(p.deck+' in deck · '+(i===me?p.hand.length:p.hand)+' in hand')+'<h4>Rewinds remaining</h4>'+p.rew.map(n=>listCard({k:'x'+n},'From '+era(n))).join('')+'<h4>Discard · '+p.discard.length+'</h4>'+p.discard.map(x=>listCard(x)).join(''))
}
function timeline(b,n){
 function lane(i){
   let row=b.rows.filter(x=>x.i===i),s=row.slice(-4).map(x=>'<span class="piece" data-piece="'+x.id+'">'+face(x.k,x.o)+(unit(x)?'<i>'+x.power+'</i>':'')+'</span>').join('');
   return '<div class="lane '+color(i)+'"><strong>'+b.power[i]+'</strong>'+s+(row.length>4?'<small>+'+(row.length-4)+'</small>':'')+(b.flags[i]?'<small>◆ '+b.flags[i]+'</small>':'')+'</div>'
 }
 return btn('era:'+n,'<div class="erahead"><span>'+era(n)+'</span>'+(n===view.cur?tag('Current'):b.hold!=null?'<span class="'+color(b.hold)+'">'+icon('flag')+'</span>':icon('eye'))+'</div>'+lane(other())+
 '<div class="queue'+(b.q.length>2?' deep':'')+'">'+(b.q.length?b.q.map((x,j)=>'<div class="queued" data-queue="'+x.id+'">'+queueFace(x,j)+'</div>').join(''):'<small>Queue empty</small>')+'</div>'+lane(me),'era '+(n===view.cur?'current':''),tip('Inspect '+era(n)+' · '+b.q.length+' in Queue'))
}
function choice(o,index,withFace=true){
 return btn('choose:'+index,(withFace&&o.k?face(o.k,o.owner??me):'')+'<span>'+esc(o.label)+(o.sub?'<small>'+esc(o.sub)+'</small>':'')+'</span>'+icon('arrow'),'choice '+(o.op==='play'?'positive':''))
}
function handDetail(id){
 let h=view.P[me].hand.find(x=>x.id===id);if(!h)return;
 let opts=view.prompt?.opts||[],buttons=pred=>opts.map((o,i)=>o.hand===id&&pred(o)?choice(o,i):'').join('');
 let plays=buttons(o=>o.op==='play'),discards=buttons(o=>o.op!=='play');
 dialog('<div class="handfocus">'+face(h.k,h.o)+'<div>'+tag(C[h.k].t+(unit(h)?' · '+C[h.k].p+' Power':''))+'<h2>'+esc(C[h.k].n)+'</h2>'+(plays?'<h4>Play card</h4>'+plays:'')+(discards?'<h4>Discard this card to…</h4>'+discards:'')+(!plays&&!discards?'<p>'+(view.prompt?.i===me?'No available play for this card.':'Waiting for your turn.')+'</p>':'')+'</div></div>','large move-picker')
}
function board(focusEra=false){
 const v=view,p=v.prompt,active=p?.i===me,current=v.cur,over=v.win!==null;
 let left=focusEra?undefined:$('.timeline')?.scrollLeft,handScroll=$('.hand')?.scrollLeft||0;
 let heads='<div class="matchhead">'+btn('objective',icon('flag')+S[mode][0],'bare')+(practice?'':btn('copy',code+icon('copy'),'bare'))+indicator()+'</div>';
 let pick=active&&p.kind!=='turn',opts=pick?btn('options',icon('cards')+' View choices','gold reopen'):active?p.opts.map((o,i)=>!o.hand?choice(o,i):'').join(''):'';
 let info=over?'Duel ended':active?(pick?p.title:'Your turn'):label(p.i)+' is deciding…';
 let hint=active&&!pick?'Select a hand card to play or discard.':!active?'You can inspect cards and Queues while you wait.':'';
 root.innerHTML=header(heads)+'<div class="table"><div class="roundbar">'+player(other())+'<div class="phase">'+tag('Round '+String(v.round).padStart(2,'0')+'  /  '+v.phase)+'<b>'+era(current)+'</b></div>'+player(me)+'</div>'+
 '<div class="timeline">'+v.E.map(timeline).join('')+'</div>'+
 '<div class="eventbar">'+btn('log',icon('list')+'<span>'+esc(v.log[0])+'</span>','bare')+btn('objective',icon('flag')+' '+role(me),'bare')+btn('menu','Menu','bare')+'</div>'+
 (offer===other()?'<div class="notice">Opponent offers a draw '+btn('end:draw','Accept','outline')+btn('end:decline','Decline','outline')+'</div>':'')+
 '<div class="lower"><div class="hand">'+v.P[me].hand.map(x=>btn('hand:'+x.id,face(x.k,x.o),'handcard '+color(me),tip(C[x.k].n))).join('')+(v.P[me].hand.length?'':'<p>Hand empty</p>')+'</div>'+
 '<aside class="'+(active?'active':'')+'">'+(p?.source?btn('detail:'+p.source,icon('info')+C[p.source].n,'bare source'):'')+'<h3>'+(active||over?esc(info):info)+'</h3><small>'+hint+'</small>'+opts+'</aside></div></div>';
 updateConnection();
 const timelineEl=$('.timeline');timelineEl.scrollLeft=left??(timelineEl.children[current].offsetLeft-timelineEl.offsetLeft);$('.hand').scrollLeft=handScroll;
 if(over)result()
}
function result(){
 const v=view;
 dialog(title(v.win===2?'Stalemate':v.win===me?'Victory':'Defeat','Round '+v.round+' · '+S[mode][0])+'<p>'+esc(v.reason)+'</p>'+(me?'<p>The host can start a rematch.</p>':btn('again','Play again','gold wide'))+btn('leave','Main menu','outline wide'))
}
function menu(){
 if(view.win!==null)return result();
 dialog(title('Duel menu',practice?'Practice':code)+btn('guide','How to play','outline wide')+btn('archive','Card archive','outline wide')+btn('end:draw',offer===me?'Draw offered':'Offer a draw','outline wide')+btn('confirm','Concede','outline wide')+btn('leave','Leave room','bare wide'))
}
function logbook(){dialog(title('Duel history','Newest first')+'<ol>'+view.log.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>')}
async function copy(link){let text=link?location.origin+location.pathname+'?room='+code:code;try{await navigator.clipboard.writeText(text);toast(link?'Invite link copied':'Room code copied')}catch{dialog(title('Share room','Invite a friend')+'<input readonly value="'+esc(text)+'">');dlg.querySelector('input').select()}}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('Fullscreen unavailable'))}
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input'))fullscreen()});
document.addEventListener('click',e=>{
 if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left){dlg.close();return}
 let b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 let [a,k,arg]=b.dataset.a.split(':');if(a!=='sound')sound();
 switch(a){
 case 'home':if(screen==='battle')menu();else if(['setup','connecting'].includes(screen))dialog(title('Leave this room?','Return to menu')+btn('leave','Leave room','gold wide'));else leave();break;
 case 'leave':leave();break;
 case 'sound':muted=!muted;localStorage.rwMute=+muted;b.innerHTML=icon(muted?'mute':'sound');b.title=muted?'Enable sounds':'Mute sounds';b.setAttribute('aria-label',b.title);sound();break;
 case 'full':fullscreen();break;
 case 'create':case 'practice':scenarios(a==='practice');break;
 case 'scenario':mode=k;document.querySelectorAll('.scenario').forEach(x=>x.classList.toggle('picked',x===b));break;
 case 'begin':rememberName(0);window.scrollTo(0,0);startRoom(practice?'':roomCode(),0);break;
 case 'join':joinForm();break;
 case 'guide':guide();break;
 case 'objective':objective();break;
 case 'close':dlg.close();break;
 case 'archive':archive();break;
 case 'filter':filter=k;archive();break;
 case 'read':dialog(preview(k)+btn('archive','Back to archive','outline wide'),'detail');break;
 case 'detail':detail(k,arg===undefined?me:+arg);break;
 case 'toggle':if(!mine){if(picks.includes(k))picks=picks.filter(x=>x!==k);else if(picks.length<10)picks.push(k);dlg.close();setup()}break;
 case 'chief':chief=k;setup();break;
 case 'preset':if(!mine){picks=[...starter];setup()}break;
 case 'ready':ready();break;
 case 'copy':case 'link':copy(a==='link');break;
 case 'piles':pile(+k);break;
 case 'options':showOptions();break;
 case 'zoom':{
   const x=view.E[+k].q[+arg];
   if(x)dialog(preview(x.k,x.o)+btn('era:'+k,'Back to '+era(+k)+' Queue','outline wide'),'detail');
   break
 }
 case 'era':inspectEra(+k);break;
 case 'hand':handDetail(+k);break;
 case 'choose':choose(+k);break;
 case 'log':logbook();break;
 case 'menu':menu();break;
 case 'confirm':dialog(title('Concede the duel?','End match')+btn('end:resign','Concede','gold wide')+btn('close','Cancel','outline wide'));break;
 case 'end':dlg.close();if(me)net.send({type:'end',what:k,id:roundId});else finish(0,k);break;
 case 'again':dlg.close();resetLobby();roundId=coin();init=coin()%2;side=coin()%2;screen='setup';setup();sync();break;
 }
});
window.addEventListener('beforeunload',e=>{if(!practice&&view&&view.win===null&&!me){e.preventDefault();e.returnValue=''}});
window.render_game_to_text=()=>JSON.stringify({screen,code,status,mode,me,chief,picks,view});
let canvas=$('#dust'),ctx=canvas.getContext('2d'),clock=0;
function particles(t){
 if(screen!=='home'||document.hidden)return;
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
 ctx.clearRect(0,0,innerWidth,innerHeight);
 for(let j=0;j<68;j++){let y=(j*137+t*.009*(1+j%4))%innerHeight;ctx.fillStyle='rgba(255,206,122,'+(.23+.22*Math.sin(t*.001+j))+')';ctx.beginPath();ctx.arc((j*467+Math.sin(t*.00045+j)*22)%innerWidth,innerHeight-y,.5+j%4*.33,0,7);ctx.fill()}
}
window.advanceTime=ms=>particles(clock+=ms);
function animate(t){if(t-clock>35){particles(t);clock=t}requestAnimationFrame(animate)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(animate);
home();const linkCode=new URLSearchParams(location.search).get('room');if(linkCode&&/^[A-Z2-9]{6}$/.test(linkCode))joinForm(linkCode);

