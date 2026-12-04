/* Kalm native extras: daily reminders, background audio service, user recordings */
(()=>{
const P=window.Capacitor&&Capacitor.Plugins,native=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()),L=(a,b)=>lang==='ne'?b:a;
/* ----- daily reminder ----- */
async function sched(r){const N=P&&P.LocalNotifications;if(!N)return false;try{await N.cancel({notifications:[{id:1}]})}catch(e){}if(!r.on)return true;const p=await N.requestPermissions();if(p.display!=='granted')return false;const[h,m]=r.t.split(':').map(Number);await N.schedule({notifications:[{id:1,title:'Kalm',body:L('Take a calm minute 🌿','एक शान्त क्षण लिनुहोस् 🌿'),smallIcon:'ic_stat_kalm',schedule:{on:{hour:h,minute:m},allowWhileIdle:true}}]});return true}
const m0=views.me;views.me=()=>{m0();const r=LS('rem',{on:false,t:'20:00'}),d=document.createElement('div');
 d.innerHTML=`<h2>${L('Daily reminder','दैनिक सम्झना')}</h2><div class="card"><div style="display:flex;gap:10px;align-items:center"><input type="time" id="rt" value="${r.t}" style="flex:1;font:inherit;padding:10px;border-radius:12px;border:0"><button class="chip ${r.on?'on':''}" id="ron" style="margin:0">${r.on?L('On','खुला'):L('Off','बन्द')}</button></div><p id="rn" style="margin-top:8px">${native?'':L('Reminders work in the Android app.','सम्झना एन्ड्रोइड एपमा मात्र काम गर्छ।')}</p></div>`;
 $('#v').appendChild(d);
 $('#rt').onchange=e=>{r.t=e.target.value||'20:00';SV('rem',r);if(r.on)sched(r).catch(()=>{})};
 $('#ron').onclick=async()=>{r.on=!r.on;let ok=true;if(native)try{ok=await sched(r)}catch(e){ok=false}else ok=false;if(!ok&&r.on){r.on=false;$('#rn').textContent=native?L('Please allow notifications in phone settings.','कृपया फोन सेटिङमा सूचना अनुमति दिनुहोस्।'):L('Reminders work in the Android app.','सम्झना एन्ड्रोइड एपमा मात्र काम गर्छ।');$('#ron').textContent=L('Off','बन्द');$('#ron').classList.remove('on');return}SV('rem',r);views.me()}};
if(native&&LS('rem',{}).on)sched(LS('rem')).catch(()=>{});
/* ----- keep audio alive in background (foreground service while sounds play) ----- */
let fg=false;setInterval(()=>{const F=native&&P.ForegroundService;if(!F)return;const on=!!(cur||Object.keys(window.KMix||{}).length);
 if(on&&!fg){fg=true;F.requestPermissions().catch(()=>{});F.startForegroundService({id:7,title:'Kalm',body:L('Playing sounds','आवाज बज्दैछ'),smallIcon:'ic_stat_kalm'}).catch(()=>fg=false)}
 else if(!on&&fg){fg=false;F.stopForegroundService().catch(()=>{})}},2000);
/* ----- your own recordings: sounds/list.json ----- */
fetch('sounds/list.json').then(r=>r.json()).then(list=>list.forEach(it=>{
 let buf=null,pr=null;const load=()=>pr||(pr=fetch('sounds/'+it.file).then(r=>r.arrayBuffer()).then(a=>ctx().decodeAudioData(a)).then(b=>buf=b));
 SOUNDS[it.id]=[it.emoji||'🎵',it.name,c=>{const g=c.createGain();let src=null;const mk=()=>{src=c.createBufferSource();src.buffer=buf;src.loop=true;src.connect(g);src.start()};
  return{s:{start(){buf?mk():load().then(mk).catch(()=>{})},stop(){try{src&&src.stop()}catch(e){}}},g,x:[]}}]})).catch(()=>{});
})();
