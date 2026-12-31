import {chapterKeys,preview as previewScene,battlefields,canTarget,inScenario} from './story.js?v=25'
import {matchups,encounter} from './battle.js?v=9'
import {theater,finale} from './cinema.js?v=33'
import {shards} from './shards.js?v=3'
import {collection} from './rewards.js?v=3'
import {mixer} from './sound.js?v=7'

import {cards as C} from './cards.js?v=6';
import {scenarios as S,pool,chiefs,starter,game,validSet,nums,eras,era,unit,fixed,field,cmd,rev,assassin,blackDeck,blackChiefs,isCitizen} from './engine.js?v=34';
import {roomCode,connect} from './room.js?v=3';
import {storage} from './storage.js'
import {installControls} from './controls.js?v=3'
import {boardInput} from './board-input.js?v=7'
import {arrangeQueue} from './queue-order.js?v=1'
const $=s=>document.querySelector(s),root=$('#app'),dlg=$('#dialog'), esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={
 crystal:'M12 2l8 7-6 12-9-3L3 8zM3 8l8 3 9-2M11 11l1-9m-1 9 3 10',
 purged:'M5 3h14M5 21h14M7 3v3l3 4m7-7v3l-3 4M7 21v-3l3-4m7 7v-3l-3-4M3 19l18-14',
 film:'M3 8h18v13H3zM3 8l-1-4 18-3 1 4zM8 3l3 3m4-4 3 3M10 12l5 3-5 3z',
 tune:'M2 7h9m5 0h6M2 17h4m5 0h11M11 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M6 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 crest:'M12 2l8 3v7q0 5-8 10-8-5-8-10V5zM8 7h8l-7 9h6z',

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
const artVersion=k=>k==='s5'?'?v=3':k==='s9'||k==='bn3'?'?v=2':''
const pic=(k,cl='')=>'<img alt="" draggable="false" class="'+cl+'" src="assets/'+k+'.webp'+artVersion(k)+'">';
const updatedFaces=new Set(['s1','bull','d1','c4','r2','r10','d11','d15','d16','d20','p2','p6','p10','pA','pB'])
const team=i=>mode==='b'&&(screen==='setup'||screen==='battle')&&(i===0||i===1)?Number(i===side):i
const faceURL=(k,owner=me)=>'faces/'+k+(team(owner)===1&&/^[dx]\d+$/.test(k)?'-red':'')+'.webp'+(updatedFaces.has(k)?'?v=2':artVersion(k));
const face=(k,owner=me)=>'<img class="face'+(C[k].t==='Battlefield'?' wideface':'')+'" alt="'+esc(C[k].n)+'" src="'+faceURL(k,owner)+'" draggable="false">';
const tag=t=>'<span class="tag">'+t+'</span>', disabled=v=>v?'disabled':'', tip=t=>'title="'+esc(t)+'" aria-label="'+esc(t)+'"';
const dialog=(html,cl='')=>{clearLook();dlg.className=cl;dlg.innerHTML=btn('close',icon('close'),'corner',tip('Close'))+html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const title=(t,k)=>tag(k)+'<h2>'+t+'</h2>';
let msgTimer;
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('#toast').classList.remove('on'),3300)}
const prefs=storage('localStorage'),earned=collection(prefs)
let equipped=null,newReward=false
let muted=prefs.get('rwMute')==='1'
const cinema=theater({icon,frameQueue,muted:()=>muted,toggle:toggleSound,failed:()=>toast('Film unavailable. You can continue playing.')})
const mix=mixer(()=>muted||cinema.playing)
const sound=(done=false)=>mix.play(done?'deal':'tap',done?.25:.38)
function toggleSound(){
 muted=!muted
 prefs.set('rwMute',String(+muted))
 mix.update(muted)
 cinema.updateSound()
 for(const b of document.querySelectorAll('[data-a="sound"]')){
   b.innerHTML=icon(muted?'mute':'sound')
   b.title=muted?'Enable sounds':'Mute sounds'
   b.setAttribute('aria-label',b.title)
 }
}
const coin=()=>crypto.getRandomValues(new Uint32Array(1))[0], rand=a=>a[coin()%a.length];
let screen='home',practice=false,me=0,code='',net=null,status='',mode='f',side=0,init=0,chief='c1',picks=[...starter],rewindPick=null,names=['',''],sets=[null,null],mine=false,engine=null,view=null,filter='Deck',offer=null,botTimer,guestInfo=null,roundId=0;
const other=()=>1-me, label=i=>esc(names[i]||['Blue','Red'][i]), role=i=>mode==='f'?'Revisionist':mode==='s'?C.sA.n:C[mode+(side===i?'A':'B')].n;
const settings=()=>btn('sound',icon(muted?'mute':'sound'),'bare',tip(muted?'Enable sounds':'Mute sounds'))+btn('full',icon('full'),'bare',tip('Fullscreen (F)'));
const header=(extra='')=>'<header>'+btn('home','<img src="mark.svg" alt=""> Rewound','brand')+extra+'<div class="tools">'+btn('guide',icon('book')+'<span>How to play</span>','bare',tip('How to play'))+settings()+'</div></header>';

let films=['all','end','off'].includes(prefs.get('rwFilms'))?prefs.get('rwFilms'):'all'
let quick=prefs.get('rwQuick')==='1'
function preferences(){
 const option=(key,label,on)=>btn(key,label,on?'selected':'','aria-pressed="'+on+'"')
 return '<fieldset><legend>Films during play</legend>'+['all','end','off'].map((key,i)=>option('films:'+key,['All','Finales','Off'][i],films===key)).join('')+'</fieldset>'+
  (practice||!me?'<fieldset><legend>Queue speed</legend>'+option('speed:normal','Standard',!quick)+option('speed:fast','Quick',quick)+'</fieldset>':'')
}
function settingsMenu(){
 dialog(title('Settings','Rewound')+preferences()+btn('close','Done','gold wide'),'game-settings')
}
function enter(){
 if(!motion())return
 const items=root.querySelectorAll('.hero h1,.hero .motto,.play-row,.scenario,.captain,.roster')
 items.forEach((el,i)=>el.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:410,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards',delay:Math.min(6,i)*48}))
}
function home(){
 screen='home';document.body.className='home';particles(0)
 const action=(key,symbol,text)=>btn(key,icon(symbol)+'<span>'+text+'</span>'+icon('arrow'),'play-row','id="'+key+'"')
 root.innerHTML='<div class="topbar">'+btn('shards',icon('crystal')+'Shards <span>'+earned.count()+' / '+Object.keys(shards).length+'</span>','bare shard-link')+'<div class="tools">'+btn('settings',icon('tune'),'bare',tip('Settings'))+settings()+'</div></div>'+
 '<section class="hero"><div class="maker"><img alt="" src="mark.svg"><i></i></div><h1>Rewound</h1><div class="motto">History belongs to the victor.</div><nav aria-label="Play">'+
 action('create','crest','Create room')+action('join','door','Join room')+action('practice','bot','Practice against AI')+
 '</nav></section><nav class="shelf" aria-label="Explore">'+btn('guide',icon('book')+'How to play','bare')+btn('archive',icon('cards')+'Card archive','bare')+btn('gallery',icon('film')+'Cinema','bare films')+'</nav>'
 enter()
}
function nameField(){return '<label>Display name<input id="name" maxlength="18" placeholder="Revisionist" autocomplete="nickname" value="'+esc(prefs.get('rwName')||'')+'"></label>'}
function joinForm(c=''){
 dialog(title('Join a room','Online duel')+'<form id="joinform">'+nameField()+'<label>Room code<input id="room" autocomplete="off" placeholder="ABC123" maxlength="8" value="'+esc(c)+'" required></label><button class="gold wide">Join room '+icon('arrow')+'</button></form>');
 $('#joinform').onsubmit=e=>{e.preventDefault();const k=$('#room').value.trim().toUpperCase();if(!/^[A-Z2-9]{6}$/.test(k)){$('#room').setCustomValidity('Enter the six-character room code.');$('#room').reportValidity();return}rememberName(1);dlg.close();startRoom(k,1)};
 $('#room').oninput=()=>$('#room').setCustomValidity('');(c?$('#name'):$('#room')).focus()
}
let unnamed=false
function rememberName(i){
 const name=$('#name').value.trim().slice(0,18)
 unnamed=!name
 names[i]=name||['Blue','Red'][i]
 prefs.set('rwName',name||null)
}
const scenarioNumbers=[...eras,'VI']
function scenarios(ai){
 screen='scenarios';practice=ai;document.body.className='inner selecting';
 root.innerHTML=header()+'<section class="shell"><div class="pagehead">'+title('Choose a scenario',ai?'Practice':'Play online')+'</div><div class="scenarios">'+
 Object.entries(S).map(([k,[n,date,goal,img]],i)=>btn('scenario:'+k,'<i class="scenario-index">'+scenarioNumbers[i]+'</i><img class="vista" alt="" src="assets/scene-'+k+'.webp">'+'<div>'+tag(date)+'<h3>'+n+'</h3><p>'+goal+'</p></div>','scenario '+(mode===k?'picked':''),'aria-pressed="'+(mode===k)+'"')).join('')+
 '</div><div class="proceed">'+nameField()+btn('begin',ai?'Choose deck '+icon('arrow'):'Create room '+icon('arrow'),'gold')+'</div></section>'
 enter()
}
function resetLobby(){equipped=null;newReward=false;cinema.stop();clearTimeout(queueTimer);paused=false;chief='c1';picks=[...starter];rewindPick=null;mine=false;sets=[null,null];offer=null;engine=null;view=null;guestInfo=null}
const blackChief=i=>blackChiefs[i===side?0:1]
const pickLimit=()=>mode==='b'?5:10
const preset=(role=chief)=>mode!=='b'?[...starter]:
 role==='bn'?['d2','d7','d9','d14','d20']:['d3','d6','d8','d17','d19']
function switchSide(next){
 // Only replace an untouched starter. Never discard a player's custom picks.
 const useStarter=picks.length===5&&preset().every(k=>picks.includes(k))
 chief=next
 if(useStarter)picks=preset()
}
function assignBlackDeath(){
 chief=blackChief(me)
 picks=preset()
 if(unnamed)names[me]=me?'Guest':practice?'Player':'Host'
}
function startRoom(k,i){
 resetLobby();me=i;code=k;side=coin()%2;init=coin()%2;
 if(!i){names[1]=practice?'The Archivist':'';roundId=coin()}
 if(!i&&mode==='b')assignBlackDeath()
 if(practice){status='Practice';screen='setup';return setup()}
 screen=i?'connecting':'setup';status='Connecting…';setup();
 net=connect(code,i===0,s=>{
   status=s;
   if(screen==='battle'){
     updateConnection();updatePace();scheduleQueue()
     if(s!=='Connected')toast(s)
   }
   else {
     updateConnection()
     if(screen==='setup')updateReady()
   }
 },receive)
}
function receive(m){
 if(!me){
  if(m.type==='sync'){sync();return}
  if(m.id!==roundId)return
  if(m.type==='name'&&!engine&&typeof m.n==='string'&&m.n.trim()){names[1]=m.n.slice(0,18);if(!engine)setup();sync();return}
  if(m.type==='ready'&&!engine&&names[1]){
   if(sets[1])return sync()
   // A guest may ready up while the host's side change is still in transit.
   if(mode==='b'&&m.chief!==blackChief(1))return sync()
   if(!validSet(m,mode)){net.send({type:'invalid',id:roundId});return}
   if(sets[0]?.chief===m.chief){net.send({type:'taken'});return}
   sets[1]={chief:m.chief,picks:m.picks,rewind:m.rewind,shard:m.shard??null,name:names[1]};
   if(!mine&&chief===m.chief)chief=chiefs.find(k=>k!==m.chief);
   checkStart()
  }
  if(m.type==='pace'&&engine)pace(m.action,m.serial)
  if(m.type==='move'&&engine&&m.serial===view.serial)act(1,m.index);
  if(m.type==='end'&&engine)finish(1,m.what)
 }else{
  if(m.type==='invalid'&&m.id===roundId&&!engine){mine=false;setup();toast(mode==='s'?'Check your deck.':'Check your deck and choose one Rewind.')}
  if(m.type==='taken'){toast('That Commander was claimed. Choose another.');mine=false;setup()}
  if((m.type==='lobby'&&!Object.hasOwn(S,m.mode))||(m.type==='state'&&m.v&&!Object.hasOwn(S,m.v.mode))){
   leave()
   return toast('This room uses an unavailable scenario. Ask the host to refresh and start a new room.')
  }
  if(m.type==='lobby'){
   const joining=screen==='connecting'||roundId!==m.id||mode!==m.mode
   if(joining){equipped=null;newReward=false;picks=[...starter];cinema.stop();mine=false;dlg.close();view=null;chief='c2';rewindPick=null;offer=null}
   roundId=m.id;side=m.side;init=m.init;mode=m.mode;names[0]=m.name;guestInfo=m.chief;
   if(mode==='b'){
     if(joining)assignBlackDeath()
     else if(chief!==blackChief(me)){
       switchSide(blackChief(me))
       dlg.close()
       toast('The host switched sides. You’re now '+C[chief].n+'.')
     }
   }
   if(!m.joined)net.send({type:'name',id:roundId,n:names[1]});
   if(mode!=='b'&&guestInfo===chief)chief=chiefs.find(k=>k!==guestInfo);
   mine=!!m.ready
   if(mine&&validSet(m.locked,mode)){chief=m.locked.chief;picks=[...m.locked.picks];rewindPick=m.locked.rewind;equipped=m.locked.shard??null;dlg.close()}
   screen='setup';setup();updateReady()
  }
  if(m.type==='state'&&m.v){
    paused=!!m.paused;quick=!!m.quick
    if(roundId===m.id&&view?.serial===m.v.serial&&view.win===m.v.win&&offer===m.offer){updatePace();return}
    roundId=m.id;offer=m.offer;mode=m.v.mode;side=m.v.side;names=m.v.P.map(p=>p.name)
    if(mode==='b')chief=blackChief(me)
    refresh(m.v)
  }
 }
}
function sync(){
 if(!net||me)return;
 net.send(engine?{type:'state',id:roundId,v:engine.view(1),offer,paused,quick}:{type:'lobby',id:roundId,side,init,mode,name:names[0],joined:!!names[1],ready:!!sets[1],locked:sets[1],chief:sets[0]?.chief})
}
function updateConnection(){const el=$('#connection');if(el){el.textContent=status;el.classList.toggle('online',status==='Connected'||practice||status==='Room open')}}
const indicator=()=>'<span id="connection" class="tag"></span>';
function deckTile(k){
 const active=picks.includes(k)
 const edit=btn('quick:'+k,icon(active?'check':'add'),'deck-toggle',tip((active?'Remove ':'Add ')+C[k].n)+' aria-pressed="'+active+'" '+disabled(mine))
 return '<div class="deck-slot '+(active?'selected':'')+'">'+btn('detail:'+k,pic(k)+'<span>'+C[k].n+'<small>'+C[k].t+(unit({k})?' · '+C[k].p+' Power':'')+'</small></span>','deck-inspect')+edit+'</div>'
}
function deckSummary(){
 return '<div class="deck-count" aria-live="polite"><b>'+picks.length+' / '+pickLimit()+'</b> · '+C[chief].n+'<div aria-hidden="true">'+Array.from({length:pickLimit()},(_,j)=>'<i class="'+(j<picks.length?'filled':'')+'"></i>').join('')+'</div></div>'
}
function togglePick(k){
 if(mine||!pool.includes(k))return
 if(picks.includes(k))picks=picks.filter(v=>v!==k)
 else if(picks.length<pickLimit())picks.push(k)
 else{
   dialog(title('Replace a card','Adding '+esc(C[k].n))+'<p>Choose a card to take out of your deck.</p><div class="swaps">'+picks.map(old=>btn('swap:'+k+':'+old,pic(old)+esc(C[old].n),'swap')).join('')+'</div>','swapmenu')
   return
 }
 dlg.close();redrawPicks()
}
function redrawPicks(){
 const poolEl=$('.pool')
 if(!poolEl)return setup()
 for(const k of pool){
   const el=poolEl.querySelector('[data-a="quick:'+k+'"]')
   if(el?.getAttribute('aria-pressed')===String(picks.includes(k)))continue
   const node=el.parentNode,focus=el===document.activeElement
   node.outerHTML=deckTile(k)
   if(focus)poolEl.querySelector('[data-a="quick:'+k+'"]').focus({preventScroll:true})
 }
 $('.deck-count').outerHTML=deckSummary()
 updateReady()
}
function captain(){
 return '<div class="portrait">'+pic(chief)+'<div>'+tag(C[chief].r[0].split(' / ')[1])+'<h3>'+C[chief].n+'</h3></div></div><p class="ability">'+C[chief].r[1]+'</p>'
}
function blackCaptain(taken){
 const locked=me===1||mine||!!taken
 const roles=blackChiefs.map(k=>btn('chief:'+k,C[k].n.replace(/^The /,''),
   (k==='bn'?'red':'blue')+(chief===k?' selected':''),
   'aria-pressed="'+(chief===k)+'" '+disabled(locked))).join('')
 const cards=blackDeck(chief).map(k=>btn('detail:'+k,face(k),'',tip(C[k].n))).join('')
 return '<div class="sectionhead"><h3>'+(locked?'Your side':'Choose a side')+'</h3></div>'+
   '<div class="chiefs black-sides" role="group" aria-label="Commander">'+roles+'</div>'+
   '<div class="biography">'+captain()+'</div>'+tag('Included in your deck')+
   '<div class="black-cards">'+cards+'</div>'
}
function setup(){
 clearLook()
 document.body.className='inner';
 if(screen==='connecting'){root.innerHTML=header()+'<div class="waiting">'+title(code,'Joining room')+indicator()+btn('leave','Back to menu','outline')+'</div>';updateConnection();return}
 let scroll=window.scrollY;const first=!$('.build')
 const taken=me?guestInfo:sets[1]?.chief;
 const lobby=practice?tag('Practice'):'<div class="roomstrip">'+btn('copy',tag('Room')+'<strong>'+code+'</strong>'+icon('copy'),'code',tip('Copy room code'))+btn('link',icon('link')+' Invite link','bare')+indicator()+'</div>';
 let objective=mode==='f'?S.f[2]:mode==='s'?C.sA.r.at(-1):C[mode+(side===me?'A':'B')].r.at(-1);
 root.innerHTML=header()+'<section class="shell build"><div class="lobby">'+lobby+'<div>'+tag('Opponent')+' <b>'+esc(names[other()]||'Waiting for player…')+'</b> '+(taken?icon('check'):'')+'</div></div>'+
 (!practice&&!me?'<p class="roomtip">Share the room code or invite link. Keep this tab open.</p>':'')+
 '<div class="mission">'+pic(S[mode][3])+'<div>'+tag(role(me)+' · '+(init===me?'You have Initiative':'Opponent has Initiative'))+'<h2>'+S[mode][0]+'</h2><p>'+esc(objective)+'</p></div>'+'<section class="loadout">'+btn('objective',icon('flag')+' Briefing','outline')+btn('shards',icon('crystal')+esc(shards[equipped]?.name||'Shards'),'outline slot-shard'+(equipped?' filled':''))+'</section></div>'+

 '<div class="bench"><section class="captain">'+(mode==='b'?blackCaptain(taken):
 '<div class="sectionhead"><h3>Commander</h3></div><div class="biography">'+captain()+'</div><div class="chiefs">'+chiefs.map(k=>btn('chief:'+k,pic(k)+'<span>'+C[k].n.split(' ')[0]+'</span>','chief '+(k===chief?'picked':''),tip(C[k].n+(k===taken?' · Opponent’s Commander':''))+' aria-pressed="'+(k===chief)+'" '+disabled(mine||k===taken))).join('')+'</div>')+'</section>'+
 '<section class="roster"><div class="sectionhead"><h3>Starting deck</h3>'+btn('preset',icon('time')+' Starter deck','bare',disabled(mine))+'</div><p>'+(mode==='b'?'Your side supplies five cards. Choose five more. Use + to swap cards.':mode==='p'?C[me===side?'luther':'pope'].n+' joins as your eleventh card.':mode==='s'?'No Rewind card. Only non-units can pay discard costs.':'Choose ten cards. Use + to swap in a new card.')+'</p>'+

 '<div class="pool">'+pool.map(deckTile).join('')+'</div></section></div></section>'+
 '<div class="ready">'+deckSummary()+btn('ready',rewindLabel(),'gold',disabled(!canPrepare()))+'</div>';
 updateConnection();window.scrollTo(0,scroll);if(first)enter()
}
function canPrepare(){
 return screen==='setup'&&!mine&&picks.length===pickLimit()&&(!me||status==='Connected')
}
function rewindLabel(){
 if(mine)return 'Waiting for opponent…'
 if(earned.count())return (mode==='s'?'Choose Shard':'Rewind & Shard')+' '+icon('arrow')
 if(mode==='s')return practice?'Start duel '+icon('arrow'):'Ready up '+icon('check')
 return (rewindPick?C['x'+rewindPick].n:'Choose Rewind')+' '+icon('arrow')
}
function updateReady(){
 const open=$('.ready [data-a="ready"]'),lock=$('dialog[open] [data-a="lockrewind"]')
 if(open){open.disabled=!canPrepare();open.innerHTML=rewindLabel()}
 if(lock)lock.disabled=!canPrepare()||mode!=='s'&&!rewindPick
}
function shardSlot(){
 const keys=Object.keys(shards).filter(earned.owns)
 if(!keys.length)return ''
 const options=keys.map(k=>btn('bring:'+k,shardFace(k)+'<i>'+icon('check')+'</i>','bring-card',
   'aria-pressed="'+(equipped===k)+'" '+tip(shards[k].name+' · '+S[k][0]))).join('')
 const pick=shards[equipped]
 return '<section class="bring"><div class="bring-options" role="group" aria-label="Collected Shards">'+options+'</div>'+
   '<div class="bring-summary" aria-live="polite">'+tag('Shard · Optional')+'<h3>'+esc(pick?.name||'Choose a Shard')+'</h3>'+
   '<p>'+esc(pick?.text||'Bring one earned Shard beside your deck. Use it once per game before spending a card.')+'</p></div></section>'
}
function chooseRewind(){
 if(!canPrepare())return
 const choices=nums.slice(1).map(n=>btn('rewind:'+n,
   face('x'+n)+'<span>'+era(n)+' '+icon('arrow')+' '+eras[n-1]+'</span><i>'+icon('check')+'</i>',
   'rewind-option','aria-pressed="'+(rewindPick===n)+'" aria-label="'+C['x'+n].n+' from '+era(n)+'"')).join('')
 const slot=shardSlot()
 const intro=mode==='s'?title('Choose a Shard','Final choice')+'<p>This scenario uses Funding instead of a Rewind.</p>':
   title(slot?'Rewind & Shard':'Choose one Rewind','Final choice')+
   '<p>Choose one Rewind. Discard a card in its starting Era to use it once.</p>'+
   '<div class="rewind-options" role="group" aria-label="Rewind cards">'+choices+'</div>'
 dialog(intro+slot+'<div class="rewind-actions">'+btn('close','Back to deck','bare')+
   btn('lockrewind',practice?'Start duel '+icon('arrow'):'Ready up '+icon('check'),'gold',disabled(mode!=='s'&&!rewindPick))+'</div>','rewind-picker'+(slot?' paired':''))
}
function bringShard(k){
 if(mine||!dlg.open||!dlg.matches('.rewind-picker')||!earned.owns(k))return
 equipped=equipped===k?null:k
 dlg.querySelector('.bring').outerHTML=shardSlot()
 dlg.querySelector('[data-a="bring:'+k+'"]').focus({preventScroll:true})
 const label=$('.slot-shard')
 label.innerHTML=icon('crystal')+esc(shards[equipped]?.name||'Shards')
 label.classList.toggle('filled',!!equipped)
}
function pickRewind(n){
 if(mine||!dlg.open||!dlg.matches('.rewind-picker')||!nums.slice(1).includes(n))return
 rewindPick=n
 for(const el of dlg.querySelectorAll('.rewind-option'))el.setAttribute('aria-pressed',el.dataset.a==='rewind:'+n)
 updateReady()
}
function ready(){
 const set={name:names[me],chief,picks:[...picks],shard:earned.owns(equipped)?equipped:null,rewind:mode==='s'?null:rewindPick}
 if(!canPrepare()||!validSet(set,mode))return
 mine=true;dlg.close()
 if(me){
   if(!net.send({type:'ready',id:roundId,...set})){
     mine=false;toast('Waiting for the room to reconnect.');return
   }
   setup();return
 }
 sets[0]=set
 if(practice){
   const rival=mode==='b'?blackChief(1):rand(chiefs.filter(k=>k!==chief))
   sets[1]={name:names[1],chief:rival,picks:preset(rival),rewind:mode==='s'?null:rand(nums.slice(1))}
 }
 checkStart()
}
function checkStart(){
 if(!sets.every(Boolean)){setup();sync();return}
 engine=game(mode,sets,side,init,coin(),{paced:true});publish()
}
// Only the host advances the generator. Matching the round and serial keeps
// late button presses from skipping another card or answering a decision.
let queueTimer,paused=false
const atStep=()=>view?.prompt?.kind==='queue'
const delayFor=r=>r.stage==='reveal'?(quick?760:1450):(quick?1200:2500)
function followFilm(next,delay,id=roundId,serial=view.serial){
 // Revalidate at both edges. A skipped film, rematch or reconnect can change the turn.
 if(id!==roundId||view?.serial!==serial||view.win!==null)return
 if(cinema.playing)return setTimeout(()=>{botTimer=followFilm(next,delay,id,serial)},85)
 return setTimeout(()=>{if(id===roundId&&view?.serial===serial&&view.win===null)next()},delay)
}
function scheduleQueue(){
 clearTimeout(queueTimer)
 if(me||!atStep()||paused||!practice&&status!=='Connected')return
 const serial=view.serial,id=roundId
 if(cinema.playing){
   queueTimer=setTimeout(()=>{if(view?.serial===serial&&id===roundId)scheduleQueue()},90)
   return
 }
 const panel=$('.queue-time')
 if(panel&&panel.style.animationPlayState==='paused')panel.style.animationPlayState=''
 queueTimer=setTimeout(()=>{
   if(id!==roundId||view?.serial!==serial||paused)return
   pace('next',serial)
 },delayFor(view.resolution))
}
function pace(action,serial){
 if(!atStep()||view.serial!==serial)return
 if(!practice&&status!=='Connected'){toast('Waiting for the room to reconnect.');return}
 if(me){net.send({type:'pace',id:roundId,serial,action});return}
 if(action==='next'){
   if(engine.advance(serial))publish()
 }else if(action==='pause'||action==='resume'){
   paused=action==='pause'
   updatePace()
   scheduleQueue()
   sync()
 }
}
function updatePace(){
 const el=$('.queue-step')
 if(!el)return
 const toggle=el.querySelector('.pace-toggle')
 toggle.textContent=paused?'Resume':'Pause'
 toggle.dataset.a=paused?'pace:resume':'pace:pause'
 el.classList.toggle('stopped',paused||!practice&&status!=='Connected')
 const meter=el.querySelector('.queue-time')
 const span=delayFor(view.resolution)+'ms'
 if(meter&&meter.style.animationDuration!==span)meter.style.animationDuration=span
}
function queuePanel(r){
 const reveal=r.stage==='reveal'
 const status=unit(r)?(reveal?'Securing':'Secured'):(reveal?'Resolving':'Resolved')
 const why=r.reason==='eames'?'Dr. Eames · One Step Ahead':r.reason==='owner'?'Owner · automatic':r.reason==='initiative'?'Tied '+r.power.join('–')+' · Initiative':r.power[r.i]+' to '+r.power[1-r.i]+' Power'
 return '<section class="queue-step '+color(r.i)+'" aria-label="Queue resolution">'+
   btn('examine:'+r.k,face(r.k,r.o),'queue-art',tip('Inspect '+C[r.k].n))+
   '<div class="queue-copy" aria-live="polite">'+tag(era(r.e)+' · '+(r.e===view.cur?'Queue':'Commander')+' · '+status)+
   '<h3>'+esc(C[r.k].n)+'</h3><div><b>'+label(r.i)+'</b> '+(reveal?'will Secure it':'Secured it')+' · '+why+'</div>'+
   (reveal?'':'<p>'+esc(r.outcome)+'</p>')+'</div>'+
   '<div class="queue-keys">'+btn('pace:pause','Pause','outline pace-toggle')+
   btn('pace:next',(reveal?(unit(r)?'Secure':'Resolve'):'Continue')+icon('arrow'),'gold')+'</div>'+
   '<i class="queue-time '+r.stage+'"></i></section>'
}
function publish(){
 const next=engine.view(0)
 if(next.phase!=='Resolve')paused=false
 refresh(next);sync();scheduleQueue()
 if(practice&&view.prompt?.i===1){
   clearTimeout(botTimer);botTimer=followFilm(()=>{
     let opts=engine.prompt.opts;
     // Don't sacrifice a friendly unit by accident when a discard would do.
     const score=o=>{
       let value=o.score+Math.random()*1.8
       if(mode==='b'&&o.op==='erase')value-=6
       if(mode==='b'&&o.op==='rewind'&&view.P[1].hand>1)value-=1.3
       if(o.op==='play'&&['f7','f10','r4','r5','r7','r9','pope','luther'].includes(o.k))value+=6
       if(o.op==='move'&&mode==='w'&&view.E[o.e].hold!==1)value+=4
       return value
     }
     let best=opts.map((o,i)=>[score(o),i]).sort((a,b)=>b[0]-a[0])[0][1];act(1,best)
   },view.scene?330:590)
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
 if(!C[k]||kind==='erase'||kind==='purge')return
 const target=document.querySelector('[data-piece="'+Number(id)+'"]')||document.querySelector('[data-era="'+Number(e)+'"] .lane.'+color(i))
 let dest=kind==='discard'||kind==='erase'?$('[data-stock="'+i+'-Discard"]'):target
 if(kind==='secure'){
   const discard=view.P.findIndex(p=>p.discard.some(x=>x.id===id))
   dest=discard>=0?$('[data-stock="'+discard+'-Discard"]'):$('[data-card="'+id+'"]')||target
 }
 const end=point(dest,innerWidth/2,innerHeight*.38)
 const center={x:innerWidth/2,y:innerHeight*.46}
 const origin=start||point(i===me?$('.stocks'):$('.rival'),center.x,60)
 const img=document.createElement('img')
 img.alt='';img.className='flight '+kind+' '+color(i);img.src=faceURL(k,o??i)
 document.body.append(img)
 const at=(p,scale,angle)=>'translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')'
 // During a Queue film, keep the flying card small and send it straight
 // to its destination so it never pauses over the projected artwork.
 if(view.scene&&films==='all'){
   const a=img.animate([{transform:at(origin,.38,-4),opacity:.9},{transform:at(end,.23,0),opacity:0}],{duration:330,easing:'ease-out'})
   a.onfinish=a.oncancel=()=>img.remove()
   return
 }
 const released=start?.released
 if(kind==='secure'||kind==='rewind'){
   const rewind=kind==='rewind',duration=rewind?990:1250
   const lift={x:(origin.x+center.x)*.5,y:Math.max(70,Math.min(origin.y,center.y)-55)}
   const frame=(p,s,angle,tilt,opacity,offset)=>({
     transform:at(p,s,angle)+' perspective(750px) rotateY('+tilt+'deg)',opacity,offset
   })
   const card=img.animate([
     frame(origin,.4,-7,-22,.9,0),frame(lift,.76,-8,rewind?-70:22,1,.16),
     frame(center,1.035,1,0,1,.34),frame(center,1,0,0,1,.63),
     frame(end,.26,0,-15,.9,.93),frame(end,.2,0,0,0,1)
   ],{duration,delay,easing:'ease-in-out'})
   card.onfinish=card.oncancel=()=>img.remove()
   if(dest?.dataset.card)dest.animate([{opacity:0},{opacity:0,offset:.84},{opacity:1}],{duration,delay,fill:'backwards'})
   dest?.animate([{filter:'brightness(1)'},{filter:'brightness(1.85)'},{filter:'brightness(1)'}],{duration:420,delay:delay+duration*.84})
   return
 }
 const animation=img.animate(released?[
   {transform:at(origin,.68,1),opacity:1},
   {transform:at(end,.24,0),opacity:.85,offset:.88},
   {transform:at(end,.24,0),opacity:0}
 ]:[
   {transform:at(origin,.42,i===me?-9:9),opacity:.3},
   {transform:at(center,1,-2),opacity:1,offset:.34},
   {transform:at(center,1,0),opacity:1,offset:.62},
   {transform:at(end,.26,5),opacity:0}
 ],{duration:released?280:670,delay,easing:'ease-in-out'})
 animation.onfinish=animation.oncancel=()=>img.remove()
 if(target)target.animate([{filter:'brightness(1)'},{filter:'brightness(1.85)'},{filter:'brightness(1)'}],{duration:360,delay:delay+485})
}
function cardPlaces(){
 const rects=new Map()
 for(const el of document.querySelectorAll('.table [data-card]')){
   const r=el.querySelector('img')?.getBoundingClientRect()
   if(r?.width)rects.set(+el.dataset.card,{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,el})
 }
 return rects
}
// Keep physical cards continuous across reorders, Rewinds, shifts and transfers.
function slideCards(before,processed){
 for(const [id,to] of cardPlaces()){
   const from=before.get(id)
   if(!from||processed.has(id))continue
   const dx=from.x-to.x,dy=from.y-to.y
   if(Math.abs(dx)+Math.abs(dy)<5)continue
   const duration=Math.min(620,230+Math.hypot(dx,dy)*.55)
   const ghost=to.el.querySelector('img').cloneNode()
   ghost.className='carried sliding';ghost.style.width=to.w+'px';document.body.append(ghost)
   const midX=(from.x+to.x)/2,midY=(from.y+to.y)/2
   const frame=(x,y,r,s)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+r+'deg) scale('+s+')'})
   const anim=ghost.animate([frame(from.x,from.y,0,from.w/to.w),frame(midX,midY-20,4,Math.min(2,from.w/to.w+.32)),frame(to.x,to.y,0,1)],{duration,easing:'ease-in-out'})
   to.el.animate([{opacity:0},{opacity:0,offset:.88},{opacity:1}],{duration})
   anim.oncancel=anim.onfinish=()=>ghost.remove()
 }
}

function drawNotice(){
 return offer===other()?'<div class="notice">Opponent offers a draw '+btn('end:draw','Accept','outline')+btn('end:decline','Decline','outline')+'</div>':''
}
function frameQueue(queue){
 const track=queue.closest('.timeline'),column=queue.closest('.era')
 const r=queue.getBoundingClientRect(),bounds=track.getBoundingClientRect()
 // With "nearest" a partial swipe can snap back to the previous Era on
 // touch screens. Center the playing column only if it isn't fully visible.
 if(r.left<bounds.left||r.right>bounds.right){
   track.scrollLeft=column.offsetLeft-(track.clientWidth-column.offsetWidth)/2
 }
 if(r.top<0||r.bottom>innerHeight){
   window.scrollBy({top:r.top-(innerHeight-r.height)/2,behavior:'instant'})
 }
}
function refresh(v){
 clearLook()
 suspendDrag(false)
 const previousPower=view?.E.map(b=>b.power)
 const old=view,changed=!old||v.serial!==old.serial||v.win!==old.win
 if(changed&&v.win!==null)newReward=earned.award(v,me)
 // A draw offer can arrive on the same serial. Keep the live media node
 // mounted, including the remaining exchanges of a Battlefield.
 if(!changed&&cinema.inline){
   view=v
   $('.table > .notice')?.remove()
   $('.eventbar').insertAdjacentHTML('beforebegin',drawNotice())
   updateConnection();updatePace()
   return
 }
 const animate=changed&&motion()&&!document.hidden&&v.win===null
 const before=animate&&old?cardPlaces():new Map()
 // A placement is still public, but only a resolved ability gets a
 // presentation. Keep the original IDs out of the card-reorder animation.
 const cues=v.effects.filter(f=>{
   if(f.kind==='deploy')return false
   if(f.kind!=='play'&&f.kind!=='secure')return true
   if(unit(f))return false
   return !!v.scene||v.prompt?.kind==='choice'&&v.prompt.source===f.k
 })
 const effects=animate&&old?cues:[]
 const origins=effects.map(f=>{
   const query=f.kind==='summon'?(f.i===me?'.equipped-shard':'.rival'):f.kind==='secure'?'[data-queue="'+Number(f.id)+'"]':f.kind==='play'||f.kind==='discard'?'[data-a="hand:'+Number(f.id)+'"]':'[data-piece="'+Number(f.id)+'"]'
   if(dropOrigin&&dropOrigin.serial===old.serial&&f.id===dropOrigin.id)return {...dropOrigin,released:true}
   // The Theses travel from their Era to the other player’s discard.
   const el=$(query)||(f.kind==='discard'&&$('[data-piece="'+Number(f.id)+'"]'))
   return el?point(el,innerWidth/2,innerHeight*.35):null
 })
 view=v;
 if(changed){
   cinema.stop()
   dropOrigin=null
   if(dlg.open)dlg.close()
   document.querySelectorAll('.flight,.sliding,.time-fx').forEach(el=>el.remove())
   if((!v.scene||films!=='all')&&v.win===null){
     if(old&&cues.length)mix.effects(cues,v.scene)
     else if(!old||v.round!==old.round)sound(true)
   }
 }
 if(screen!=='battle')window.scrollTo(0,0)
 screen='battle';document.body.className='battle';board(old?.cur!==v.cur||!!old?.resolution&&!v.resolution)
 const notice=changed&&v.effects.find(f=>f.i===me&&f.notice)
 if(notice)toast(notice.notice)
 if(animate&&previousPower){
   for(const lane of root.querySelectorAll('.occupied')){
     const e=Number(lane.closest('.era').dataset.era),i=Number(lane.dataset.seat)
     if(previousPower[e]?.[i]!==v.E[e].power[i]){
       lane.querySelector('strong').animate([{scale:.86},{scale:1.28,filter:'brightness(1.8)',offset:.32},{scale:1}],{duration:470,easing:'ease-out'})
     }
   }
 }
 if(animate){
   slideCards(before,new Set(v.effects.map(f=>f.id)))
   const ids=new Set(old?.P[me].hand.map(x=>x.id)||[])
   const deck=point($('.stocks .deck'),innerWidth-36,innerHeight-60)
   let deal=0
   for(const x of v.P[me].hand)if(!ids.has(x.id)){
     const el=$('[data-a="hand:'+x.id+'"]')
     if(!el)continue
     const end=point(el,innerWidth/2,innerHeight-100)
     const ghost=el.querySelector('img').cloneNode()
     ghost.className='carried sliding';ghost.style.width=el.offsetWidth+'px';document.body.append(ghost)
     const timing={duration:420,delay:deal++*65,easing:'ease-out',fill:'backwards'}
     const flight=ghost.animate([
       {transform:'translate('+deck.x+'px,'+deck.y+'px) translate(-50%,-50%) rotateY(82deg) rotate(12deg) scale(.55)',opacity:0},
       {transform:'translate('+end.x+'px,'+end.y+'px) translate(-50%,-50%)',opacity:1}
     ],timing)
     el.animate([{opacity:0},{opacity:0,offset:.9},{opacity:1}],timing)
     flight.onfinish=flight.oncancel=()=>ghost.remove()
   }
   const securing=effects[0]?.kind==='secure'
   effects.forEach((f,i)=>fly(f,origins[i],Math.min(i*245,980)+(securing&&i?790:0)))
   if(securing){
     for(const [id,to] of cardPlaces())if(!before.has(id)&&to.el.dataset.piece){
       to.el.animate([{opacity:0,transform:'translateY(16px) scale(.45)'},{opacity:1,transform:'translateY(-4px) scale(1.15)'},{transform:'none'}],{duration:390,delay:950,fill:'backwards'})
     }
   }
 }
 const autoplay=changed&&motion()&&!document.hidden
 if(v.win!==null){
   if(autoplay&&films!=='off'&&finale(v))cinema.play(finale(v),v.cast,result)
   else if(!cinema.playing)result()
 }else if(autoplay&&films==='all'&&v.scene){
   const e=v.scene.e??v.resolution?.e??v.cur
   const queue=$('.timeline').children[e]?.querySelector('.queue')
   const timer=$('.queue-time')
   if(timer)timer.style.animationPlayState='paused'
   cinema.playQueue({...v.scene,mode:v.mode,side:v.side},queue,()=>{
     if(timer)timer.style.animationPlayState=''
   })
 }
 // Open a sheet only if the effect has no usable board targets.
 if(changed&&v.prompt?.i===me&&v.prompt.kind!=='turn'&&v.win===null&&!inputs?.served){
   const open=()=>{
       if(view?.serial!==v.serial||screen!=='battle'||dlg.open)return
       if(cinema.playing)setTimeout(open,100)
       else showOptions()
     }
   setTimeout(open,effects[0]?.kind==='secure'?1190:effects.length?520:0)
 }
}

function act(i,index){if(view.win!==null||!engine)return;if(engine.choose(i,index)){publish()}}
function choose(index){
 if(!view||view.prompt?.i!==me||view.win!==null)return
 if(Array.isArray(index)?view.prompt.orderEra==null:!view.prompt.opts?.[index?.index??index])return
 if(!practice&&status!=='Connected'){toast('Waiting for the room to reconnect.');return}
 dlg.close();if(me)net.send({type:'move',index,serial:view.serial,id:roundId});else act(0,index)
}
function finish(i,what){
 if(view.win!==null||view.resolution?.winner!=null)return;
 if(what==='draw'&&!practice&&offer!==1-i){offer=i;publish();return}
 if(what==='decline'){offer=null;publish();return}
 if(!['resign','draw'].includes(what))return;
 clearTimeout(botTimer);
 const end={conceded:true,scene:null,resolution:null,win:what==='draw'?2:1-i,reason:what==='draw'?'The duel ended in a draw.':names[i]+' conceded the duel.',prompt:null};
 const base=engine;engine={view:n=>({...base.view(n),...end})};publish()
}
function leave(){
 document.querySelectorAll('.flight,.sliding,.time-fx').forEach(el=>el.remove())
 suspendDrag(false);inputs=null;dropOrigin=null;
 net?.close();net=null;clearTimeout(botTimer);dlg.close();names=['',''];resetLobby();practice=false;me=0;quick=prefs.get('rwQuick')==='1';code='';roundId=0;history.replaceState(null,'',location.pathname);home()
}


function preview(k,owner=me){
 let c=C[k];return '<article class="inspect">'+face(k,owner)+'<div>'+tag(c.t+(c.p!==null?' · '+c.p+' Power':''))+'<h2>'+esc(c.n)+'</h2>'+c.r.map(t=>t.toUpperCase()===t&&t.length<80?tag(esc(t)):'<p>'+esc(t)+'</p>').join('')+'</div></article>'
}
function detail(k,owner=me){
 if(!C[k])return;let selected=picks.includes(k);
 dialog(preview(k,owner)+(screen==='setup'&&pool.includes(k)&&!mine?btn('toggle:'+k,selected?'Remove from deck':picks.length>=pickLimit()?'Swap into deck':'Add to deck','gold wide'):''),'detail')
}
const blackRule='The Nihilist may purge a Historical unit in the same Era once per round after Securing a Historical card. The Preservationist erases a Historical unit in the Current Era after winning the Power check at the end of Queue resolution. Every Era is played, even if its Queue is empty.'
function guide(){
 dialog(title('How to play','Field manual')+'<div class="how">'+[
 ['Choose your side','Pick a scenario, a Commander and ten cards. In The Black Death, the host chooses sides. Each side comes with a Commander and five cards. Choose five more. The Reformation adds your Objective’s figure. Each player draws five. Tap the opposing hand or its counts to see which backs are Historical.'],
 ['Collect Shards','Win a game against the AI or a friend to keep that scenario’s Shard in this browser. Choose an earned Shard alongside your Rewind, or on its own in The Shard of Time Travel. It sits beside your deck. Use it once on your turn before you spend a card. Your normal play is still available.'],
 ['Spend one card per turn','Drag a hand card to a highlighted Era to play it, or onto a ✦ card to pay for its Action. Drag your Commander to deploy or move, then discard a highlighted hand card to pay. You can also discard to erase a friendly unit or Rewind. You can also tap a card, then a highlighted target. Tap the card again to cancel. Hold or right-click a card, or focus it and press I, for details and other moves. Each side can have up to three Revisionists per Era. Tap Purged beside Discard to inspect both players’ purged cards. Tokens return to the shared reserve and Commanders return to the Command Zone when purged.'],
 ['Activate Actions in any Era','Tap a friendly card marked ✦ in any Era and choose a card to discard. Your Commander can be elsewhere or still in the Command Zone. “This Era” means the Era of the card using the Action. Follow its costs and targeting rules. Pruner and Manipulator can act again on later turns in the same round. Tap the glowing Informant or Dictator for Life for a free ability before or after your play.'],
 ['Secure the Queue','Once both hands are empty, resolve the Current Era, then one top card in each other Commander Era. Higher Power Secures a shared card. Initiative breaks ties. Player cards always go to their owner. Each card can be Secured only once per round. Skip empty Queues when advancing, except in The Black Death.'],
 ['Change the past','Outside The Shard of Time Travel, choose one Rewind to keep beside your deck. Discard a card in its starting Era to go back one Era, then purge the Rewind. Legacies only enter a Queue when a card or scenario explicitly says so. During a Rewind, Legacies (including Funding) stay in their Eras. Other cards in later Eras return to their Queues in play order. Commanders may return to their Command Zones instead.'],
 ['The Shard of Time Travel','Both players share 15 Funding. Secure a Historical card to gain one Funding in that Era. Each player may carry Funding forward at the end of an Era. You cannot discard units, play Rewind cards or put Legacies into Queues. Kairos 3.0 can still return the game to Era III. Tap the glowing Dr. Eames to spend one Funding to move a unit to an earlier Era.'],
 ['The Black Death',S.b[2]+' '+blackRule],
 ['Win your scenario','Use the flag to check your Objective. Resolve choices as they appear. During cleanup you can erase friendly units with your Commander. Initiative passes and each side draws five more.']
 ].map(([n,t],i)=>'<div><b>0'+(i+1)+'</b><section><h3>'+n+'</h3><p>'+t+'</p></section></div>').join('')+'</div><p>The tabletop PDF predates the latest card changes. For current abilities, use the Card archive.</p><a class="outline wide" href="rules.pdf" target="_blank" rel="noopener">Earlier tabletop rulebook ↗</a>','large')
}
// The collection is outside the deck. A Shard is a public, once-per-game
// choice. Only the local seat can confirm its use on that seat's turn.
const shardFace=(key,back=false)=>'<img class="face" draggable="false" src="faces/'+(back?'back-shard':'shard-'+key)+'.webp?v=9" alt="'+(back?'Glass Shard back':esc(shards[key].name))+'">'
function showShards(){
 const total=Object.keys(shards).length
 const cards=Object.keys(shards).map(key=>{
   const have=earned.owns(key),chosen=equipped===key&&screen==='setup'
   const status=chosen?'Equipped':have?'Collected':'Win to unlock'
   return btn('shard-view:'+key,'<span class="shard-fan">'+(have?'':shardFace(key,true))+shardFace(key)+'</span>'+
     '<span class="shard-name">'+esc(shards[key].name)+'</span><small>'+esc(S[key][0])+'</small><em>'+status+'</em>',
     'vault-card '+(chosen?'equipped':have?'owned':'unearned'),tip(shards[key].name+' · '+S[key][0]+' · '+status))
 }).join('')
 dialog(tag('Collection · '+earned.count()+' / '+total)+'<h2>Shards</h2><p>Win a scenario to keep its Shard in this browser. Bring one into any duel and use it once before spending a card.</p>'+
   '<div class="shard-grid">'+cards+'</div>','large shard-vault')
}
function shardMove(){
 return legalMoves().findIndex(o=>o.op==='shard')
}
function equippedCard(){
 const p=view.P[me],key=p.shard
 if(!key||!Object.hasOwn(shards,key))return ''
 const active=shardMove()>=0
 return btn('shard-play:'+me,shardFace(key)+'<small>'+(p.shardUsed?'Used':'Shard')+'</small>',
   'stock equipped-shard'+(active?' available':p.shardUsed?' spent':''),tip(shards[key].name+(active?' · Ready':p.shardUsed?' · Used':'')))
}
function shardInPile(i){
 const {shard,shardUsed}=view.P[i]
 return shard&&Object.hasOwn(shards,shard)?'<h4>Shard · '+(shardUsed?'Used':'Equipped')+'</h4>'+
   btn('shard-play:'+i,icon('crystal')+esc(shards[shard].name),'outline wide'):''
}
function rewardBanner(){
 if(view.win!==me||!earned.owns(mode))return ''
 return btn('shard-view:'+mode,shardFace(mode)+'<span>'+tag(newReward?'Shard earned':'Shard collected')+
   '<strong>'+esc(shards[mode].name)+'</strong><small>Available in every scenario</small></span>'+icon('arrow'),'won-shard')
}
function shardDetails(key,seat=null){
 if(!Object.hasOwn(shards,key))return
 const shard=shards[key],own=earned.owns(key)
 const inBattle=seat!=null,victory=!inBattle&&screen==='battle'
 const canUse=inBattle&&seat===me&&shardMove()>=0
 const spent=inBattle&&view.P[seat].shardUsed
 let note,action=''
 if(inBattle){
   note=spent?'Already used this game.':seat!==me?'Equipped by your opponent.':
     canUse?'You can still play or discard a card afterward.':
     view.prompt?.i!==me||view.prompt.kind!=='turn'?'Available on your turn.':
     !legalMoves().some(o=>o.hand)?'Available before you spend a card.':shard.need
   if(canUse)action=btn('use-shard','Use Shard '+icon('crystal'),'gold')
 }else{
   note=!own?'Win '+S[key][0]+' to unlock this Shard.':equipped===key&&screen==='setup'?'Equipped for this duel.':'Collected · Available in every scenario.'
   if(screen==='setup'&&own&&!mine)action=btn('equip:'+key,equipped===key?'Unequip':'Equip Shard '+icon('check'),'gold')
   action+=btn(victory?'result':'shards',icon('back')+(victory?'Duel result':'Collection'),'bare')
 }
 dialog('<div class="shard-read">'+btn('shard-flip',shardFace(key), 'flip-card',tip('Show glass back')+' data-key="'+key+'" aria-pressed="false"')+
   '<section>'+title(esc(shard.name),esc(S[key][0]))+'<h4>Once per game</h4><p>Before spending a card on your turn, use this Shard for free.</p>'+
   '<p class="shard-effect">'+esc(shard.text)+'</p><p class="shard-note">'+esc(note)+'</p>'+
   '<div class="shard-actions">'+action+'</div></section></div>','shard-detail')
}
function flipShard(b){
 const back=b.getAttribute('aria-pressed')!=='true'
 b.innerHTML=shardFace(b.dataset.key,back)
 b.setAttribute('aria-pressed',String(back))
 b.title=back?'Show Shard face':'Show glass back'
 b.setAttribute('aria-label',b.title)
 if(motion())b.animate([{transform:'perspective(900px) rotateY(78deg)'},{transform:'none'}],{duration:230,easing:'ease-out'})
}

function archive(){
 let groups={Deck:pool,Commanders:chiefs,Rewinds:['x1','x2','x3','x4'],France:['f','revolutionary'],Rome:['r'],WWII:['w','infantry','armor','engineer','artillery','paratrooper','fighter'],Reformation:['p','luther','pope','pam','bull'],Shard:['s','funding'],'Black Death':['b',...blackChiefs,...blackChiefs.flatMap(blackDeck)]},ids=groups[filter];
 if(ids[0].length===1)ids=[...Array.from({length:10},(_,i)=>ids[0]+(i+1)),...ids[0]==='f'?[]:ids[0]==='s'?['sA']:[ids[0]+'A',ids[0]+'B'],...ids.slice(1)];
 dialog(title('Card archive','Field manual')+'<nav>'+Object.keys(groups).map(f=>btn('filter:'+f,f,filter===f?'picked':'')).join('')+'</nav><div class="library">'+ids.map(k=>btn('read:'+k,face(k)+'<b>'+esc(C[k].n)+'</b>')).join('')+'</div>','large')
}
const purged=i=>view.ban.filter(x=>x.o===i&&rev(x)).length
const blackCount=()=>view.ban.filter(isCitizen).length+' / 6'
const blackScore=()=>mode==='b'&&view?'<div class="purge-score">Historical units purged · '+blackCount()+'</div>':''
const purgeLink=()=>btn('purged',icon('purged')+' Purged cards · '+view.ban.length,'outline wide')
function showPurged(){
 const cards=view.ban
 const score=mode==='s'?'<div class="purge-score">'+[me,other()].map(i=>
   '<span class="'+color(i)+'">'+label(i)+' · '+purged(i)+' purged Revisionist'+(purged(i)===1?'':'s')+'</span>').join('')+'</div>':
   mode==='r'?'<div class="purge-score">Historical Assassins · '+cards.filter(assassin).length+' / 3</div>':blackScore()
 const gallery=cards.length?'<div class="purge-cards">'+[...cards].reverse().map(x=>{
   const owner=x.o==null?'Scenario':label(x.o)+(x.o===me?' · You':'')
   return btn('purged-card:'+x.id,face(x.k,x.o)+'<b>'+esc(C[x.k].n)+'</b><small>'+owner+'</small>',
     'purge-card '+(x.o==null?'shared':color(x.o)))
 }).join('')+'</div>':'<p class="purge-empty">'+icon('purged')+'No cards have been purged.</p>'
 dialog(title('Purged cards · '+cards.length,'Shared pile'+(cards.length>1?' · Newest first':''))+score+gallery+
   (view.win!==null?btn('menu','Back to results','outline wide'):''),'purge-view'+(cards.length>2?' large':''))
}
function showPurgedCard(id){
 const card=view.ban.find(x=>x.id===id)
 if(!card)return showPurged()
 dialog(preview(card.k,card.o)+btn('purged',icon('back')+' Back to purged cards','outline wide'),'detail')
}
function shardBrief(){
 const score=view?'<div class="shard-score">'+[me,other()].map(i=>'<div class="'+color(i)+'"><b>'+label(i)+'</b><br>'+purged(i)+' purged Revisionists · '+view.E.flatMap(b=>b.rows).filter(x=>x.i===i&&x.k==='funding').length+' Funding</div>').join('')+'</div>':''
 return score+preview('sA')+'<h3>Shared supply · '+(view?view.reserve.funding:15)+' of 15 Funding left</h3>'+preview('funding')
}
function objective(){
 let n=me===side?'A':'B';
 const progress=mode==='b'?blackScore()+'<p>Play every Era, even when its Queue is empty. If the Nihilist has Initiative at cleanup in Era V, play another round in that Era.</p>':''
 dialog(title(S[mode][0],'Objective · '+role(me))+'<p>'+S[mode][2]+'</p>'+progress+(mode==='f'?preview('f10'):mode==='s'?shardBrief():preview(mode+n)+preview(mode+(n==='A'?'B':'A')))+(mode==='p'?'<h3>Token control</h3><p>Each side can earn one Objective token per Era. Flipping a token transfers control. When an Era ends, Pamphlets spread to the next Era first. Bulls then flip opposing tokens in the Era that just ended. Tied Eras count for neither side. The 15 tokens stay in their Eras during a Rewind.</p>':'')+(view?purgeLink()+'<p>'+Object.entries(mode==='s'?{}:view.reserve).map(([k,n])=>C[k].n+' × '+n).join(' · ')+'</p>':''),'large')
}
const color=i=>team(i)===0?'blue':team(i)===1?'red':'';
function listCard(x,sub='',action='detail:'+x.k+':'+(x.o??me)){
 return btn(action,face(x.k,x.o)+'<span><b>'+esc(C[x.k].n)+'</b><small>'+esc(sub)+'</small></span>'+(unit(x)?'<strong>'+(x.power??C[x.k].p)+'</strong>':''),'linecard '+color(x.i??x.o))
}
function queueFace(x,j){
 return '<span class="position">'+(x.secured===view.round?'✓ ':'')+String(j+1).padStart(2,'0')+(j===0?' · Top':'')+'</span>'+face(x.k,x.o)
}
// Match the token majorities scored at the Peace of Augsburg. The
// Protestant seat can belong to either player, independent of team color.
function eraControl(b){
 if(mode!=='p')return {crest:'',summary:''}
 const pamphlets=b.flags[side],bulls=b.flags[1-side]
 const counts=pamphlets+' Pamphlet'+(pamphlets===1?'':'s')+' · '+bulls+' Bull'+(bulls===1?'':'s')
 if(pamphlets===bulls)return {crest:'',summary:pamphlets?'Tied · '+counts:'No tokens'}
 const protestant=pamphlets>bulls
 const crest='<i class="control-crest" data-faction="'+(protestant?'pam':'bull')+'" aria-hidden="true"></i>'
 return {crest,summary:(protestant?'Protestant control':'Papal control')+' · '+counts}
}
function inspectEra(n){
 const b=view.E[n];
 const {crest,summary}=eraControl(b)
 const control=summary?'<div class="era-control">'+crest+summary+'</div>':''
 const moves=legalMoves()
 const piece=x=>{
   const watch=moves.findIndex(o=>o.free&&o.k==='d6'&&o.actionId===x.id)
   if(watch>=0)return listCard(x,'Keeping Watch · Move Commander here for free','choose:'+watch)
   const status=x.temporary?' · Leaves at round end':canActivate(moves,x.id)?' · ✦ Activate':x.muted?' · Silenced':x.acted===view.round?' · Action used':''
   return listCard(x,'Row '+x.row+status,'piece:'+x.id)
 }
 const line=i=>'<div><h4 class="'+color(i)+'">'+label(i)+' · '+b.power[i]+' Power</h4>'+b.rows.filter(x=>x.i===i).map(piece).join('')+(b.flags[i]?listCard({k:i===side?'pam':'bull',i},'× '+b.flags[i]):'')+'</div>';
 const cards=b.q.map((x,index)=>{
   const desc=[x.o!=null?names[x.o]+'’s card':field(x)&&b.hold!=null?'Held by '+names[b.hold]:'Shared',fixed(x)?'Protected':'',x.secured===view.round?'Secured this round':''].filter(Boolean).join(' · ');
   return btn('zoom:'+n+':'+index,queueFace(x,index)+'<small>'+esc(desc)+'</small>','expanded',tip('Inspect '+C[x.k].n))
 }).join('');
 dialog(tag('Face-up Queue · '+b.q.length+' cards')+'<h2>'+era(n)+(view.cur===n?' · Current':'')+'</h2>'+control+'<div class="spread">'+(cards||'<p>Queue empty</p>')+'</div><div class="rowdetail">'+line(other())+line(me)+'</div>','large era-view')
}
const passage=k=>k==='c2'||k==='c6'
const passageChoice=p=>passage(p.source)&&p.opts.some(o=>o.cardId!=null)
function showOptions(){
 const p=view?.prompt;
 if(!p||p.i!==me||p.kind==='turn'||view.win!==null)return;
 if(p.queueEra!=null){
   const top=view.E[p.queueEra].q[0]
   const caption=C[p.source].n+' · Top of '+era(p.queueEra)
   const options=p.opts.map((o,i)=>choice(o,i,p.source==='d5')).join('')
   dialog('<div class="queue-source">'+face(top.k,top.o)+'<div>'+title(esc(p.title),esc(caption))+'</div></div>'+
     '<div class="queue-actions">'+options+btn('close',icon('eye')+' View board','bare')+'</div>','decision queue-choice')
   return
 }
 if(p.orderEra!=null){
   const serial=view.serial,id=roundId
   const draft=inputs?.order?.ids()||p.opts.map(o=>o.cardId)
   const locked=view.E[p.orderEra].q.filter(fixed).map(x=>esc(C[x.k].n))
   dialog(title(esc(C[p.source].n),era(p.orderEra)+' · Queue')+
     '<p id="order-help">Drag cards into order. The first card resolves first.</p>'+
     '<ol class="order-list" aria-label="Queue order">'+draft.map(id=>p.opts.find(o=>o.cardId===id)).map(o=>
       '<li class="order-card" data-id="'+o.cardId+'" tabindex="0" aria-describedby="order-help">'+
       '<span class="order-position"></span>'+face(o.k,o.owner)+'<b>'+esc(o.label)+'</b></li>').join('')+'</ol>'+
     (locked.length?'<p>Fixed at the bottom · '+locked.join(', ')+'</p>':'')+
     '<div class="order-status" role="status"></div><div class="order-actions">'+
     btn('reset-order','Reset','outline order-reset')+btn('apply-order','Confirm order '+icon('check'),'gold order-confirm')+'</div>','queue-order')
   arrangeQueue(dlg,ids=>{
     if(view?.serial===serial&&roundId===id)choose(ids)
   })
   return
 }
 const picking=passageChoice(p)
 const heading=picking?'Choose a unit to erase':p.title
 const caption=p.shard?'Shard · '+S[p.shard][0]:picking?C[p.source].n+' · '+(p.source==='c2'?'Safe Passage':'Last Train'):
   p.source&&C[p.source].n!==heading?C[p.source].n:era(view.cur)+' · '+view.phase
 // Only real card targets need a picture. A yes/no prompt can also carry
 // the source key, but neither button should look like a card to select.
 const common=p.opts[0]?.sub
 const shared=p.opts.length>1&&common&&p.opts.every(o=>o.sub===common)?common:''
 const funding=p.source==='funding'&&shared&&p.opts.every(o=>o.k==='funding')
 const rows=p.opts.map((o,i)=>{
   const card=o.k&&(o.cardId!=null||o.flag)
   const sub=card&&!o.sub?C[o.k].t+(unit(o)?' · '+C[o.k].p+' Power':''):shared?'':o.sub
   return choice({...o,sub},i,!!card,card?'pickcard':'')
 }).join('')
 const layout=funding?' amounts':p.opts.length>4?' several':''
 dialog(title(esc(heading),esc(caption))+(shared?'<p class="choice-note">'+esc(shared)+'</p>':'')+
   '<div class="decision-list'+layout+'">'+rows+'</div>'+btn('close',icon('eye')+' View board','bare'),
   'decision decision-sheet'+(layout?' roomy':''))
}

function player(i){
 let p=view.P[i],mine=i===me;
 const history=!mine&&p.historicalInHand?btn('piles:'+i,historicalBack()+p.historicalInHand+' Historical','history-count',tip(p.historicalInHand+' Historical in hand · View card backs')):''
 const initiative=view.init===i?'<em title="Initiative" aria-label="Initiative">◆</em>':''
 return '<div class="profile '+color(i)+'">'+btn('detail:'+p.chief.k,pic(p.chief.k),'avatar',tip(C[p.chief.k].n))+'<div><b>'+(mode==='b'&&initiative?initiative+' ':'')+label(i)+(mine?' · You':'')+(mode!=='b'&&initiative?' '+initiative:'')+'</b><small>'+C[p.chief.k].n+' · '+(p.zone?'Ready':p.deployed<0?'In Queue':era(p.deployed))+'</small>'+history+'</div>'+
 btn('piles:'+i,icon('cards')+(mine?p.hand.length:p.hand),'bare piles',tip('View piles · '+p.deck+' in deck · '+p.discard.length+' discarded'))+'</div>'
}
function pile(i){
 const p=view.P[i]
 const backs=i!==me&&p.hand?'<h4>Hand · '+p.hand+(p.historicalInHand==null?'':' · '+p.historicalInHand+' Historical')+'</h4><div class="hand-backs">'+opposingBacks()+'</div>':''
 dialog(title(label(i),'Card piles')+tag(p.deck+' in deck · '+(i===me?p.hand.length:p.hand)+' in hand')+backs+shardInPile(i)+(mode==='s'?'<h4>'+purged(i)+' purged Revisionists</h4>':'<h4>Rewind'+(p.rew.length?'':' · Used')+'</h4>'+p.rew.map(n=>listCard({k:'x'+n,o:i},'From '+era(n))).join(''))+'<h4>Discard · '+p.discard.length+'</h4>'+p.discard.map(x=>listCard(x)).join('')+purgeLink())
}
const freeCard=o=>o.free&&['d6','r2','s7'].includes(o.k)
const canActivate=(moves,id)=>moves.some(o=>o.op==='action'&&o.actionId===id)
function timeline(b,n){
 const moves=legalMoves()
 const {crest,summary}=eraControl(b)
 function lane(i){
   const row=b.rows.filter(x=>x.i===i)
   // Display a stack unless a choice requires selecting individual tokens.
   const coins=row.filter(x=>x.k==='funding')
   const stack=coins.length>1&&!coins.some(x=>view.prompt?.opts?.some(o=>o.cardId===x.id))
   const pieces=row.filter(x=>!stack||x.k!=='funding'||x===coins[0]).map(x=>{
     const watch=moves.findIndex(o=>freeCard(o)&&o.actionId===x.id)
     const canUse=canActivate(moves,x.id)
     const hint=x.temporary?' · Leaves at round end':x.muted?' · Silenced':watch>=0?' · '+moves[watch].label+(x.k==='s7'?'':' for free'):canUse?' · Activate in '+era(n):''
     return btn(watch>=0?'choose:'+watch:'piece:'+x.id,face(x.k,x.o)+(stack&&x.k==='funding'?'<i class="coins">×'+coins.length+'</i>':'')+(unit(x)?'<i>'+x.power+'</i>':'')+(x.temporary?'<span class="abilitymark">'+icon('crystal')+'</span>':canUse?'<span class="abilitymark">✦</span>':''),watch>=0?'piece watching':'piece',tip(C[x.k].n+(stack&&x.k==='funding'?' × '+coins.length:'')+' · '+label(i)+hint)+' data-piece="'+x.id+'" data-card="'+x.id+'"')
   }).join('')
   const token=i===side?'pam':'bull'
   const flags=b.flags[i]?btn('detail:'+token,'◆ '+b.flags[i],'flagcount','data-flag="'+n+'-'+i+'" '+tip(C[token].n+' × '+b.flags[i])):''
   return '<div class="lane '+color(i)+(row.length||b.power[i]?' occupied':' vacant')+'" data-seat="'+i+'"><strong>'+b.power[i]+'</strong><div class="units">'+pieces+'</div>'+flags+'</div>'
 }
 const q=b.q.map((x,j)=>btn('era:'+n,queueFace(x,j),'queued','data-card="'+x.id+'" data-queue="'+x.id+'" '+tip((j+1)+' · '+C[x.k].n))).join('')
 return '<section class="era '+(n===view.cur?'current':'')+'" data-era="'+n+'">'+
 btn('era:'+n,'<span>'+era(n)+'</span>'+crest+(b.hold!=null?'<span class="'+color(b.hold)+'">'+icon('flag')+'</span>':''),'erahead'+(crest?' controlled':''),tip('Inspect '+era(n)+(summary?' · '+summary:'')+' · '+b.q.length+' in Queue'))+
 lane(other())+'<div class="queue'+(b.q.length>2?' deep':'')+'">'+(q||btn('era:'+n,'Queue empty','empty'))+'</div>'+lane(me)+'</section>'
}
function cardStacks(i){
 const p=view.P[i],top=p.discard.at(-1),last=view.ban.at(-1)
 const stack=(what,n,img,shared=false)=>btn(shared?'purged':'piles:'+i,
   '<span class="cardstack '+(n>1?'thick':'')+'">'+(img||'<span>◇</span>')+'</span><small>'+what+' · '+n+'</small>',
   'stock '+what.toLowerCase(),shared?tip('Purged · '+n+' · View shared pile'):'data-stock="'+i+'-'+what+'"')
 return stack('Deck',p.deck,p.deck?'<img alt="" src="faces/back'+team(i)+'.webp">':'')+
   stack('Discard',p.discard.length,top?face(top.k,top.o):'')+
   (i===me?stack('Purged',view.ban.length,last?face(last.k,last.o):'<span>'+icon('purged')+'</span>',true):'')
}
function historicalBack(){
 return '<img class="historical-back" alt="" draggable="false" src="faces/back-'+mode+'.webp'+(mode==='s'?'?v=3':'')+'">'
}
// Reconstruct groups from counts so the fan never exposes the actual hand order.
function opposingBacks(limit=Infinity){
 const p=view.P[other()],count=Math.min(limit,p.hand),historical=Math.min(count,p.historicalInHand??0)
 return ('<img alt="" draggable="false" src="faces/back'+team(other())+'.webp">').repeat(count-historical)+historicalBack().repeat(historical)
}
function fan(){
 const p=view.P[other()]
 if(!p.hand)return '<div class="rival"></div>'
 return btn('piles:'+other(),opposingBacks(10),'rival',tip(p.hand+' in opposing hand'+(p.historicalInHand==null?'':' · '+p.historicalInHand+' Historical')+' · View card backs'))
}
function handCard(x){
 return btn('hand:'+x.id,face(x.k,x.o),'handcard '+color(me),tip(C[x.k].n)+' data-card="'+x.id+'" data-hand="'+x.id+'"')
}
function showPiece(id){
 const x=view.E.flatMap(b=>b.rows).find(y=>y.id===id)
 if(!x)return
 const opts=view.prompt?.i===me?view.prompt.opts:[]
 const actions=opts.map((o,i)=>{
   if(o.op!=='action'||o.actionId!==id)return ''
   const h=view.P[me].hand.find(h=>h.id===o.hand)
   return choice({k:h.k,owner:h.o,label:C[h.k].n},i,true,'pickcard')
 }).join('')
 if(!actions){
   if(x.temporary)return dialog(preview(x.k,x.o)+'<p class="unavailable">Armored Column · This token leaves at round end. It cannot enter a pile or the reserve.</p>','detail')
   if(x.silence>=view.round&&cmd(x))return dialog(preview(x.k,x.o)+'<p class="unavailable">The Conspiracy · 0 Power and no Action this round.</p>','detail')
   const blocked={
     d11:'This Queue has no non-Historical cards to erase.',
     d15:'You need a friendly Historical unit in this Era to transfer.',
     p2:'There are no tokens in this Era to flip.',
     s3:'You need more friendly Funding in this Era. Units are optional on both sides.',
     s5:'There is no opposing Funding in this Era.',
     s6:'You need friendly Funding in this Era.',
     s9:'The Current Era must be IV or V. You can spend friendly Funding from any Era.',
     bn:'You need a friendly Historical unit in this Era.',
     bp:'You need a Historical unit on either side of this Era.',
     b2:'The Shipwright cannot sail beyond Era V.',
     p6:'You need a friendly token here and a legal placement or flip in an adjacent Era.'
   }
   if((!passage(x.k)&&!blocked[x.k])||x.i!==me||view.prompt?.i!==me||view.prompt.kind!=='turn')return detail(x.k,x.o)
   const reason=x.acted===view.round?'Action already used this round.':x.muted?'Silenced this round.':
     opts.some(o=>o.op==='end')?'You already spent your card this turn.':
     !opts.some(o=>o.op==='discard')?'No cards available to discard.':
     blocked[x.k]||'No eligible units '+(x.k==='c2'?'after '+era(view.cur):'before '+era(view.P[me].deployed))+'.'
   return dialog(preview(x.k,x.o)+'<p class="unavailable">'+reason+'</p>','detail')
 }
 const ability=opts.find(o=>o.op==='action'&&o.actionId===id)
 const scope=passage(x.k)?'<p>'+esc(ability.sub)+'.</p>':['d11','d15'].includes(x.k)?'<p>Repeatable this round. Each use costs one discard.</p>':''
 dialog('<div class="handfocus">'+face(x.k,x.o)+'<div>'+title(esc(C[x.k].n),esc(ability.sub))+scope+'<h4>'+era(ability.e)+' · Discard one card</h4><div class="decision-list">'+actions+'</div></div></div>','large move-picker')
}
function dropShelf(){
 const p=view.P[me],r=view.cur
 const returning=p.zone&&view.prompt?.movingId===p.chief.id
 const cmd=p.zone?btn('pay:deploy:'+p.chief.k,face(p.chief.k)+'<small>'+(returning?'Commander':'Deploy')+'</small>','stock','data-special="deploy"'+(returning?' data-card="'+p.chief.id+'"':'')):btn('piles:'+me,icon('flag')+'<small>Commander</small>','stock away')
 const [held]=p.rew
 const rewind=mode==='s'?btn('objective',face('funding')+'<small>Funding · '+view.reserve.funding+'/15</small>','stock supply',tip('Shared supply · '+view.reserve.funding+' of 15 Funding remaining')):!held?'':held===r
   ?btn('pay:rewind:x'+r,face('x'+r,me)+'<small>Rewind</small>','stock','data-special="rewind"')
   :btn('detail:x'+held,face('x'+held,me)+'<small>From '+eras[held]+'</small>','stock held-rewind',tip(C['x'+held].n+' · Use from '+era(held)))
 return '<div class="stocks">'+cmd+rewind+equippedCard()+cardStacks(me)+'</div>'
}

function choice(o,index,withFace=true,extra=''){
 const label=o.op==='action'?o.label+' · '+era(o.e):o.label
 const thumbnail=withFace&&o.k
 return btn('choose:'+index,(thumbnail?face(o.k,o.owner??me):'')+
   '<span>'+esc(label)+(o.sub?'<small>'+esc(o.sub)+'</small>':'')+'</span>'+icon('arrow'),
   'choice'+(o.op==='play'?' positive':'')+(extra?' '+extra:''))
}
function handDetail(id){
 const h=view.P[me].hand.find(x=>x.id===id)
 if(!h)return
 const plays=[],costs=[]
 for(const [i,o] of legalMoves().entries()){
   if(o.hand!==id)continue
   const group=o.op==='play'?plays:costs
   group.push(choice(o,i,false))
 }
 const heading=title(esc(C[h.k].n),esc(C[h.k].t)+(unit(h)?' · '+C[h.k].p+' Power':''))
 const unavailable=view.prompt?.i===me?'No available play for this card.':'Waiting for your turn.'
 dialog('<div class="handfocus">'+face(h.k,h.o)+'<div>'+heading+
   (plays.length?'<h4>Play</h4>'+plays.join(''):'')+
   (costs.length?'<h4>Discard this card</h4>'+costs.join(''):'')+
   (!plays.length&&!costs.length?'<p>'+unavailable+'</p>':'')+'</div></div>','large move-picker')
}
function board(focusEra=false){
 const v=view,p=v.prompt,active=p?.i===me,current=v.cur,over=v.win!==null
 const previousLeft=$('.timeline')?.scrollLeft,handScroll=$('.hand')?.scrollLeft||0
 const heads='<div class="matchhead">'+btn('objective',icon('flag')+S[mode][0],'bare')+(practice?'':btn('copy',code+icon('copy'),'bare'))+indicator()+'</div>'
 const pick=active&&p.kind!=='turn'
 const watch=active&&!pick&&p.opts.some(freeCard)
 const eames=watch&&p.opts.some(o=>o.free&&o.k==='s7')
 const recall=watch&&p.opts.some(o=>o.free&&o.k==='r2')
 const spent=watch&&p.opts.some(o=>o.op==='end')
 const opts=pick?btn('options',icon('cards')+' Choices','bare reopen'):active?p.opts.map((o,i)=>!o.hand&&o.op!=='shard'&&!freeCard(o)?choice(o,i,false):'').join(''):''
 const r=v.resolution,stepping=atStep()
 const info=over?'Duel ended':stepping?era(r.e)+' Queue':active?(pick||spent?esc(p.title):'Your turn'):label(p.i)+' is deciding…'
 const remote=legalMoves().find(o=>o.op==='action'&&o.e!==current&&o.e!==v.P[me].deployed)
 const hint=r&&!stepping?esc(C[r.k].n)+' · '+label(r.i):
   eames?'Tap Dr. Eames to spend 1 Funding and move a unit back.':
   recall?(p.opts.some(o=>o.free&&o.k==='d6')?'Tap Informant to move or Dictator for Life to erase it for free.':'Tap Dictator for Life to erase it for free.'):
   watch?'Tap the glowing Informant to move your Commander for free.':
   remote?'Tap a ✦ card in any Era to use its Action.':
   active&&!pick&&v.round===1&&v.P[me].hand.length>=5?'Tap or drag a card. Hold for details.':''
 const shell=document.createElement('template')
 const progress=mode==='b'?btn('purged',icon('purged')+' Historical '+blackCount(),'black-count',tip('Historical units purged · '+blackCount()+' · View shared pile')):''
 shell.innerHTML=header(heads)+'<div class="table" data-campaign="'+mode+'"><div class="roundbar">'+player(other())+fan()+'<div class="phase"><img src="mark.svg" alt=""><div><b>Round '+v.round+'</b>'+tag(v.phase)+progress+'</div></div><div class="rivalstock">'+cardStacks(other())+'</div>'+player(me)+'</div>'+
 '<div class="timeline">'+v.E.map(timeline).join('')+'</div>'+
 drawNotice()+
 '<div class="eventbar">'+btn('log',icon('list')+'<span>'+esc(v.log[0])+'</span>','bare',tip('Duel history'))+
 '<aside class="'+(active?'active':'')+'" aria-live="polite">'+(p?.source?btn('detail:'+p.source,icon('info'),'bare source',tip(C[p.source].n)):'')+'<div><h3>'+info+'</h3><small>'+hint+'</small></div>'+opts+'</aside>'+
 btn('menu',icon('tune')+'<span>Menu</span>','bare',tip('Duel menu'))+'</div>'+
 '<div class="lower'+(stepping?' resolving':'')+'">'+dropShelf()+(stepping?queuePanel(r):'')+
 '<div class="hand">'+(v.P[me].hand.map(handCard).join('')||(stepping?'':'<p>Hand empty</p>'))+'</div></div></div>'
 // Preserve the chrome, live art and scroll position when a turn changes.
 // Leave cards with engine choices fresh so an old drop or target cannot survive.
 const next=shell.content
 const activeControl=root.contains(document.activeElement)?document.activeElement?.dataset.a:null
 const currentHeader=$('header')
 if(currentHeader&&$('.table')){
   const head=next.querySelector('header')
   if(head.querySelector('.matchhead').children.length===currentHeader.querySelector('.matchhead')?.children.length){
     head.replaceWith(currentHeader)
   }
 }
 const previous=root.querySelector('.roundbar'),bar=next.querySelector('.roundbar')
 if(previous&&previous._key===bar.innerHTML)bar.replaceWith(previous)
 else bar._key=bar.innerHTML
 root.replaceChildren(next)
 if(activeControl&&/^(?:pace:|hand:|piece:|menu$|sound$)/.test(activeControl)&&!dlg.open){
   const same=root.querySelector('[data-a="'+CSS.escape(activeControl)+'"]')
   same?.focus({preventScroll:true})
 }
 updateConnection();updatePace()
 const tl=$('.timeline')
 const center=n=>tl.children[n].offsetLeft-(tl.clientWidth-tl.children[n].offsetWidth)/2
 tl.scrollLeft=previousLeft??center(current)
 if(!stepping&&focusEra&&previousLeft!=null)tl.scrollTo({left:center(current),behavior:motion()?'smooth':'instant'})

 if(spent)tl.querySelector('.watching')?.scrollIntoView({block:'nearest',inline:'nearest'})
 if(r){
   const col=tl.children[r.e]
   col.classList.add('in-focus')
   const marker=col.querySelector('[data-card="'+r.id+'"]')||document.querySelector('.table [data-piece="'+r.id+'"]')
   marker?.classList.add('resolving-card')
   if(stepping){
     tl.scrollTo({left:center(r.e),behavior:motion()?'smooth':'instant'})
     const panel=$('.queue-step')
     panel.querySelector('.queue-time').style.animationDuration=delayFor(r)+'ms'
     if(panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'})
   }
 }
 $('.hand').scrollLeft=handScroll
 for(const el of document.querySelectorAll('.rival,.hand')){
   const nodes=Array.from(el.children)
   nodes.forEach((card,index)=>{
      const pos=index-(nodes.length-1)/2
      card.style.setProperty('--tilt',pos*(el.matches('.rival')?-6:2)+'deg')
      card.style.setProperty('--lift',Math.min(12,pos*pos*2)+'px')
   })
 }
 inputs=active&&!over?boardInput({table:$('.table'),view:v,me,choose,face,sound,motion,clearLook,handDetail,showPiece,onRelease:origin=>{dropOrigin=origin}}):null
}

const examples={
 assassin:['d7','Assassin · Erasure','d2'],
 shot:['d7','Assassin · Infantry','infantry'],
 wreck:['d7','Assassin · Fighter','fighter'],
 command:['c2','Commander · Erasure','d7'],
 bomb:['d10','Time Bomb','d6','revolutionary','d2'],
 lance:['d14','Time Lance','d9'],
 verdict:['f8','Reign of Terror · Tie','f3','d9'],
 terror:['f8','Reign of Terror','f3']
}
function previewFilm(k){
 const target=$('#preview-unit')?.value,chief=$('#film-chief')?.value
 if(target&&!canTarget(k,target,chief))return
 const setting=$('#film-setting')?.value
 // Only shared effects have a choice of setting. The historical cast
 // always takes precedence, including when it is part of the default cast.
 const mode=setting&&(!target||inScenario(setting,target))?setting:undefined
 const side=$('#film-seat')?.value
 const dress=a=>side&&a.k.startsWith('d')&&unit(a)?{...a,i:Number(side)}:a
 if(battlefields.includes(k)){
   const scene=encounter(k,$('#flag-side').value,$('#attrition').value)
   return cinema.play('battle',scene.cast,undefined,undefined,k,scene)
 }
 if(chapterKeys.includes(k)){
   const scene=previewScene(k,target)
   if(k.startsWith('d')||k.startsWith('s')||k.startsWith('b')){
     if(k.startsWith('d')&&mode&&[scene.mark,...scene.moves,...scene.cast,...scene.losses].filter(Boolean).every(x=>inScenario(mode,x.k)))scene.mode=mode
     if(scene.mark)scene.mark=dress(scene.mark)
     if(scene.restored)scene.restored=dress(scene.restored)
     for(const key of ['moves','cast','losses'])scene[key]=scene[key].map(dress)
   }
   return cinema.play(scene.kind,scene.cast,undefined,undefined,k,scene)
 }
 const blackOrder=k==='command'&&blackChiefs.includes(chief)
 const actors=target?[target]:blackOrder?[chief]:(examples[k]||[]).slice(2)
 const settingFits=mode&&['assassin','bomb','command','lance'].includes(k)&&actors.every(a=>inScenario(mode,a))&&(k!=='command'||(mode==='b')===blackOrder)
 cinema.play(['shot','wreck'].includes(k)?'assassin':k,actors.map(k=>dress({k})),undefined,undefined,k==='command'?chief:undefined,settingFits?{mode}:undefined)
}
function gallery(){
 const cards=(keys,endings)=>'<div class="reels">'+keys.map(k=>{
   const [art,label]=examples[k]||[k,C[k].n]
   const prefix=endings&&chapterKeys.includes(k)?'ending:':'film:'
   return btn(prefix+k,pic(art)+'<span>'+esc(label)+'</span><small>'+(endings?'12s':'4s')+'</small>')
 }).join('')+'</div>'
 const groups=[
   ['In play',Object.keys(examples)],
   ...[...Object.keys(S),'d','x'].map(s=>{
     const group=chapterKeys.filter(k=>!['f8','d7','d10','d14'].includes(k)&&(k==='funding'?s==='s':k[0]===s||s==='p'&&['luther','pope'].includes(k)))
     group.sort((a,b)=>(Number(a.slice(1))||99)-(Number(b.slice(1))||99))
     return [s==='d'?'Revisionists':s==='x'?'Rewinds':S[s][0],group]
   }),['Endings',[...chiefs,'rA','rB','pA','pB','wA','wB','sA','bA','bB']]
 ]
 const targets=(label,accept)=>'<optgroup label="'+esc(label)+'">'+Object.keys(C).filter(accept)
   .sort((a,b)=>C[a].n.localeCompare(C[b].n)).map(k=>'<option value="'+k+'">'+esc(C[k].n)+'</option>').join('')+'</optgroup>'
 const options=targets('Units',k=>unit({k}))
   +targets('Events · '+C.d1.n,k=>canTarget('d1',k))
   +targets('Legacies · '+C.d20.n,k=>canTarget('d20',k))
 const extras='<details class="filmsettings"><summary>Cast &amp; battlefield options</summary><div>'+
   '<label>Shared effects<select id="film-setting"><option value="">Match the cast</option>'+Object.entries(S).map(([key,[name]])=>'<option value="'+key+'">'+esc(name)+'</option>').join('')+'</select></label>'+
   '<label>Revisionist target<select id="film-seat"><option value="">Original colors</option><option value="0">Blue</option><option value="1">Red</option></select></label>'+
   '<label>Commander<select id="film-chief">'+[...chiefs,...blackChiefs].map(k=>'<option value="'+k+'" '+(k==='c2'?'selected':'')+'>'+esc(C[k].n)+'</option>').join('')+'</select></label>'+
   '<label>Capture flag<select id="flag-side"><option>Allies</option><option>Axis</option></select></label>'+
   '<label>Before capture<select id="attrition"><option value="">Flag only</option>'+matchups.map(([a,b])=>'<option value="'+a+'-'+b+'">'+C[a].n+' → '+C[b].n+(a==='artillery'?' · Barrage':'')+'</option>').join('')+'</select></label>'+
   '</div></details>'
 const controls='<div class="reeltools"><input type="search" id="search-film" aria-label="Search films" placeholder="Find a card or film"><select id="film-group" aria-label="Filter by chapter"><option value="">All chapters</option>'+groups.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select><select aria-label="Target" id="preview-unit"><option value="">Original cast</option>'+options+'</select></div>'
 dialog(title('Cinema','The archive')+controls+extras+'<div class="screenings">'+groups.map(([name,keys])=>'<section>'+tag(name)+cards(keys,name==='Endings')+'</section>').join('')+'<p hidden>No matching films.</p></div>','gallery')
 const search=$('#search-film'),group=$('#film-group'),target=$('#preview-unit'),chief=$('#film-chief')
 function apply(){
   const setting=$('#film-setting'),seat=$('#film-seat')
   for(const o of setting.options)o.disabled=!!(o.value&&target.value&&!inScenario(o.value,target.value))
   if(setting.selectedOptions[0]?.disabled)setting.value=''
   seat.disabled=!!target.value&&(!target.value.startsWith('d')||!unit({k:target.value}))
   const q=search.value.trim().toLowerCase()
   let visible=0
   dlg.querySelectorAll('.screenings section').forEach((section,j)=>{
     let n=0
     for(const b of section.querySelectorAll('button')){
        b.hidden=!b.textContent.toLowerCase().includes(q)||!!target.value&&(!b.dataset.a.startsWith('film:')||!canTarget(b.dataset.a.slice(5),target.value,chief.value))
        if(!b.hidden)n++
     }
     section.hidden=!!(group.value&&Number(group.value)!==j)||n===0
     if(!section.hidden)visible++
   })
   const empty=$('.screenings p')
   empty.hidden=!!visible
   empty.textContent=target.value?'No matching films for '+C[target.value].n+'. Choose Original cast to show all targets.':'No matching films.'
   dlg.scrollTop=0
 }
 search.oninput=group.onchange=target.onchange=chief.onchange=apply
}
function result(){
 const v=view,clip=finale(v)
 const rows=[['play','Cards played'],['secure','Secured'],['action','Actions'],['rewind','Rewinds']]
 if(mode==='s')rows.push(['purges','Purged Revisionists'])
 const stat=(i,k)=>k==='purges'?purged(i):v.stats[i][k]
 const stats=v.stats?'<table><thead><tr><th>'+label(0)+'</th><th>Round '+v.round+'</th><th>'+label(1)+'</th></tr></thead><tbody>'+
   rows.map(([k,t])=>'<tr><td>'+stat(0,k)+'</td><th>'+t+'</th><td>'+stat(1,k)+'</td></tr>').join('')+'</tbody></table>':''
 const heading=v.win===2?'Stalemate':label(v.win)+'<small>Has Rewritten History</small>'
 dialog('<img class="crest" src="mark.svg" alt="">'+tag(S[mode][0])+'<h2>'+heading+'</h2><p>'+esc(v.reason)+'</p>'+rewardBanner()+blackScore()+stats+(v.ban.length?purgeLink():'')+
   (me?'<p>The host can start a rematch.</p>':'')+'<div class="commands">'+
   (me?'':btn('again','Play again','gold'))+(clip?btn('replay','Replay ending','outline'):'')+btn('leave','Main menu','outline')+'</div>','epilogue')
}
function menu(){
 if(view.win!==null)return result();
 dialog(title('Duel menu',practice?'Practice':code)+preferences()+btn('guide','How to play','outline wide')+btn('archive','Card archive','outline wide')+btn('end:draw',offer===me?'Draw offered':'Offer a draw','outline wide')+btn('confirm','Concede','outline wide')+btn('leave','Leave room','bare wide'))
}
function logbook(){dialog(title('Duel history','Newest first')+'<ol>'+view.log.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>')}
async function copy(link){let text=link?location.origin+location.pathname+'?room='+code:code;try{await navigator.clipboard.writeText(text);toast(link?'Invite link copied':'Room code copied')}catch{dialog(title('Share room','Invite a friend')+'<input readonly value="'+esc(text)+'">');dlg.querySelector('input').select()}}
// A highlight points to a specific engine choice, including when identical
// copies of a card are in play. Only a committed legal choice crosses the wire.
let inputs=null,dropOrigin=null
const suspendDrag=returnCard=>inputs?.cancel(returnCard)
const legalMoves=()=>view?.prompt?.i===me&&view?.prompt.kind==='turn'&&view.win===null?view.prompt.opts:[]
// Draw the enlarged face outside scrollable rows so it can extend past
// the edge of the hand without changing any hit boxes or drag destinations.
let magnified=null,lookTimer
const readableCards='.queue-art,.handcard,.queued,.poolcard,.library button,.black-cards button,.expanded,.pickcard:not(.choice),.stock'
function clearLook(){
  clearTimeout(lookTimer)
  magnified?.remove()
  magnified=null
}
function lookAt(button){
  clearLook()
  const face=button.querySelector('img.face')
  if(!face)return
  lookTimer=setTimeout(()=>{
    if(!face.isConnected||inputs?.busy||dlg.open&&!dlg.contains(button))return
    const r=face.getBoundingClientRect()
    if(!r.width||!r.height)return
    const scale=Math.min(1.5,(innerWidth-24)/face.offsetWidth,(innerHeight-24)/face.offsetHeight)
    if(scale<=1)return
    const w=face.offsetWidth*scale,h=face.offsetHeight*scale
    const left=Math.max(12,Math.min(innerWidth-w-12,r.left+(r.width-w)/2))
    const top=Math.max(12,Math.min(innerHeight-h-12,r.top+(r.height-h)/2))
    magnified=face.cloneNode()
    magnified.className='reading-card'
    magnified.setAttribute('aria-hidden','true')
    Object.assign(magnified.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'})
    ;(dlg.open?dlg:document.body).append(magnified)
    if(motion())magnified.animate([
      {transform:'translate('+(r.left+r.width/2-left-w/2)+'px,'+(r.top+r.height/2-top-h/2)+'px) scale('+(1/scale)+')'},
      {transform:'none'}
    ],{duration:145,easing:'ease-out'})
  },140)
}
document.addEventListener('pointerover',e=>{
  if(e.buttons||e.pointerType==='touch'||inputs?.busy)return
  const button=e.target.closest(readableCards)
  if(button&&!button.contains(e.relatedTarget))lookAt(button)
})
document.addEventListener('pointerout',e=>{
  const button=e.target.closest(readableCards)
  if(button&&!button.contains(e.relatedTarget))clearLook()
})
document.addEventListener('focusin',e=>{
  if(e.target.matches(readableCards)&&e.target.matches(':focus-visible'))lookAt(e.target)
})
for(const type of ['pointerdown','focusout','scroll','resize','blur','keydown','close']){
  window.addEventListener(type,clearLook,true)
}


document.addEventListener('pointermove',e=>inputs?.move(e))
document.addEventListener('pointerup',e=>inputs?.release(e))
for(const type of ['pointercancel','lostpointercapture']){
 document.addEventListener(type,e=>inputs?.lost(e))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){suspendDrag(false);clearLook()}})
window.addEventListener('blur',()=>suspendDrag(true))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open)inputs?.escape()})

function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('Fullscreen unavailable'))}
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input'))fullscreen()});
dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return
 const r=dlg.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
})
installControls(root,dlg,b=>{
 if(!b.dataset.a)return
 let [a,k,arg]=b.dataset.a.split(':')
 if(a!=='sound')mix.play(['lockrewind','begin','again'].includes(a)?'press':'tap')
 switch(a){
 case 'home':if(screen==='battle')menu();else if(['setup','connecting'].includes(screen))dialog(title('Leave this room?','Return to menu')+btn('leave','Leave room','gold wide'));else leave();break;
 case 'leave':leave();break;
 case 'settings':settingsMenu();break;
 case 'shards':showShards();break;
 case 'shard-view':shardDetails(k);break;
 case 'shard-play':shardDetails(view.P[+k].shard,+k);break;
 case 'shard-flip':flipShard(b);break;
 case 'equip':if(screen==='setup'&&!mine&&earned.owns(k)){equipped=equipped===k?null:k;dlg.close();setup()}break;
 case 'use-shard':{const n=shardMove();if(n>=0)choose(n);break}
 case 'result':result();break;
 case 'films':case 'speed':{
   if(a==='films'){films=k;prefs.set('rwFilms',k);if(k!=='all'&&cinema.inline)cinema.stop(true)}
   else {quick=k==='fast';prefs.set('rwQuick',quick?'1':'0');if(atStep()){const el=$('.queue-time');el.style.animationDuration=delayFor(view.resolution)+'ms';scheduleQueue();sync()}}
   for(const el of b.parentNode.querySelectorAll('button')){el.classList.toggle('selected',el===b);el.setAttribute('aria-pressed',el===b)}
   break
 }
 case 'sound':toggleSound();sound();break;
 case 'full':fullscreen();break;
 case 'create':case 'practice':scenarios(a==='practice');break;
 case 'scenario':mode=k;document.querySelectorAll('.scenario').forEach(x=>{x.classList.toggle('picked',x===b);x.setAttribute('aria-pressed',x===b)});break;
 case 'begin':rememberName(0);window.scrollTo(0,0);startRoom(practice?'':roomCode(),0);break;
 case 'join':joinForm();break;
 case 'gallery':gallery();break;
 case 'film':previewFilm(k);break;
 case 'ending':cinema.play(k,[]);break;
 case 'replay':dlg.close();cinema.play(finale(view),view.cast,result);break;
 case 'guide':guide();break;
 case 'objective':objective();break;
 case 'close':dlg.close();break;
 case 'archive':archive();break;
 case 'filter':filter=k;archive();break;
 case 'read':dialog(preview(k)+btn('archive','Back to archive','outline wide'),'detail');break;
 case 'detail':detail(k,arg===undefined?me:+arg);break;
 case 'quick':case 'toggle':togglePick(k);break;
 case 'swap':if(!mine&&pool.includes(k)&&!picks.includes(k)&&picks.includes(arg)){picks[picks.indexOf(arg)]=k;dlg.close();redrawPicks()}break;
 case 'chief':{
   if(k===chief)break
   if(mode==='b'){
     if(me||mine||sets[1]||!blackChiefs.includes(k))break
     side=blackChiefs.indexOf(k)
     switchSide(k)
     setup();sync()
     break
   }
   chief=k
   for(const el of document.querySelectorAll('.chiefs button')){
     el.classList.toggle('picked',el===b);el.setAttribute('aria-pressed',el===b)
   }
   $('.biography').innerHTML=captain()
   if(motion())$('.portrait img').animate([{opacity:.6,scale:1.035},{opacity:1,scale:1}],{duration:320,easing:'ease-out'})
   redrawPicks()
   break
 }
 case 'preset':if(!mine){picks=preset();redrawPicks()}break;
 case 'ready':if(mode==='s'&&!earned.count())ready();else chooseRewind();break;
 case 'bring':bringShard(k);break;
 case 'rewind':pickRewind(+k);break;
 case 'lockrewind':ready();break;
 case 'copy':case 'link':copy(a==='link');break;
 case 'piles':pile(+k);break;
 case 'purged':showPurged();break;
 case 'purged-card':showPurgedCard(+k);break;
 case 'options':showOptions();break;
 case 'zoom':{
   const x=view.E[+k].q[+arg];
   if(x)dialog(preview(x.k,x.o)+btn('era:'+k,'Back to '+era(+k)+' Queue','outline wide'),'detail');
   break
 }
 case 'era':inspectEra(+k);break;
 case 'reset-order':if(!dlg.open)inputs?.order?.reset();break;
 case 'apply-order':if(!dlg.open&&inputs?.order)choose(inputs.order.ids());break;
 case 'piece':
   if(dlg.open||!inputs?.tapPiece(+k))showPiece(+k)
   break;
 case 'hand':if(!inputs?.tapHand(+k))handDetail(+k);break;
 case 'pay':if(!inputs?.tapStock(k))detail(arg);break;
 case 'pace':pace(k,view.serial);break;
 case 'examine':
   if(!paused)pace('pause',view.serial)
   detail(k,view.resolution.o);break;
 case 'choose':choose(+k);break;
 case 'log':logbook();break;
 case 'menu':menu();break;
 case 'confirm':dialog(title('Concede the duel?','End match')+btn('end:resign','Concede','gold wide')+btn('close','Cancel','outline wide'));break;
 case 'end':dlg.close();if(me)net.send({type:'end',what:k,id:roundId});else finish(0,k);break;
 case 'again':dlg.close();resetLobby();roundId=coin();init=coin()%2;side=coin()%2;if(mode==='b')assignBlackDeath();screen='setup';setup();sync();break;
 }
});
window.addEventListener('beforeunload',e=>{if(!practice&&view&&view.win===null&&!me){e.preventDefault();e.returnValue=''}});
window.render_game_to_text=()=>JSON.stringify({screen,code,status,mode,me,chief,picks,rewindPick,equipped,view});
const canvas=$('#dust'),ctx=canvas.getContext('2d')
function particles(){
 if(screen!=='home')return
 canvas.width=innerWidth;canvas.height=innerHeight
 if(motion()){
   ctx.fillStyle='#ffe8a4'
   for(let j=1;j<=78;j++){
     ctx.globalAlpha=.12+(j%6)*.08;ctx.beginPath()
     ctx.arc((j*.618034%1)*innerWidth,(j*j*.2351%1)*innerHeight,j%4*.37+.35,0,7)
     ctx.fill()
   }
 }
}
window.advanceTime=particles
window.addEventListener('resize',particles)
home();const linkCode=new URLSearchParams(location.search).get('room');if(linkCode&&/^[A-Z2-9]{6}$/.test(linkCode))joinForm(linkCode);
