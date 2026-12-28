import {storage} from './storage.js'
const tickets=storage('sessionStorage')
// PeerJS provides rendezvous. The browser which created the room owns the match.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>alphabet[b%32]).join('');
export function connect(code,host,notice,receive){
 const id='rewound-v1-'+code, key='rw-ticket-'+code;
 let ticket=tickets.get(key)||crypto.randomUUID();tickets.set(key,ticket);
 let peer,channel,closed=false,opening=false,timer,heartbeat,last=0;
 function status(s){if(!closed)notice(s)}
 function send(data){if(!channel?.open)return false;channel.send(data);return true}
 function retry(msg){
   if(closed||timer)return;
   status(msg);timer=setTimeout(()=>{timer=null;if(!closed&&!channel?.open){if(!peer||peer.destroyed)start();else if(peer.disconnected)peer.reconnect();else if(!host)dial()}},3400)
 }
 function attach(c){
   let ready=false,accepted=false;
   c.on('open',()=>{
     if(closed)return c.close();
     if(host&&channel?.open&&channel.metadata.ticket!==c.metadata?.ticket){c.send({type:'full'});setTimeout(()=>c.close(),400);return}
     if(host&&(!c.metadata?.ticket||tickets.get(key+'-guest')&&tickets.get(key+'-guest')!==c.metadata.ticket)){c.send({type:'full'});setTimeout(()=>c.close(),400);return}
     if(host)tickets.set(key+'-guest',c.metadata.ticket);
     if(channel&&channel!==c){const old=channel;channel=c;old.close()}
     channel=c;last=Date.now();ready=true;opening=false;
     clearTimeout(timer);timer=null;
     if(host){send({type:'hello'});status('Connected');receive({type:'sync'})}
     // The host's hello can arrive before this end has opened the channel.
     // Request a fresh snapshot, but wait for acceptance before enabling Ready.
     else send({type:'sync'})
   });
   c.on('data',m=>{
     if(closed||channel!==c||!m||typeof m!=='object')return;
     last=Date.now();if(!host&&m.type==='full'){closed=true;notice('Room full. Ask the host for a new code.');peer.destroy();clearInterval(heartbeat);return}
     if(!host){
       const snapshot=Number.isInteger(m.id)&&((m.type==='lobby'&&typeof m.mode==='string')||(m.type==='state'&&m.v))
       if(!accepted&&(m.type==='hello'||snapshot)){accepted=true;status('Connected')}
       if(m.type==='hello')return
     }
     if(m.type!=='ping')receive(m)
   });
   const lost=()=>{if(closed||channel!==c&&(ready||channel?.open))return;if(channel===c)channel=null;opening=false;retry('Connection lost · reconnecting…')};
   c.on('close',lost);c.on('error',lost);
   const openTimeout=setTimeout(()=>{if(!ready&&!closed&&!channel?.open){c.close();lost()}},16000)
   c.on("open",()=>clearTimeout(openTimeout))
 }
 function dial(){if(!opening&&!closed&&!channel?.open){opening=true;attach(peer.connect(id,{reliable:true,serialization:'json',metadata:{ticket}}))}}
 function start(){
   if(closed)return;
   peer=new Peer(host?id:undefined,{secure:true,debug:0});
   peer.on('connection',c=>host?attach(c):c.close());
   peer.on('open',()=>{if(channel?.open)return;if(host)status('Room open');else dial()});
   peer.on('disconnected',()=>{if(!closed&&!peer.destroyed)setTimeout(()=>{if(!closed&&peer.disconnected&&!peer.destroyed)peer.reconnect()},2500)});
   peer.on('error',err=>{
     if(closed||channel?.open)return;
     opening=false;
     if(err.type==='unavailable-id'){retry('Code in use · retrying…');return}
     retry(err.type==='peer-unavailable'?'Room not found · retrying…':'Cannot reach room service · retrying…')
   })
 }
 start();
 heartbeat=setInterval(()=>{
   if(channel?.open){if(Date.now()-last>60000){channel.close();return}send({type:'ping'})}
   else if(!peer.open&&!closed&&!timer)retry('Connecting to room service…')
 },7000);
 return {send,close(){closed=true;clearTimeout(timer);clearInterval(heartbeat);channel?.close();peer?.destroy();if(host)tickets.set(key+'-guest',null)}}
}

