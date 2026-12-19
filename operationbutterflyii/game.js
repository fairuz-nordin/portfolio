const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
// Power indices match the HUD and the 1–5 keys.
// Bay zero is scenery. Other bays use the same index as crew, plus one.
const lotFiles=["lot.webp","HFZ-Saga.png","FRZ-Ativa.png","AZR-Xpander.png","ADU-eMAS7.png","ZUL-Satria-Neo.png","FIO-Bezza.png"];
const bays=[222,491,764,1048,1325,1616], sizes=[250,255,277,268,247,249];
const lotCanvas=$("#escape");
let lotArt, runners, escapeScene=null;
function loadLot(textures){
  const source=key=>textures.get(key).getSourceImage();
  lotArt=lotFiles.map((_,i)=>source("bay"+i));
  runners=["3","frz3","azr3","adu3","zul3","fio3"].map(source);
}
function leaveOffice(){
  const bay=crew[0]+1;
  const party=[bay,0,...crew.slice(1).map(i=>i+1)];
  const arrive=1.6+Math.abs(bays[bay]-960)/495;
  const depart=arrive+.23*(party.length-1)+.75;
  escapeScene={bay,party,arrive,depart,t:0};
  lotCanvas.hidden=false;
  drawLot(escapeScene);
}
function escapeTick(ms){
  const s=escapeScene;
  if(document.hidden)return;
  const prev=s.t;
  s.t+=Math.min(ms,75)/1000;
  for(const [at,fx] of [[.23,"chirp"],[.64,"chirp"],[s.depart-.32,"shut"],[s.depart,"motor"]])
    if(prev<at && s.t>=at)sound.car(fx);
  if(s.t>=s.depart+2.15){
    escapeScene=null;
    lotCanvas.hidden=true;
    if(day===5) playFilm("Ending_v2.mp4",()=>showResults(true)); else showResults(true);
  }else drawLot(s);
}
function drawLot({bay,party,arrive,depart,t}){
  const c=lotCanvas.getContext("2d"),X=bays[bay],W=sizes[bay];
  const clamp=v=>Math.min(1,Math.max(0,v));
  const smooth=v=>clamp(v)**2*(3-2*clamp(v));
  const drive=Math.max(0,t-depart), travel=drive*drive*235;
  const doors=smooth((t-arrive+.54)/.32)*(1-smooth((t-depart+.56)/.25));
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function poly(pts,color){
    c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill();
  }
  c.drawImage(lotArt[0],0,0,1920,1080);
  function car(i){
    const moving=i===bay;
    const x=bays[i]-(moving?travel*1.34:0),y=844+(moving?travel:0);
    const w=sizes[i]*(moving?1+travel*.00045:1);
    c.save();c.translate(x,y);c.scale(w,w);
    poly([[-.46,-.09],[-.14,.01],[.49,-.29],[.19,-.38]],'#0c163e66');
    c.drawImage(lotArt[i+1],-.5,-.84,1,1);
    if(moving && ((t>.23&&t<.43)||(t>.64&&t<.84))){
      for(const [a,b] of [[-.409,-.26],[-.1,-.20],[.436,-.444]]){
        const g=c.createRadialGradient(a,b,0,a,b,.118);
        g.addColorStop(0,'#fffbd7');g.addColorStop(.25,'#ffba28');g.addColorStop(1,'#ff950000');
        oval(a,b,.118,.118,g);
      }
    }
    c.restore();
  }
  function person(id,k,front){
    const u=t-.28-k*.23, total=arrive-.28, left=total-u;
    if(u<0||left<=0)return;
    const near=k%2===1;
    if(front!==(near&&left<.52))return;
    const tx=X+(near?.34:-.18)*W;
    const lane=tx+85;
    let x=960,y=590,row=0;
    if(u<.29)y+=u*145;
    else if(left>.58){
      x+=(lane-960)*clamp((u-.29)/(total-.87));
      row=lane<960?3:1;y=632-8*(k%2);
    }else{
      let f=1-left/.58;
      x=lane+(tx-lane)*f;y=632+(near?166:95)*f;
    }
    const frame=Math.floor(u*13)%4;
    const h=108+clamp((y-630)/150)*18;
    c.save();c.globalAlpha=clamp(u*10)*clamp(left*6);
    oval(x,y,23,6,'#121a396e');
    c.drawImage(runners[id],frame*256,row*256,256,256,x-h/2,y-h*.96,h,h);
    c.restore();
  }
  party.forEach((id,k)=>person(id,k,false));
  for(let i=0;i<6;i++)if(i!==bay)car(i);
  if(drive>0&&drive<1.45){
    for(let j=0;j<13;j++){
      const a=drive-j*.055;if(a<0||a>.65)continue;
      oval(X+65-235*(j*.055)**2*1.34+a*76,787+235*(j*.055)**2-36*a+Math.sin(j)*12,13+43*a,9+21*a,'rgba(238,225,201,'+(.45*(1-a/.65))+')');
    }
  }
  car(bay);
  if(doors>0){
    c.save();c.translate(X,844);c.scale(W,W);
    poly([[.045,-.399],[.084,-.532],[.233,-.575],[.262,-.258],[.056,-.148]],'#0a1221');
    c.restore();
  }
  party.forEach((id,k)=>person(id,k,true));
  if(doors>0){
    c.save();c.translate(X+.05*W,844-.39*W);c.scale(W,W);
    c.transform(1,.91*doors,.09*doors,1,0,0);
    poly([[0,0],[.034,-.14],[.194,-.194],[.214,.135],[0,.25]],'#0c1525');
    poly([[.01,-.006],[.044,-.126],[.18,-.175],[.186,-.072]],'#34516b');
    poly([[.008,.01],[.192,-.062],[.201,.126],[.01,.231]],bay>=4?'#dfdbdb':'#303547');
    poly([[.118,-.009],[.178,-.029],[.178,-.016],[.118,.005]],'#9eacbd');
    c.restore();
  }
  if(t<depart){
    c.save();c.globalAlpha=clamp((depart-t)*3);
    c.translate(X,468+5*Math.sin(6*t));c.fillStyle='#091b31';
    c.beginPath();c.roundRect(-110,-31,220,58,16);c.fill();
    c.textAlign='center';c.font='bold 27px sans-serif';c.fillStyle='#85ffdf';
    c.fillText(names[bay-1]+'  •  DRIVER',0,7);
    poly([[-16,34],[16,34],[0,52]],'#85ffdf');c.restore();
  }
  const fade=Math.max(1-t/.24,(drive-1.83)/.32);
  if(fade>0){c.fillStyle='rgba(7,15,28,'+clamp(fade)+')';c.fillRect(0,0,1920,1080)}
}

const cutFiles = ["FRZ.webp","AZR.webp","ADU.webp","ZUL.webp","FIO.webp","ADR.webp","JOE.webp"];
const ADR_CUT = 5, JOE_CUT = 6;
let cut = null, cutTextures;
const veil = $("#cutin"), panel = $("#portrait"), pen = panel.getContext("2d");
// Same ordering as cutFiles, followed by HFZ's deployment.
const characterFX=(()=>{
 const clips=Array.from(document.querySelectorAll('audio[data-cast]'));
 let voice=null;
 const cache=new Map();
 function load(ctx,i){
   if(cache.has(i))return;
   cache.set(i,null);
   const request=new XMLHttpRequest();
   request.open('GET',clips[i].src);
   request.responseType='arraybuffer';
   const fail=()=>cache.delete(i);
   request.onerror=fail;
   request.onload=()=>ctx.decodeAudioData(request.response,buffer=>{
     cache.set(i,buffer);
     if(cut?.i===i||(i===8&&victoryRun))sync();
   },fail);
   request.send();
 }
 function warm(ctx){clips.forEach((_,i)=>load(ctx,i))}
 function stop(){
   if(!voice)return;
   const {source,gain}=voice,now=source.context.currentTime;
   gain.gain.setTargetAtTime(0,now,.004);
   source.stop(now+.022);voice=null;
 }
 function sync(){
   const ctx=sound.context;
   const owner=victoryRun||cut;
   if(!owner||!ctx||!sound.enabled||document.hidden||dialog.open||!stage.hidden||ctx.state!=='running')return stop();
   const win=!!victoryRun;
   if(win&&!owner.failed&&(movie.paused||movie.seeking||movie.readyState<2))return stop();
   const offset=win?(owner.failed?(performance.now()-owner.stillAt)/1000:movie.currentTime)
      :(cut.elapsed+performance.now()-cut.last)/1000;
   if(voice?.owner===owner&&(!win||Math.abs(ctx.currentTime-voice.origin-offset)<.095))return;
   stop();
   const index=win?8:cut.i,buffer=cache.get(index);
   if(!buffer){load(ctx,index);return}
   if(offset>=buffer.duration)return;
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffer;gain.gain.value=.82;source.connect(gain);gain.connect(ctx.destination);
   source.onended=()=>{source.disconnect();gain.disconnect()};
   voice={source,gain,owner,origin:ctx.currentTime-offset};source.start(0,offset);
 }
 document.addEventListener('visibilitychange',sync);
 return {warm,stop,sync};
})();

function startCut(i) {
  if (cut) return;
  cut = {i, elapsed:0, last:performance.now(), frame:-1};
  sound.stop();
  veil.hidden = false;
  drawCut(0);characterFX.sync();
}
function drawCut(frame) {
  if (frame === cut.frame) return;
  cut.frame = frame;
  pen.clearRect(0,0,640,432);
  if(cut.i===WING_CUT)return deployFrame(frame);
  pen.drawImage(cutTextures[cut.i],frame%6*384,Math.floor(frame/6)*259,384,259,0,0,640,432);
}
function tickCut() {
  const now = performance.now();
  cut.elapsed += now - cut.last;
  cut.last = now;
  if (cut.elapsed < 3000) {
    drawCut(Math.floor(cut.elapsed*12/1000));
    return;
  }
  const i = cut.i;
  characterFX.stop();cut = null;
  veil.hidden = true;
  if (i === ADR_CUT) return deskReturn();
  if(i===WING_CUT){
    flight=true;$("#power").hidden=true;football.visible=ballShade.visible=false;grace=Infinity;gesture=null;distraction=0;enter("Return");resetJoe();
    tell("Flight online  •  Fly to the green EXIT",4);return;
  }
  if (i === JOE_CUT) {
    j.ask=0; j.call=1.6; j.rest=6.6;
    seenAt=[px,py];
    enter("Detected");
    j.report=true;
    tell("JOE called ADR! Break line of sight.",2);
    return;
  }
  applyPower(i);
}

const files = [
  "office.webp",
  "HFZ-01.webp",
  "HFZ-02.webp",
  "HFZ-03.webp",
  "HFZ-04.webp",
  "boss.webp",
  "friend.webp",
  "harness.png",
  "zADU.webp",
  "zAZR.webp",
  "zFIO.webp",
  "zZUL.webp",
  "zzparts.png",
  "zzzWatch.webp",
  "zzzz2.webp",
  "zzzz3.webp",
  "zzzz5.webp",
  "zzzz6.webp",
  "zzzz7.webp",
  "zzzz8.webp",
  "zzzz9.webp",
  "zzzzzInteract.webp",
  "zzzzzzFRZ-02.webp",
  "zzzzzzFRZ-03.webp",
  "zzzzzzFRZ-04.webp",
  "zzzzzzFRZ-05.webp",
  "zzzzzzFRZ-06.webp",
  "zzzzzzFRZ-07.webp",
  "zzzzzzFRZ-08.webp",
  "zzzzzzzAZR-02.webp",
  "zzzzzzzAZR-03.webp",
  "zzzzzzzAZR-04.webp",
  "zzzzzzzAZR-05.webp",
  "zzzzzzzAZR-06.webp",
  "zzzzzzzAZR-07.webp",
  "zzzzzzzAZR-08.webp",
  "zzzzzzzzADU-02.webp",
  "zzzzzzzzADU-03.webp",
  "zzzzzzzzADU-04.webp",
  "zzzzzzzzADU-05.webp",
  "zzzzzzzzADU-06.webp",
  "zzzzzzzzADU-07.webp",
  "zzzzzzzzADU-08.webp",
  "zzzzzzzzzZUL-02.webp",
  "zzzzzzzzzZUL-03.webp",
  "zzzzzzzzzZUL-04.webp",
  "zzzzzzzzzZUL-05.webp",
  "zzzzzzzzzZUL-06.webp",
  "zzzzzzzzzZUL-07.webp",
  "zzzzzzzzzZUL-08.webp",
  "zzzzzzzzzzFIO-02.webp",
  "zzzzzzzzzzFIO-03.webp",
  "zzzzzzzzzzFIO-04.webp",
  "zzzzzzzzzzFIO-05.webp",
  "zzzzzzzzzzFIO-06.webp",
  "zzzzzzzzzzFIO-07.webp",
  "zzzzzzzzzzFIO-08.webp",
  "zzzzzzzzzzzJOE-01.webp",
  "zzzzzzzzzzzJOE-02.webp",
  "zzzzzzzzzzzJOE-03.webp",
  "zzzzzzzzzzzJOE-04.webp",
  "zzzzzzzzzzzJOE-05.webp",
  "zzzzzzzzzzzJOE-06.webp",
  "zzzzzzzzzzzJOE-07.webp",
  "zzzzzzzzzzzJOE-08.webp",
];
let keys = {},
  stick = [0, 0],
  overview = false,
  actor,
  world,
  dir = 1,
  phase = 0,
  px,
  py;
const sound = (() => {
  let ctx,
    bus,
    noise,
    enabled = true,
    foot = 0,
    side = 0;
  const button = $("#sound");
  try {
    enabled = localStorage.getItem("butterfly.sound") !== "off";
  } catch {}
  function label() {
    button.textContent = enabled ? "Sound on" : "Sound off";
    button.setAttribute("aria-pressed", String(enabled));
  }
  function stop() {
    foot = 0;
    if (!ctx) return;
    if (bus) {
      const old = bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.005);
      setTimeout(() => old.disconnect(), 90);
    }
    bus = ctx.createGain();
    bus.gain.value = 0.56;
    bus.connect(ctx.destination);
  }
  function unlock() {
    if (!enabled) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        stop();
        ctx.onstatechange=()=>{syncTheme();characterFX.sync()};characterFX.warm(ctx);
        noise = ctx.createBuffer(
          1,
          Math.ceil(ctx.sampleRate * 0.15),
          ctx.sampleRate,
        );
        let samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended" || ctx.state === "interrupted")
        ctx.resume().catch(() => {});
    } catch {
      enabled = false;
      label();
    }
  }
  function note(hz, duration, volume, type = "sine", delay = 0, end = hz) {
    const t = ctx.currentTime + delay,
      g = ctx.createGain();
    let src;
    if (type === "noise") {
      src = ctx.createBufferSource();
      src.buffer = noise;
      let filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = hz;
      src.connect(filter);
      filter.connect(g);
    } else {
      src = ctx.createOscillator();
      src.type = type;
      src.frequency.setValueAtTime(hz, t);
      src.frequency.exponentialRampToValueAtTime(end, t + duration);
      src.connect(g);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    g.connect(bus);
    src.start(t);
    src.stop(t + duration + 0.01);
  }
  const cues = {
    Suspicious: [523, 698],
    Detected: [932, 932, 1244],
    Search: [523, 392],
    Caught: [392, 370, 294, 196],
    recruit: [392, 494, 587, 784],
    part: [784, 1175, 1568],
    coach: [392, 494, 587, 784, 988],
    power: [330, 494, 659, 988],
    win: [523, 659, 784, 1047, 988, 1175, 1568],
    timeout: [330, 294, 247, 165],
    on: [659, 880],
  };
  function play(name) {
    if (!ctx || !enabled) return;
    if (name === "kick") {
      note(195, 0.16, 0.28, "sine", 0, 47);
      note(1500, 0.09, 0.14, "noise");
      return;
    }
    if (!cues[name]) return;
    let slow = ["Caught", "timeout", "win"].includes(name);
    cues[name].forEach((f, i) => {
      const t = i * (slow ? 0.145 : name === "power" ? 0.06 : 0.092);
      note(
        f,
        slow ? 0.48 : 0.26,
        0.17,
        name === "Detected" ? "square" : "triangle",
        t,
      );
      if (slow || name === "part") note(f * 1.5, 0.34, 0.045, "sine", t + 0.02);
    });
  }
  function tick(moving, low, run) {
    if (!enabled || !ctx || ctx.state !== "running" || dialog.open) return;
    const now = ctx.currentTime;
    if (moving && state !== "Caught" && now >= foot) {
      const v = low ? 0.024 : run ? 0.14 : 0.085;
      note(side ? 146 : 162, 0.104, v, "sine", 0, 58);
      note(run ? 2200 : 1250, 0.078, v * 0.8, "noise", 0.012);
      side ^= 1;
      foot = now + (low ? 0.43 : run ? 0.185 : 0.3);
    }
  }
  function toggle() {
    enabled = !enabled;
    stop();
    label();
    try {
      localStorage.setItem("butterfly.sound", enabled ? "on" : "off");
    } catch {}
    if (enabled) {
      unlock();
      play("on");
    }
    button.blur();characterFX.sync();syncTheme();gameplayMusic.sync();
  }
  label();
  button.onclick = toggle;
  for (const event of ["pointerdown", "keydown", "touchend"])
    window.addEventListener(event, e=>{if(e.target.id!=="theme")unlock()}, true);
  function car(fx){
    if(!enabled||!ctx||ctx.state!=="running")return;
    if(fx==="chirp")note(1350,.105,.095,"sine",0,1800);
    if(fx==="shut")note(180,.14,.21,"noise",0,66);
    if(fx==="motor"){note(54,1.48,.12,"triangle",0,186);note(250,1.2,.07,"noise",.22);}
  }
  return { play, stop, tick, toggle, car, unlock, get context(){return ctx;}, get enabled(){return enabled;} };
})();

function clearKeys() {
  keys = {};
  stick = [0, 0];
  $("i").style.transform = "";
  document
    .querySelectorAll("#actions button")
    .forEach((b) => b.classList.remove("active"));
}
const stage=$("#stage"), menuPanel=$("#panel"),saveKey="obII.week.v1";
let ready=false,checkpoint={banks:[0],stars:[0,0,0,0,0],next:1};
try{
 const saved=JSON.parse(localStorage.getItem(saveKey));
 if(saved&&Number.isInteger(saved.next)&&saved.next>=1&&saved.next<=5&&Array.isArray(saved.banks)&&saved.banks.length<=5&&saved.banks.length>=saved.next&&saved.banks.every(Number.isFinite)&&saved.stars?.length===5&&saved.stars.every(v=>Number.isInteger(v)&&v>=0&&v<=3))checkpoint=saved;
}catch{}
function saveWeek(){
 try{localStorage.setItem(saveKey,JSON.stringify(checkpoint))}catch{}
}
function recordWin(){
 checkpoint.stars[day-1]=Math.max(checkpoint.stars[day-1],ratings[day-1]);
 if(day<5)checkpoint.banks[day]=score;
 checkpoint.next=Math.min(day+1,5);
 saveWeek();
}
const musicButton=$("#theme");
let trackBuffer,trackVoice,trackLoading=false;
function syncTheme(){
 const ctx=sound.context;
 const wanted=ready&&!stage.hidden&&!document.hidden&&sound.enabled&&['home','days','settings','help','confirm'].includes(stage.dataset.page);
 if(!wanted&&trackVoice){
   const {source,gain}=trackVoice;trackVoice=null;
   const t=ctx.currentTime;
   gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.055);
   source.stop(t+.32);
 }
 if(wanted&&ctx&&!trackBuffer&&!trackLoading){
   trackLoading=true;
   const req=new XMLHttpRequest();
   req.open("GET",$("#lunchTrack").src);req.responseType="arraybuffer";
   req.onload=()=>ctx.decodeAudioData(req.response,data=>{trackBuffer=data;syncTheme()},()=>{trackLoading=false});
   req.onerror=()=>{trackLoading=false};req.send();
 }
 if(wanted&&ctx&&trackBuffer&&!trackVoice){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=trackBuffer;source.loop=true;
   gain.gain.value=0;gain.gain.setTargetAtTime(.44,ctx.currentTime,.16);
   source.connect(gain);gain.connect(ctx.destination);
   source.onended=()=>{source.disconnect();gain.disconnect()};
   source.start();trackVoice={source,gain};
 }
 const playing=!!trackVoice&&ctx.state==="running";
 musicButton.textContent=playing?"♫  Lunch Rush   ·   Mute":sound.enabled?"▶  Play Lunch Rush":"♫  Sound off";
 musicButton.setAttribute("aria-pressed",String(playing));
}
let muteIntent=false;
musicButton.onpointerdown=()=>{muteIntent=musicButton.getAttribute("aria-pressed")==="true"};
musicButton.onclick=e=>{
 if(!sound.enabled||(e.detail?muteIntent:musicButton.getAttribute("aria-pressed")==="true"))sound.toggle();
 else sound.unlock();
 syncTheme();
};
document.addEventListener("visibilitychange",syncTheme);
for(const event of ["pointerdown","keydown","touchend"])
 window.addEventListener(event,()=>{if(!stage.hidden)syncTheme()},true);

function launch(n){
 if(overview)mapView();
 day=n;bank=checkpoint.banks[n-1]||0;dir=1;
 ratings.fill(0);for(let i=0;i<n-1;i++)ratings[i]=checkpoint.stars[i];
 checkpoint.next=n;saveWeek();stage.hidden=true;syncTheme();
 begin();
 if(day===5)screenPage("friday");
}
function screenPage(page){
 
 clearKeys();sound.stop();stage.hidden=false;stage.dataset.page=page;
 const art=page==="friday"?1:["end","credits"].includes(page)?2:0;
 stage.querySelectorAll(".scene").forEach((el,i)=>el.hidden=i!==art);
 $("#brand").hidden=page!=="home";
 menuPanel.replaceChildren();
 const title=(tag,heading,info)=>menuPanel.innerHTML=(["friday","end"].includes(page)?badge(tag):"<small>"+tag+"</small>")+'<h1>'+heading+'</h1><p>'+info+'</p>';
 function btn(name,act){
  const b=document.createElement("button");b.textContent=name;b.onclick=act;menuPanel.append(b);
 }
 const home=()=>screenPage("home");
 const fresh=()=>{checkpoint={banks:[0],stars:[0,0,0,0,0],next:1};openingFilm()};
 if(page==="home"){
  if(checkpoint.banks.length>1)btn("Continue · "+weekdays[checkpoint.next-1],()=>launch(checkpoint.next));
  btn("New Game",()=>checkpoint.banks.length>1?screenPage("confirm"):fresh());
  btn("Level Select",()=>screenPage("days"));
  btn("How to Play",()=>screenPage("help"));
  btn("Settings",()=>screenPage("settings"));
  btn("Credits",()=>screenPage("credits"));
 }else if(page==="confirm"){
  title("NEW GAME","Start over?","This clears your unlocked days and stars on this device.");
  btn("Keep progress",home);btn("Start new week",fresh);
 }else if(page==="days"){
  title("LEVEL SELECT","The week","Complete each day to unlock the next.");
  weekdays.forEach((name,i)=>{
   if(i<checkpoint.banks.length)btn(name+"  "+"★".repeat(checkpoint.stars[i]),()=>launch(i+1));
   else menuPanel.insertAdjacentHTML("beforeend","<small>"+name.toUpperCase()+" · LOCKED</small>");
  });btn("Back",home);
 }else if(page==="help"){
  title("HOW TO PLAY","Lunch run","Recruit your crew, collect the wing part and reach the green exit.<br><br><b>WASD / arrows</b> Move<br><b>Shift</b> Sprint · <b>Space</b> Sneak<br><b>E</b> Interact · <b>M</b> Map<br><b>1–5</b> Friend powers<br><br>On touchscreens, use the stick and tap the action buttons. Hide behind desks to shake ADR and JOE.");
  btn("Back",home);
 }else if(page==="settings"){
  title("SETTINGS","Options","Press V during play to toggle sound.");
  btn(sound.enabled?"Sound on":"Sound off",()=>{sound.toggle();screenPage("settings")});
  if(document.fullscreenEnabled)btn("Fullscreen",()=>$("#full").click());
  btn("Back",home);
 }else if(page==="friday"){
  title("DAY 05   /   EXECUTIVE OFFICE","Friday","<strong>110 seconds · 5 friends</strong><br><br>Find the power core and take flight. JOE can relay your position to ADR during a chase. Break their line of sight.");
  btn("Start Friday",()=>{stage.hidden=true;syncTheme();clearKeys()});
  btn("Main menu",home);
 }else if(page==="end"){
  title("FRIDAY   /   WEEK COMPLETE","Jom Makan!","<strong>"+score.toLocaleString()+" PTS　 ★ "+ratings.reduce((a,b)=>a+b,0)+"/15</strong><br><br>Friday　"+"★".repeat(ratings[4])+"☆".repeat(3-ratings[4])+"<br>Time left　"+Math.ceil(remain)+"s<br>Spotted　"+detections+"×<br>Captures　"+captures+"×<br>Butterfly suit　100%");
  btn("View credits",()=>playFilm("Butterfly-Awakens.mp4",()=>playFilm("PostCredits.mp4",home)));btn("Main menu",home);
 }else{
  title("OPERATION BUTTERFLY II","Credits","<b>THE ESCAPE ARTIST</b><br>HFZ<br><br><b>THE LUNCH CREW</b><br>FRZ · AZR · ADU · ZUL · FIO<br><br><b>OFFICE PATROL</b><br>ADR · JOE<br><br>Powered by Phaser<br><strong>Thanks for playing!</strong>");
  btn("Main menu",home);
 }
 syncTheme();menuPanel.querySelector("button").focus({preventScroll:true});
}
function menuKey(e){
 if(stage.dataset.page==='opening'){
  e.preventDefault();
  if(!e.repeat && ['Escape','Space','Enter'].includes(e.code))$('#film').nextSibling.click();
  else if(!e.repeat && e.code==='KeyV'){sound.toggle();$('#film').muted=!sound.enabled}
  return;
 }
 if(!ready)return;
 if(e.code==="KeyV"&&!e.repeat)return sound.toggle();
 if(e.target===musicButton&&["Space","Enter"].includes(e.code))return;
 const list=[...menuPanel.querySelectorAll('button')],i=list.indexOf(document.activeElement);
 if(['ArrowDown','ArrowUp','Space','Enter','Escape'].includes(e.code)){
  e.preventDefault();if(e.repeat)return;
  if(e.code==='Escape')return screenPage("home");
  if(e.code==='Enter'||e.code==='Space')return list[Math.max(0,i)].click();
  list[(i+(e.code==='ArrowDown'?1:-1)+list.length)%list.length].focus();
 }
}

$("#home").onclick=()=>{dialog.close();screenPage("home")};
function pause() {
  if(!stage.hidden)return;
  if (done) return;
  clearKeys();
  if (dialog.open) { dialog.close(); if(cut){cut.last=performance.now();characterFX.sync();} }
  else {
    characterFX.stop();sound.stop();
    pauseCard();
    dialog.showModal();
  }
}
function mapView() {
  overview = !overview;
  $("#view").textContent = overview ? "Close map" : "Map";
  $("#view").classList.toggle("active", overview);
}
$("#view").onclick = mapView;
$("#pause").onclick = $("#resume").onclick = pause;
$("#reset").onclick = () => {
  [px, py] = spawn;
  if (advance) {
    if (day === 5) {
      day = 1;
      bank = 0;ratings.fill(0);
    } else {
      bank = score;
      day++;
    }
  }
  dir = 1;
  begin();
  if (overview) mapView();
  pause();
  if(day===5)screenPage("friday");
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
dialog.oncancel = (e) => {
  e.preventDefault();
  pause();
};
onkeydown = (e) => {
  if(!stage.hidden)return menuKey(e);
  if (
    [
      "Space",
      "Escape",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ].includes(e.code)
  )
    e.preventDefault();
  if (e.repeat || victoryRun || escapeScene) return;
  if (e.code === "KeyV") return sound.toggle();
  if (e.code == "Escape") return pause();
  if (dialog.open || cut) return;
  if (e.code === "KeyE") interact();
  if (/^Digit[1-5]$/.test(e.code)) boost(+e.code.slice(-1) - 1);
  if (e.code == "KeyM") mapView();
  keys[e.code] = 1;
};
onkeyup = (e) => delete keys[e.code];
onblur = () => {
  if (!dialog.open) pause();
};
if (navigator.maxTouchPoints || matchMedia("(pointer:coarse)").matches)
  $("#room").className = "mobile";
for (const [id, key] of [
  ["#duck", "Space"],
  ["#dash", "ShiftLeft"],
]) {
  let b = $(id);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys[key] = 1;
    b.className = "active";
  };
  b.onlostpointercapture = () => {
    delete keys[key];
    b.className = "";
  };
}
const pad = $("#pad");
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  pad.onpointermove(e);
};
pad.onpointermove = (e) => {
  if (!pad.hasPointerCapture(e.pointerId)) return;
  let r = pad.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    y = e.clientY - r.y - r.height / 2,
    d = Math.max(r.width * 0.32, Math.hypot(x, y));
  stick = [x / d, y / d];
  $("i").style.transform =
    "translate(" + (x / d) * 60 + "%," + (y / d) * 60 + "%)";
};
pad.onlostpointercapture = () => {
  stick = [0, 0];
  $("i").style.transform = "";
};
let spawn = [515, 358],
  W = 960,
  H = 540;
const desks = [
  [116, 327, 437, 506, 278, 374],
  [606, 327, 924, 506, 792, 365],
  [1094, 327, 1423, 505, 1259, 365],
  [85, 584, 419, 795, 274, 628],
  [612, 584, 925, 795, 768, 625],
  [1113, 584, 1450, 795, 1261, 627],
];
const blocks = [
  [0, 0, 210, 287],
  [210, 0, 371, 267],
  [371, 0, 513, 265],
  [513, 0, 595, 221],
  [595, 0, 662, 231],
  [662, 0, 808, 219],
  [808, 0, 957, 226],
  [957, 0, 1473, 249],
  [1473, 0, 1536, 214],
  ...desks.map(([l, t, r, b]) => [l, t + 57, r, b]),
];
// Measured on 768 x 512 previews. Furniture bounds include the artwork above its footprint.
const double=p=>p.map(v=>2*v);
const rooms=[
 {name:'Administration',file:"Tuesday-Administration.webp",start:[365,411],exit:[396,125],
 friends:[[130,282],[645,418]],item:[75,141],
 furniture:[[38,161,221,251],[548,161,729,251],[34,300,218,392],[551,300,731,392],[243,120,319,183],[452,120,526,183],[269,214,497,314],[255,345,327,418],[443,345,514,418]],
 adr:[[529,280],[534,449],[199,451],[232,276],[359,202],[534,202],[674,278]],
 joe:[[609,455],[379,341],[123,275],[366,199],[664,275]]},
 {name:'Creative Studio',file:"Wednesday-Creative.webp",start:[305,390],exit:[394,125],
 friends:[[110,310],[622,445],[608,225]],item:[110,125],
 furniture:[[52,126,237,207],[511,122,728,207],[124,224,628,307],[80,322,215,409],[506,324,693,410]],
 adr:[[653,262],[683,450],[277,449],[93,266],[322,215],[467,215],[700,270]],
 joe:[[449,430],[254,331],[80,233],[427,197],[697,286],[472,334]]},
 {name:'IT Operations',file:"Thursday-IT.webp",start:[120,450],exit:[384,125],
 friends:[[103,265],[395,397],[662,130],[636,441]],item:[43,130],
 furniture:[[50,157,176,230],[322,157,447,230],[592,157,718,230],[50,307,176,383],[322,271,447,345],[592,307,718,383],[224,119,264,240],[224,248,265,430],[494,115,535,301],[496,311,538,430]],
 adr:[[386,256],[196,260],[201,137],[468,138],[471,396],[570,449],[579,261]],
 joe:[[660,275],[466,322],[303,443],[116,282],[294,245],[458,242]]},
 {name:'Executive Office',file:"Friday-Executive.webp",start:[110,445],exit:[395,123],
 friends:[[78,279],[297,320],[662,125],[597,445],[473,189]],item:[388,466],
 furniture:[[51,145,179,231],[596,145,722,231],[51,304,179,387],[596,304,722,387],[215,115,302,161],[474,115,560,161],[202,197,286,249],[492,197,574,249],[133,251,224,297],[552,251,643,297],[211,345,296,398],[482,345,566,398],[318,116,457,378,39],[325,380,450,427]],
 adr:[[300,310],[468,201],[671,264],[584,458],[245,448],[247,287],[199,182],[300,190]],
 joe:[[480,445],[190,309],[581,185],[316,125],[249,280],[308,427],[480,449]]}
];
const mondayBlocks=blocks.slice();
let floorImage,cover=[],captures=0,flight=false,wingSprite,wingArt,heroArt,safeUntil=0;
function installRooms(scene,add){
 rooms.forEach((room,i)=>{
  room.key='office'+i;
  room.rects=room.furniture.map(a=>double(a.slice(0,4)));
  room.solid=room.rects.map(([l,t,r,b],k)=>[l,t+2*(room.furniture[k][4]||Math.min(28,Math.floor((b-t)/4))),r,b]);
  room.front=room.rects.map(([l,t,r,b],k)=>add(scene.add.image(0,0,room.key).setOrigin(0)
    .setScale(1536/1664,1024/1152).setCrop(Math.round(l*1664/1536),Math.round(t*1152/1024),Math.round((r-l)*1664/1536),Math.round((b-t)*1152/1024)).setDepth(room.solid[k][1])));
 });
}
function configureDay(){
 const room=rooms[day-2];
 floorImage.setTexture(room?room.key:'floor').setScale(room?1536/1664:1,room?1024/1152:1);
 front.forEach(o=>o.setVisible(!room));
 rooms.forEach(r=>r.front.forEach(o=>o.setVisible(r===room)));
 blocks.splice(0,blocks.length,...(room?[[0,0,1536,216],...room.solid]:mondayBlocks));
 cover=room?room.rects:desks;
 spawn=room?double(room.start):[515,358];
 door=room?double(room.exit):[730,252];
 way=room?room.adr.map(double):mondayWay;
 stops=room?room.joe.map(double):[[1280,882]];
 spots=room?room.friends.map(double):mondaySpots;
 et.setPosition(room?door[0]:729,room?60:66);
 [px,py]=spawn;cx=px;cy=py-95;
 rebuildPaths();
}
function deskReturn(){
  captures++;
  remain=Math.max(0,remain-15);
  if(remain<=1e-7){remain=0;return finish(false)}
  clearKeys();
  [px,py]=spawn;cx=px;cy=py-95;dir=1;
  const formation=day>1?[[-38,0],[38,0],[-38,42],[38,42],[0,42]].map(([x,y])=>[px+x,py+y]):[[477,341],[557,341],[480,427],[522,452],[517,288]];
  crew.forEach((id,i)=>{
    const o=people[id];o.steps=[];o.stride=0;o.setPosition(...formation[i]);
  });
  resetJoe();
  // Cycle through distant patrol legs so retrying a route doesn't replay the same ambush.
  const restartLegs=day===1?[2,3,1,6]:way.map((_,i)=>i).filter(i=>dist(spawn,way[i])>600);
  const leg=restartLegs[(captures-1)%restartLegs.length];
  const [bx,by]=way[leg];
  patrol=(leg+1)%way.length;
  const heading=Math.atan2(way[patrol][1]-by,way[patrol][0]-bx);
  boss.setPosition(bx,by);boss.face=face(heading);
  beat=rest=attention=lost=distance=phase=distraction=0;
  angle=heading;state="Patrol";route=[];seenAt=null;
  shot=gesture=null;footballActive=false;football.visible=ballShade.visible=false;
  snackAt=drinkAt=kickAt=portalAt=welcomeAt=aduJoined=azrJoined=fioJoined=zulJoined=-100;
  safeUntil=time+4;grace=4;cloud=[];cone.clear();
  tell("Back at your desk",.1);
}
const WING_CUT=7;
function wings(c,x,y,z,open){
  c.save();c.translate(x,y);c.scale(z,z);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(const lower of [false,true]){
      c.save();c.rotate((1-open)*(lower?1.12:1.98));
      const path=(points,fill,stroke)=>{
        c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();
        c.fillStyle=fill;c.fill();c.lineWidth=3;c.strokeStyle=stroke;c.stroke();
      };
      if(lower)c.scale(.79,-.75);
      const metal=c.createLinearGradient(0,0,148,-131);
      ['#294560','#e7feff','#456080','#9cc4ce','#162339'].forEach((s,i)=>metal.addColorStop(i/4,s));
      path([[0,0],[68,-94],[154,-133],[203,-132],[181,-58],[143,-19],[74,-4]],metal,'#101c30');
      path([[31,-11],[84,-91],[188,-124],[169,-64],[136,-30]],'#083a54','#0ce2d6');
      for(let i=0;i<3;i++)path([[50+i*34,-28-i*8],[92+i*30,-86-i*9],[119+i*26,-93-i*9]],'#21cfc7','#8efce7');
      c.restore();
    }
    c.restore();
  }
  c.restore();
}
function installFlight(scene,add){
  heroArt=scene.textures.get("1").getSourceImage();
  wingArt=scene.textures.createCanvas("mech",432,292);
  wings(wingArt.context,216,150,1,1);wingArt.refresh();
  wingSprite=add(scene.add.image(0,0,"mech").setDepth(1200).setVisible(false));
}
function deployFrame(frame){
  let u=frame/35,q=Math.min(1,Math.max(0,(u-.14)/.48));
  q=q*q*(3-2*q);
  pen.save();pen.fillStyle="#08172a";pen.fillRect(0,0,640,432);
  pen.translate(320,193);
  for(let i=0;i<64;i++){
    pen.rotate(Math.PI/32);pen.fillStyle=i%2?"#0c3248":"#095366";
    pen.fillRect(110+((frame*13+i*31)%110),-2,340,4);
  }
  wings(pen,0,0,.83+q*.5,q);
  pen.drawImage(heroArt,0,0,256,256,-150,-158,300,300);
  pen.textAlign="center";pen.fillStyle="#88ffe7";pen.font="bold 21px sans-serif";
  pen.fillText(q<1?"POWER CORE  •  100%":"BUTTERFLY   /   FLIGHT ONLINE",0,164);
  pen.font="16px sans-serif";pen.fillStyle="#ffffff";pen.fillText("Fly over the desks to the green EXIT",0,194);
  pen.restore();
}

function valid(x, y) {
  return (
    x >= 28 &&
    x <= 1508 &&
    y <= 996 &&
    y >= 200 &&
    !blocks.some(
      ([l, t, r, b]) => x > l - 18 && x < r + 18 && y > t - 8 && y < b + 5,
    )
  );
}
let cx = 0,
  cy = 0,
  shade,
  halo,
  fx,
  front = [],
  time = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const week = [
  {seconds:120, patrol:76, chase:172, sight:225, notice:.78, tip:"Sneak behind desks to hide from ADR."},
  {seconds:120, patrol:83, chase:179, sight:240, notice:.9, tip:"JOE calls ADR in 3s. Move away or hide."},
  {seconds:120, patrol:90, chase:185, sight:255, notice:1, tip:"Football and coaching distract both JOE and ADR."},
  {seconds:115, patrol:96, chase:190, sight:270, notice:1.1, tip:"ADR hears sprints. Break sight before JOE calls in 2s."},
  {seconds:110, patrol:102, chase:195, sight:285, notice:1.2, tip:"JOE relays sightings. Turn corners or distract him."}
];
const par=()=>40+day*5, rules=()=>week[day-1], ratings=Array(5).fill(0);
const insignia='<svg viewBox="0 0 100 64" aria-hidden="true"><g fill="currentColor"><path  d="M47 27 29 10 1 2 10 27 37 34 17 35 12 53 29 60 46 40 32 47 42 34 16 21 37 26 24 16Z"/><path d="M53 27 71 10 99 2 90 27 63 34 83 35 88 53 71 60 54 40 68 47 58 34 84 21 63 26 76 16Z"/><path d="M50 15 54 35 50 55 46 35Z"/></g></svg>';
function badge(label){return '<div class="seal">'+insignia+'</div><small>'+label+'</small>'}
function locationName(){return day===1?'Main Office':rooms[day-2].name}
function tiles(items){return '<div class="tiles">'+items.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'}
function lineUp(){
 return '<div class="lineup" aria-label="Friends to recruit">'+names.slice(0,day).map((n,i)=>'<div class="mini" style="background-position:'+((i+2)%4*100/3)+'% '+(i<2?0:100)+'%"><span>'+n+'</span></div>').join('')+'</div>'
}
function briefing(){
 return '<article class="folio">'+badge('DAY 0'+day+'　 /　'+locationName().toUpperCase())+'<h2>'+weekdays[day-1]+'</h2>'+weekStrip()+lineUp()+'<div class="objective">'+rules().seconds+'s　·　Recruit '+day+(day===1?' friend':' friends')+'　·　Collect the '+parts[day-1].toLowerCase()+'　·　Reach EXIT</div><div class="tip">'+rules().tip+'</div></article>'
}
function pauseCard(){
 $("#summaryHead").innerHTML=badge('DAY 0'+day+'　 /　'+weekdays[day-1].toUpperCase()+'　 /　'+locationName().toUpperCase());
 $("#pauseBody").innerHTML=tiles([['TIME LEFT',Math.ceil(remain)+'s'],['CREW',crew.length+'/'+day],['STAMINA',Math.ceil(stamina)+'%'],['SCORE',score.toLocaleString()]])+
 '<div class="objective">'+(flight?'Fly to the EXIT':nextGoal())+'</div><div class="tip">'+rules().tip+'</div><div class="hints">'+
 ($('#room').classList.contains('mobile')?'Drag to move　·　Hold Run or Sneak　·　Tap a portrait to use a power':'WASD / arrows　Move　　Shift　Run　　Space　Sneak<br>E　Interact　　1–5　Powers　　M　Map　　Esc　Resume')+'</div><div class="fine">Caught −15s　·　4s protection　·　8s sprint per full bar<br>Refill with FRZ or FIO　·　Speed star within '+par()+'s</div>';
}
function dayReport(win,stars,left){
 $("#summaryHead").innerHTML=badge('DAY 0'+day+'　 /　'+weekdays[day-1].toUpperCase()+'　 /　'+locationName().toUpperCase());
 dialog.dataset.outcome=win?'win':'loss';
 $("dialog h2").textContent=win?'Lunch escape!':'Time’s up';
 const fast=remain>=rules().seconds-par()-1e-7;
 const rating=win?'<div class="awards" aria-label="'+stars+' of 3 stars">'+[['Escaped',true],['Unseen',!detections],['Within '+par()+'s',fast]].map(([k,v],i)=>'<div class="'+(v?'earned':'missed')+'"><span style="animation-delay:'+(.12+i*.14)+'s">'+(v?'★':'☆')+'</span>'+k+'</div>').join('')+'</div>':'<div class="tip">'+(state==='Caught'?'The 15-second capture penalty ran down the clock.':!joined?'Recruit the rest of your crew before heading to the exit.':!got?'Find the '+parts[day-1].toLowerCase()+' to unlock the exit.':'Save a sprint for the exit.')+'</div>';
 $("#report").innerHTML=rating+tiles([['CREW',crew.length+'/'+day],['TIME LEFT',left+'s'],['SPOTTED',detections],['CAUGHT',captures],['SUIT',(win?day:day-1)*20+'%']])+
 '<div class="totals">'+(win?'<b>+'+(score-bank).toLocaleString()+' pts</b> today　·　':'')+'Week '+(win?score:bank).toLocaleString()+' pts　·　★ '+ratings.reduce((a,b)=>a+b,0)+'/15</div>'+weekStrip();
}

function weekStrip(){
 return '<nav class="week" aria-label="Week progress">'+week.map((_,i)=>
 '<span class="'+(i===day-1?'today':ratings[i]?'cleared':'')+'">'+weekdays[i].slice(0,3).toUpperCase()+' <b>'+(ratings[i]?'★'.repeat(ratings[i]):'0'+(i+1))+'</b></span>').join('')+'</nav>';
}
let detections = 0,
  dust,
  cloud = [],
  lastPuff = 0;
function dayStart() {
  detections = 0;
  cloud = [];
  lastPuff = -1;
  dialog.classList.remove("results");
  $("#danger").style.opacity = 0;
  const intro = $("#intro");
  intro.hidden = false;
  intro.style.opacity = 1;
  intro.innerHTML = briefing();
}
function polish(moving, run) {
  const intro = $("#intro");
  if (!intro.hidden) {
    if (started || overview || time > 3.5 || done) intro.hidden = true;
    else intro.style.opacity = Math.min(1, (3.5 - time) * 2.5);
  }
  $("#danger").style.opacity =
    state === "Chase"
      ? reduced.matches
        ? 0.38
        : 0.52 + 0.19 * Math.sin(time * 5)
      : state==="Suspicious"?Math.max(0,attention/.85)*.42:state==="Detected"||state==="Caught"?.68:0;
  dust.clear();
  if (reduced.matches) return;
  if (moving && run && time - lastPuff > 0.085) {
    lastPuff = time;
    for (let i = 0; i < 3; i++)
      cloud.push({
        x: px + Math.random() * 20 - 10,
        y: py - 3,
        t: time,
        v: Math.random() * 32 - 16,
      });
  }
  cloud = cloud.filter((p) => time - p.t < 0.32);
  for (let p of cloud) {
    let t = (time - p.t) / 0.32,
      w = 5 - 3 * t;
    dust
      .fillStyle(0xffdfad, 0.52 * (1 - t))
      .fillRect(p.x + t * p.v, p.y - t * 17, w, w);
  }
}
function summary(win) {
  let left = Math.max(0, Math.ceil(remain)),
    stars = win ? 1 + Number(!detections) + Number(remain >= rules().seconds-par()-1e-7) : 0;
  if(win)ratings[day-1]=stars;
  dialog.classList.add("results");
  dayReport(win,stars,left);
}

function create() {
  loadLot(this.textures);
  cutTextures = cutFiles.map((_,i)=>this.textures.get("cut"+i).getSourceImage());
  [px, py] = spawn;
  world = this.add.container();
  const add = (o) => {
    world.add(o);
    return o;
  };
  // Compose the sign and desk decorations once. Both depth layers share this texture.
  const art = this.textures.get("office").getSourceImage();
  const plate = this.textures.createCanvas("floor", 1536, 1024);
  const c = plate.context;
  c.drawImage(art, 0, 0);
  c.fillStyle = "#00b914";
  c.fillRect(699, 57, 60, 18);
  c.fillStyle = "#fff";
  c.font = "bold 16px Arial";
  c.textAlign = "center";
  c.shadowColor = "#acffac";
  c.shadowBlur = 3;
  c.fillText("EXIT", 729, 72);
  c.shadowBlur = 0;
  // Recess the crowns inside the partition. Copy local carpet and trim,
  // then draw the leaves at a shorter height above their original pots.
  for (const [x, y, w, h, lip, trim] of [
    [608, 298, 85, 68, 327, 699],
    [1099, 294, 89, 61, 327, 1190],
    [116, 566, 101, 66, 584, 220],
  ]) {
    const crop = document.createElement("canvas");
    crop.width = w;
    crop.height = h;
    const g = crop.getContext("2d");
    g.drawImage(art, x, y, w, h, 0, 0, w, h);
    const pixels = g.getImageData(0, 0, w, h);
    const p = pixels.data;
    for (let i = 0; i < p.length; i += 4) {
      let r = p[i],
        green = p[i + 1],
        blue = p[i + 2];
      let alpha = Math.min(
        1,
        Math.max(0, (green - blue - 2) / 12),
        Math.max(0, (green - r * 0.52) / 12),
      );
      p[i + 3] = 255 * alpha;
    }
    g.putImageData(pixels, 0, 0);
    // Continue the carpet pattern from the immediately adjacent clear strip.
    for (let j = 0; j < lip - y; j++)
      c.drawImage(art, x, y - 1 - j, w, 1, x, y + j, w, 1);
    const base = y + h;
    for (let j = lip === 584 ? 9 : 0; j < w; j += 10)
      c.drawImage(
        art,
        trim,
        lip,
        Math.min(w - j, 10),
        base - lip,
        x + j,
        lip,
        Math.min(w - j, 10),
        base - lip,
      );
    c.drawImage(crop, x, lip + 7, w, base - lip - 7);
  }
  plate.refresh();
  const source = plate.getSourceImage();
  floorImage=add(this.add.image(0, 0, "floor").setOrigin(0));
  initMission(this, add);
  shade = add(this.add.ellipse(0, 0, 86, 20, 0x080e22, 0.35));
  halo = add(this.add.ellipse(0, 0, 64, 18).setStrokeStyle(2, 0x67fce9, 0.86));
  sparkle = add(this.add.graphics().setDepth(1400));
  actor = add(
    this.add
      .sprite(px, py, "1", 4)
      .setOrigin(0.5, 240 / 256)
      .setScale(0.59),
  );
  desks.forEach(([l, t, r, b], i) => {
    let texture = this.textures.createCanvas("cover" + i, r - l, b - t),
      ctx = texture.context;
    ctx.translate(-l, -t);
    ctx.beginPath();
    let left = [46, 6, 0, 40, 4, 0][i],
      right = [0, 15, 44, 0, 15, 40][i];
    ctx.moveTo(l + left, t);
    ctx.lineTo(r - right, t);
    ctx.lineTo(r, t + 80);
    ctx.lineTo(r, b);
    ctx.lineTo(l, b);
    ctx.lineTo(l, t + 80);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(source, 0, 0);
    texture.refresh();
    front.push(add(this.add.image(l, t, "cover" + i).setOrigin(0)));
    front[i].setDepth(t + 57);
  });
  dust = add(this.add.graphics().setDepth(4));
  fx = add(this.add.graphics());
  labels(this, add);
  installRooms(this,add); installFlight(this,add);
  begin();ready=true;screenPage("home");
  cx = px;
  cy = py - 95;
}
// Title motion shares the Phaser clock. The two canvases never receive input.
const breeze = $("#breeze").getContext("2d"), shine = $("#shine").getContext("2d");
let titleTime=0,lastTitle=-1;
function sheet(c,t,start,duration,x0,y0,dx,dy,size,phase){
 const u=((t+start)%10)/duration;
 if(u>=1)return;
 const a=u*Math.PI*2+phase;
 c.save();
 c.globalAlpha=Math.min(1,u*9,(1-u)*8)*.93;
 c.translate(x0+dx*u+24*Math.sin(a),y0+dy*u-42*Math.sin(u*Math.PI)+15*Math.cos(2*a));
 c.rotate(.68*Math.sin(a)+.24*Math.cos(a*2)+.36);
 c.scale(size*(.54+.66*u),size*(.54+.66*u));
 // Flexible page, projected in strips as the leading edge rolls in the draft.
 function point(s,v){
   const tilt=1.05*a+.78*Math.sin(s*4+a);
   return [(s-.5)*80+v*7*Math.sin(tilt),12*Math.sin(s*4+a)+v*27*Math.cos(tilt)];
 }
 for(let k=0;k<16;k++){
   const s=k/16,e=(k+1)/16;
   const light=Math.cos(1.05*a+.78*Math.sin(s*4+a));
   c.fillStyle=light<0?'#cfbfd1':light>.55?'#fff4dc':'#ffddba';
   c.strokeStyle=c.fillStyle;c.lineWidth=1;
   c.beginPath();c.moveTo(...point(s,-1));c.lineTo(...point(e,-1));c.lineTo(...point(e,1));c.lineTo(...point(s,1));c.closePath();c.fill();c.stroke();
 }
 c.restore();
}
function titleFrame(t){
 const c=breeze;
 c.clearRect(0,0,1280,720);
 c.save();c.globalCompositeOperation="screen";
 const pulse=.5+.5*Math.sin(t*Math.PI*.4);
 const sun=c.createRadialGradient(1065,35,0,1065,35,395);
 sun.addColorStop(0,'rgba(255,188,87,'+(.1+.16*pulse)+')');sun.addColorStop(1,'rgba(255,159,65,0)');
 c.fillStyle=sun;c.fillRect(650,0,630,445);
 for(const [x,w] of [[718,58],[843,96],[1018,43],[1160,103],[1275,32]]){
   c.save();c.translate(x+6*pulse,0);c.transform(1,0,-.88,1,0,0);
   const ray=c.createLinearGradient(-w,0,w,0);
   ray.addColorStop(0,'#ffd77600');ray.addColorStop(.52,'#ffdc8b');ray.addColorStop(1,'#ffe6a000');
   c.globalAlpha=.035+.047*pulse;c.fillStyle=ray;c.fillRect(-w,0,2*w,510);c.restore();
 }
 for(let i=0;i<85;i++){
   const u=(t/10+i*.618034)%1, a=2*Math.PI*u;
   const x=385+(i*149%945)-110*u+22*Math.sin(a+i),y=(i*73%740)-90*u+13*Math.sin(a*2+i);
   const r=i%7===0?3:1.6;
   c.globalAlpha=Math.sin(u*Math.PI)*(.46+.32*Math.cos(a*3+i));
   c.fillStyle='#ffd174';c.fillRect(x-r,y-r,r*2,r*2);
   c.fillStyle='#fff3cd';c.fillRect(x,y,r,r);
 }
 c.restore();
 sheet(c,t,1,5.2,845,480,-493,260,.81,2);
 sheet(c,t,6,4.7,677,399,-294,295,.48,4);
 sheet(c,t,3,3.7,1220,130,-449,-190,.52,1);
 sheet(c,t,8,4.1,882,654,-384,118,1.07,3);
 const logo=$("#brand"),p=((t+.35)%5)/1.35;
 shine.clearRect(0,0,780,390);
 if(p<1&&logo.naturalWidth&&logo.complete){
   shine.drawImage(logo,0,0,780,390);
   shine.globalCompositeOperation="source-in";
   const x=-200+p*1130,g=shine.createLinearGradient(x,0,x+158,48);
   for(const [u,alpha] of [[0,0],[.38,.16],[.5,.78],[.57,.32],[1,0]])g.addColorStop(u,'rgba(255,255,239,'+alpha+')');
   shine.fillStyle=g;shine.fillRect(0,0,780,390);shine.globalCompositeOperation="source-over";
 }
}
function tickTitle(ms){
 if(document.hidden||reduced.matches||stage.dataset.page!=="home")return;
 titleTime=(titleTime+Math.min(ms,60)/1000)%10;
 if(Math.abs(titleTime-lastTitle)<.025)return;
 lastTitle=titleTime;titleFrame(titleTime);
}

// All four stems run on one audio clock. A state change only moves the faders.
const gameplayMusic=(()=>{
 const cues=['Sneak','Suspicion','Chase','Escape'];
 let buffers,loading=false,voices=[],current=-1,level=0,retry=0;
 function load(ctx,name){
   return new Promise((ok,fail)=>{
     const req=new XMLHttpRequest();
     req.open('GET',$('#cue'+name).src);
     req.responseType='arraybuffer';
     req.onload=()=>ctx.decodeAudioData(req.response,ok,fail);
     req.onerror=fail;req.send();
   });
 }
 function cue(){
   if(victoryRun||escapeScene||flight||cut?.i===WING_CUT)return 3;
   if(state==='Caught'||cut?.i===ADR_CUT)return 1;
   if(distraction>0)return 0;
   if(state==='Detected'||state==='Chase')return 2;
   if(state==='Suspicious'||state==='Search'||j.ask>0||cut?.i===JOE_CUT)return 1;
   return 0;
 }
 function sync(){
   const ctx=sound.context;
   if(!ctx||!ready)return;
   const active=stage.hidden&&(!done||victoryRun||escapeScene);
   if(!active){
     if(voices.length){
       const t=ctx.currentTime;
       for(const {src,gain} of voices){
         gain.gain.setTargetAtTime(0,t,.055);src.stop(t+.35);
       }
       voices=[];current=-1;level=0;
     }
     return;
   }
   const audible=sound.enabled&&!dialog.open&&!document.hidden;
   if(!buffers){
     if(!loading&&audible&&performance.now()>retry){
       loading=true;
       Promise.all(cues.map(n=>load(ctx,n))).then(data=>{
         buffers=data;sync();
       }).catch(()=>{loading=false;retry=performance.now()+5000});
     }
     return;
   }
   if(!voices.length){
     if(!audible)return;
     const start=ctx.currentTime+.045;
     voices=buffers.map(buffer=>{
       const src=ctx.createBufferSource(),gain=ctx.createGain();
       src.buffer=buffer;src.loop=true;gain.gain.value=0;
       src.connect(gain);gain.connect(ctx.destination);
       src.onended=()=>{src.disconnect();gain.disconnect()};
       src.start(start);return {src,gain};
     });
   }
   const next=cue();
   const at=victoryRun?(victoryRun.failed?(performance.now()-victoryRun.stillAt)/1000:movie.currentTime):cut?.elapsed/1000;
   const windowVO=victoryRun?[.50,1.50]:cut?[[1.18,2.23],[.85,2.07],[.84,2.19],[1.02,2.36],[.81,2.24],[.71,2.44],[.91,2.43]][cut.i]:null;
   const speech=windowVO&&at>=windowVO[0]-.24&&at<=windowVO[1]+.03;
   const volume=!audible?0:speech ? .065:windowVO ? .12:escapeScene ? .32:.39;
   if(next===current&&volume===level)return;
   current=next;level=volume;
   const now=ctx.currentTime;
   voices.forEach(({gain},i)=>gain.gain.setTargetAtTime(i===next?level:0,now,level===0 ? .015:.095));
 }
 document.addEventListener('visibilitychange',sync);
 return {sync};
})();

function update(_, ms) {
  gameplayMusic.sync();
  if(victoryRun)characterFX.sync();
  if(!stage.hidden)return tickTitle(ms);
  if(escapeScene)return escapeTick(ms);
  if (dialog.open || done) return;
  if (cut) return tickCut();
  let dt = Math.min(0.05, ms / 1000);
  time += dt;
  if (freeze > 0) {
    freeze -= dt;
    return;
  }
  let key = (a, b) => keys[a] || keys[b] || 0;
  let dx = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + stick[0],
    dy = key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp") + stick[1];
  if (Math.abs(dx) < 0.23) dx = 0;
  if (Math.abs(dy) < 0.23) dy = 0;
  if (state === "Caught") dx = dy = 0;
  let d = Math.hypot(dx, dy),
    low = !flight && keys.Space,
    run = !flight && !low && stamina > 0 && key("ShiftLeft", "ShiftRight"),
    v = (dt * (low ? 86 : (run ? 273 : 165) * speedFactor())) / (d || 1),
    ox = px,
    oy = py;
  if(flight){
    px=Math.max(28,Math.min(1508,px+dx*dt*292/(d||1)));
    py=Math.max(235,Math.min(996,py+dy*dt*292/(d||1)));
  }else if (valid(px + dx * v, py)) px += dx * v;
  if (!flight && valid(px, py + dy * v)) py += dy * v;
  if (d) dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
  let moving = ox != px || oy != py,
    s = low ? 4 : moving && run ? 3 : dx && dy && moving ? 2 : 1,
    r = s == 2 ? (dy > 0 ? 0 : 2) + (dx < 0 ? 1 : 0) : dir;
  $("footer").style.opacity = started && time < 4 ? 1 : 0;
  phase = moving ? phase + dt * [0, 6, 6, 9, 5][s] : 0;
  let q = Math.floor(phase) % 4,
    f =
      r * 4 +
      (moving
        ? low
          ? [0, 1, 2, 1][q]
          : s == 3
            ? q
            : [1, 2, 3, 0][q]
        : low
          ? 3
          : 0);
  if (run && moving) {
    setEnergy(stamina - 12.5 * dt);
    if (!stamina)
      tell(
        crew.includes(0) && !spent[0]
          ? "Out of stamina • Use Super Rings"
          : crew.includes(4) && !spent[4]
            ? "Out of stamina • Use your drink"
            : "Out of stamina • Walk or sneak",
        2,
      );
  }
  if (joined && got && gap(...door) < 82 && state !== "Caught") return interact();
  mission(dt, moving, low, run && moving);
  if (cut || done) return;
  sound.tick(moving, low, run);
  polish(moving, run);
  actor
    .setTexture(
      state === "Caught" || state === "Detected" ? "adr20" : String(s),
      state === "Caught"
        ? 4 + Math.min(3, Math.floor(beat * 4))
        : state === "Detected"
          ? Math.min(3, Math.floor(beat * 7))
          : f,
    )
    .setPosition(px, py);
  showGesture(moving);
  if(flight){
    const lift=38+5*Math.sin(time*5);
    actor.setDepth(1201).setPosition(px,py-lift);
    wingSprite.setVisible(true).setPosition(px,py-lift-62).setScale(.51+.08*Math.sin(time*9),.5);
  }
  shade
    .setPosition(px + 10 + 12 * (1 - px / 1536), py - 3)
    .setScale(1.32 - px / 2500, 1)
    .setAngle(7);
  halo.setPosition(px, py - 2).setAlpha(0.68 + 0.18 * Math.sin(time * 4));
  world.sort("depth");
  let z = overview ? H / 1024 : 1;
  let k = 1 - Math.exp(-10 * dt);
  cx += (px - cx) * k;
  cy += (py - 95 - cy) * k;
  world
    .setScale(z)
    .setPosition(
      overview ? 75 : -Math.round(Phaser.Math.Clamp(cx - 480, 0, 576)),
      overview ? 0 : -Math.round(Phaser.Math.Clamp(cy - 270, 0, 484)),
    );
  fx.clear();
  if(day===1) desks.forEach(([l, t, r, b, x, y], i) => {
    if (px > x - 75 && px < x + 75 && py > y && py < y + 145) return;
    fx.fillStyle(0x20eaff, 0.075 + 0.045 * Math.sin(time * 3 + i));
    fx.fillRect(x - 29, y - 15, 58, 31);
    fx.fillStyle(0xbaf8ff, 0.24);
    fx.fillRect(x - 28, y - 15 + ((time * 12 + i * 4) % 30), 55, 1);
    if (i == 2)
      for (let j = 0; j < 7; j++)
        fx.fillRect(
          x - 19 + j * 6,
          y + 11,
          4,
          -6 - 12 * Math.abs(Math.sin(time + j)),
        );
  });
  for (let i = 0; i < 82; i++) {
    fx.fillStyle(0xffebbb, 0.25 + 0.22 * Math.sin(time * 2 + i));
    fx.fillCircle(
      (i * 227 + time * 8) % 800,
      140 + ((i * 151 + time * 4) % 596),
      1 + (i % 3) * 0.36,
    );
  }
  if (overview) {
    fx.lineStyle(4, 0x6fffff, 1);
    fx.strokeCircle(px, py - 62, 79);
  }
}
new Phaser.Game({
  parent: "room",
  type: Phaser.CANVAS,
  width: W,
  height: H,
  backgroundColor: "#07152b",
  audio: { noAudio: true },
  scene: {
    preload() {
      const meter=document.querySelector('#panel small');
      this.load.on('progress',percent=>{if(meter)meter.textContent='LOADING THE OFFICE  ·  '+Math.round(percent*100)+'%'});
      this.load.on('loaderror',file=>{
        const notice=document.createElement('button');
        notice.textContent="Asset unavailable · Tap to reload";
        notice.onclick=()=>location.reload();
        document.querySelector('#panel').replaceChildren(notice);
        console.error('Asset unavailable',file.key);
      });
      lotFiles.forEach((url,i)=>this.load.image("bay"+i,url));
      cutFiles.forEach((url,i)=>this.load.image("cut"+i,url));
      this.load.image("office", files[0]); rooms.forEach((r,i)=>this.load.image("office"+i,r.file));
      for (let i of [5, 13, 14, 15, 16, 17, 18, 19, 20, 21])
        this.load.spritesheet(i === 21 ? "actionHFZ" : "adr" + i, files[i], {
          frameWidth: 256,
          frameHeight: 256,
        });
      for (let n = 1; n <= 8; n++)
        this.load.spritesheet("frz" + n, files[n === 1 ? 6 : 20 + n], {
          frameWidth: 256,
          frameHeight: 256,
        });
      for (let n = 1; n <= 8; n++)
        this.load.spritesheet("azr" + n, files[n === 1 ? 9 : 27 + n], {
          frameWidth: 256,
          frameHeight: 256,
        });
      for (let n = 1; n <= 8; n++)
        this.load.spritesheet("adu" + n, files[n === 1 ? 8 : 34 + n], {
          frameWidth: 256,
          frameHeight: 256,
        });
      for(let n=1;n<=8;n++)this.load.spritesheet("zul"+n,files[n===1?11:41+n],{frameWidth:256,frameHeight:256});for(let n=1;n<=8;n++)this.load.spritesheet("fio"+n,files[n===1?10:48+n],{frameWidth:256,frameHeight:256});
      for(let n=1;n<=8;n++)this.load.spritesheet("joe"+n,files[56+n],{frameWidth:256,frameHeight:256});
      this.load.image("gear", files[7]);
      this.load.spritesheet("parts", files[12], {
        frameWidth: 80,
        frameHeight: 80,
      });
      for (let i = 1; i <= 4; i++)
        this.load.spritesheet(String(i), files[i], {
          frameWidth: 256,
          frameHeight: 256,
        });
    },
    create,
    update,
  },
});
let boss,
  friend,
  cone,
  part,
  bt,
  ft,
  ht,
  et,
  remain,
  joined,
  got,
  used,
  done,
  started,
  score,
  freeze = 0,
  grace,
  state,
  attention,
  lost,
  patrol,
  trail,
  notice,
  until,
  angle,
  seenAt,
  route;
let day = 1,
  bank = 0,
  advance = false,
  crew = [],
  people = [],
  tags = [],
  spent = [],
  distraction = 0,
  lure;
const names = ["FRZ", "AZR", "ADU", "ZUL", "FIO"],
  weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  parts = ["Harness", "Frame", "Panels", "Retractors", "Power core"],
  mondaySpots = [
    [302, 560],
    [1000, 875],
    [1250, 300],
    [170, 876],
    [1290, 560],
  ],
  goals = [
    [1280, 886],
    [88, 343],
    [765, 560],
    [1478, 554],
    [735, 922],
  ];
const speedFactor = () => 1 - crew.length * 0.04;
let target = [1280, 886],
  door = [730, 252],
  way,spots, mondayWay = [
    [515, 562],
    [515, 872],
    [1010, 872],
    [1010, 300],
    [515, 300],
    [515, 562],
    [1010, 562],
  ];
function initMission(scene, add) {
  cone = add(scene.add.graphics().setDepth(1));
  makeBall(scene, add);
  function npc(i) {
    if (i === 8 || i===11 || i===10)
      return add(
        scene.add
          .sprite(0, 0, i===10?"fio1":i===11?"zul1":"adu1", 0)
          .setOrigin(0.5, 240 / 256)
          .setScale(0.59),
      );
    if (i === 9)
      return add(
        scene.add
          .sprite(0, 0, "azr1", 0)
          .setOrigin(0.5, 240 / 256)
          .setScale(0.59),
      );
    if (i === 6)
      return add(
        scene.add
          .sprite(0, 0, "frz1", 0)
          .setOrigin(0.5, 240 / 256)
          .setScale(0.59),
      );
    return add(
      scene.add.sprite(0, 0, files[i], 0).setOrigin(0.5, 0.96).setScale(1.21),
    );
  }
  boss = add(
    scene.add
      .sprite(0, 0, "adr5", 12)
      .setOrigin(0.5, 240 / 256)
      .setScale(0.59),
  );
  people = [6, 9, 8, 11, 10].map(npc);
  part = add(
    scene.add
      .image(...target, "gear")
      .setScale(0.71)
      .setDepth(850),
  );
}
function labels(scene, add) {
  const tag = (s, color) =>
    add(
      scene.add
        .text(0, 0, s, {
          font: "bold 16px Arial",
          backgroundColor: "#08192e",
          color,
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5, 1)
        .setDepth(1500),
    );
  joe=add(scene.add.sprite(0,0,'joe1',0).setOrigin(.5,240/256).setScale(.59));
  question=tag('', '#ffe067');
  meter=add(scene.add.graphics().setDepth(1501));
  bt = tag("", "#ff8792");
  tags = names.map(() => tag("+", "#66ffd7"));
  ht = tag("HARNESS", "#ffda58");
  for (let ready of [false, true]) {
    const tex = scene.textures.createCanvas(ready ? "go" : "stop", 112, 62),
      ctx = tex.context;
    const color = ready ? "#17ed80" : "#ff3049";
    ctx.fillStyle = "#111a25";
    ctx.shadowBlur = 17;
    ctx.shadowColor = color;
    ctx.fillRect(20, 17, 72, 28);
    ctx.fillRect(20, 17, 72, 28);
    ctx.shadowBlur = 0;
    ctx.fillStyle = ready ? "#008949" : "#c4102a";
    ctx.fillRect(22, 19, 68, 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 20, 66, 22);
    ctx.fillStyle = "white";
    ctx.font = "900 17px Arial";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", 56, 37);
    tex.refresh();
  }
  et = add(scene.add.image(729, 66, "stop").setDepth(2));
  fx.setDepth(1400);
}
let stamina = 100;
function setEnergy(value) {
  stamina = value < 0.00001 ? 0 : Math.min(100, value);
  const hud = $("#energy");
  hud.classList.toggle("low", stamina <= 20);
  hud.dataset.warning = stamina ? "LOW STAMINA" : "EMPTY · USE A REFILL";
  hud.style.setProperty("--level", stamina + "%");
  hud.style.setProperty(
    "--ink",
    stamina > 50 ? "#67fce9" : stamina > 20 ? "#ffce54" : "#ff697e",
  );
  $("#percent").textContent = Math.ceil(stamina) + "%";
  $("#dash").textContent = stamina ? "Run" : "Empty";
  $("#dash").style.opacity = stamina ? "1" : ".55";
}
let gesture = null,
  sparkle;
function feedback(row, x, y) {
  sound.play(row ? "recruit" : "part");
  gesture = { row, start: time, x, y, flip: x < px };
}
function showGesture(moving) {
  sparkle.clear();
  actor.setFlipX(false);
  if (!gesture) return;
  const { row, start, x, y, flip } = gesture,
    t = (time - start) / 0.62;
  if (t >= 1 || state === "Caught" || state === "Detected") {
    gesture = null;
    return;
  }
  if (moving) gesture.cancel = true;
  if (!gesture.cancel)
    actor.setTexture("actionHFZ", row + Math.floor(4 * t)).setFlipX(flip);
  const color = row ? 0x6effcf : 0xffda65;
  sparkle
    .lineStyle(2, color, 0.8 * (1 - t))
    .strokeEllipse(x, y, 58 + 65 * t, 18 + 26 * t);
  for (let i = 0; i < 8; i++) {
    let a = (i * Math.PI) / 4,
      u = x + Math.cos(a) * (20 + t * 35),
      v = y - 52 - 54 * t + Math.sin(a) * 32,
      r = 5 * (1 - t);
    sparkle
      .fillStyle(color, 1 - t)
      .fillRect(u - r, v - 1, r * 2, 2)
      .fillRect(u - 1, v - r, 2, r * 2);
  }
}
function begin() {
  configureDay();captures=0;flight=false;wingSprite.setVisible(false);
  characterFX.stop();cut=null; veil.hidden=true;
  welcomeAt = snackAt = -100;
  people[4].stride=0;drinkAt=fioJoined=portalAt=zulJoined=aduJoined=-100;people[3].stride=0;
  people[2].stride = people[0].stride = people[1].stride = 0;
  azrJoined = kickAt = -100;
  shot = null;
  footballActive = false;
  football.visible = ballShade.visible = false;
  resetJoe();dayStart();
  sound.stop();
  gesture = null;
  setEnergy(100);
  remain = rules().seconds;
  joined = got = used = done = started = false;
  phase = time = score = freeze = grace = attention = lost = patrol = until = 0;
  trail = [];
  route = [];
  state = "Patrol";
  angle = Math.PI;
  boss.setPosition(...way.at(-1));
  rest = distance = 0;
  boss.face = 3;
  beat = 0;
  seenAt = null;
  advance = false;
  crew = [];
  spent = [];
  distraction = 0;
  score = bank;
  target = day===1?goals[0]:double(rooms[day-2].item);
  people.forEach((o, i) => {
    o.face = 0;o.flightPath=false;
    o.setVisible(i < day).setPosition(...(spots[i]||spawn));
    o.steps = [];
    tags[i].visible = i < day;
  });
  part
    .setTexture(day === 1 ? "gear" : "parts", day === 1 ? 0 : day - 1)
    .setScale(day === 1 ? 0.71 : 1)
    .setPosition(...target)
    .setDepth(target[1]);
  ht.setText(parts[day - 1].toUpperCase());
  $("header").innerHTML =
    "<small>DAY 0" +
    day +
    " / 05   ·   " +
    weekdays[day - 1].toUpperCase() +
    "</small>" +
    parts[day - 1].toUpperCase();
  prepareGold();
  $("#power").hidden = true;
  part.visible = true;
  $("#resume").hidden = false;
  $("dialog h2").textContent = "Paused";
  $("#reset").textContent = "Restart";
  clearKeys();
}
const gap = (x, y) => Math.hypot(px - x, py - y);
function recruitable() {
  return people.findIndex(
    (o, i) =>
      i < day &&
      !crew.includes(i) &&
      gap(o.x, o.y) < 93 &&
      clearRoute(px, py, o.x, o.y),
  );
}
function action() {
  const i = recruitable();
  if (i >= 0) return "Recruit";
  if (!got && gap(...target) < 90 && clearRoute(px, py, ...target))
    return "Collect " + parts[day - 1];
  if (gap(...door) < 82)
    return joined && got ? "Escape for lunch" : "Check exit";
  return "";
}
function tell(s, n = 2) {
  notice = s;
  until = time + n;
}
function interact() {
  if(cut) return;
  if (state === "Caught" || done || freeze > 0 || dialog.open) return;
  const i = recruitable();
  if (i >= 0) {
    feedback(8, people[i].x, people[i].y);
    if (i === 0) welcomeAt = time;
    if (i === 1) azrJoined = time;
    if (i === 2) aduJoined = time;
    if(i===3)zulJoined=time;if(i===4)fioJoined=time;crew.push(i);
    joined = crew.length === day;
    score += 250;
    addPower(i);
    tell(
      names[i] +
        " joined  +250   •   " +
        powers[i] +
        "   •   Speed " +
        Math.round(speedFactor() * 100) +
        "%",
    );
  } else if (action().startsWith("Collect")) {
    feedback(0, ...target);
    got = true;
    score += 500;
    tell(parts[day - 1] + " secured   +500");
  } else if (action() === "Check exit")
    tell(
      !joined
        ? "Still needed  •  " +
            names
              .slice(0, day)
              .filter((_, j) => !crew.includes(j))
              .join(" + ")
        : "Find the " + parts[day - 1].toLowerCase(),
    );
  else if (action() === "Escape for lunch") {
    if(!detections)score+=350;
    score += 1000 + Math.ceil(remain) * 10 + (day === 5 ? 5000 : 0);
    return finish(true);
  }
  if(day===5 && joined && got && !flight){
    clearKeys(); startCut(WING_CUT);
  }
}
const powers = [
  "Super Rings +50% stamina",
  "Football distraction • 9s",
  "Coaching presentation • 7s",
  "Shortcut",
  "Drink +75% stamina",
];
const shapes = [
  "M12 2a10 10 0 1 0 .01 0 M12 8a4 4 0 1 0 .01 0",
  "M12 2a10 10 0 1 0 .01 0 M12 7L17 11L15 16H9L7 11Z M12 7V2 M17 11L22 9 M15 16L18 20 M9 16L6 20 M7 11L2 9",
  "M2 3H22V19H2Z M6 15v-2 M12 15v-5 M18 15V7 M9 22h6",
  "M3 3h18v18H3z M12 6v11m-5-5 5 5 5-5",
  "M4 6h16l-3 15H7L4 6M7 11h10M13 10l3-8h5",
];
function prepareGold(){
 const slots=$("#gold .slots");
 slots.replaceChildren();
 names.forEach((name,i)=>{
  const b=document.createElement("button");
  b.disabled=true;b.id="skill"+i;b.title=name+" · "+powers[i];
  b.setAttribute("aria-label",b.title);
  b.innerHTML='<div class="face" style="background-position:'+((i+2)%4*100/3)+'% '+(i>1?100:0)+'%"></div><sup>'+(i+1)+'</sup>'+name+'<div class="locked"></div><span hidden></span>';
  b.onclick=()=>boost(i);slots.append(b);
 });
 $("#weekday").textContent=weekdays[day-1].toUpperCase();
}
function addPower(i){
 const b=$("#skill"+i);
 b.disabled=false;b.querySelector(".locked").remove();
 b.querySelector("span").hidden=false;
}
function drawGold(){
 const danger=["Detected","Chase","Caught"].includes(state);
 const level=danger?100:state==="Suspicious"?Math.max(0,Math.min(100,Math.floor(attention*100/.85))):0;
 const set=(id,value)=>{const node=document.getElementById(id);if(node.textContent!==value)node.textContent=value};
 const text=flight?"FLIGHT":distraction?"DISTRACTED":state.toUpperCase();
 set("watch",text);set("risk",level+"%");
 $("#watchBar").style.width=level+"%";
 $("#gold .foe").classList.toggle("hot",danger);
 $("#gold .clock").classList.toggle("urgent",remain<=10);
 set("clockDigits",$("#timer").textContent.padStart(5,"0"));
 set("value",Math.ceil(stamina)+"%");
 set("pace",flight?"FLIGHT":stamina<=0?"EMPTY":stamina<=20?"LOW":"SPRINT");
 $("#runBar").style.width=stamina+"%";
 $("#gold .hero").classList.toggle("low",stamina<=20);
 set("total",String(score).padStart(6,"0"));
 set("count","Crew "+crew.length+"/"+day+"  ·  Speed "+Math.round(speedFactor()*100)+"%");
 set("task",flight?"Fly to the EXIT":!joined?"Recruit "+(day-crew.length)+" friend"+(day-crew.length===1?"":"s"):nextGoal());
 set("gate",joined&&got?"◆  EXIT OPEN":(got?"✓ "+parts[day-1]+"  ·  ":"")+"EXIT LOCKED");
 $("#gold .goal").classList.toggle("open",joined&&got);
 $("#gold").classList.toggle("map",overview);
 $("#gold .slots").hidden=flight;
 for(const i of crew){
  const b=$("#skill"+i);
  const full=(i===0||i===4)&&stamina>=100;
  const busy=(i===1||i===2)&&distraction>0;
  b.classList.toggle("readyFull",full||busy);
  const status=spent[i]?"USED":full?"FULL":busy?"WAIT":"READY";
  const label=b.querySelector("span");if(label.textContent!==status)label.textContent=status;
 }
}
function boost(i) {
  if(flight)return;
  if(cut) return;
  if (
    !crew.includes(i) ||
    spent[i] ||
    state === "Caught" ||
    done ||
    freeze > 0 ||
    dialog.open
  )
    return;
  if ((i === 1 || i === 2) && distraction > 0) {
    tell("Distraction active • Power saved", 1.3);
    return;
  }
  if ((i === 0 || i === 4) && stamina >= 100) {
    tell("Stamina full • Saved for later");
    return;
  }
  startCut(i);
}
function applyPower(i) {
  const before = stamina;
  if (i === 0 || i === 4) {
    setEnergy(stamina + (i === 0 ? 50 : 75));
  }
  let refill = Math.ceil(stamina) - Math.ceil(before);
  spent[i] = true;if(i===4)drinkAt=time;
  if (i === 0) snackAt = time;
  if (i !== 2) sound.play("power");
  score += 100;

  if (i === 1 || i === 2) {
    footballActive = i === 1;
    if (footballActive) startKick();
    distraction = i === 1 ? 9 : 7;
    lure = [px, py];
    route = [];
    enter("Return");
    if (i === 2) sound.play("coach");
  }
  if (i === 3) {
    enter("Return");
    [px, py] = got ? (day===1?[730,288]:door) : [...target];
    grace = 3;
    crew.forEach((j) => {
      people[j].setPosition(px, py);
      people[j].steps = [];
      if(j===3){
        portalAt=time;
        for(let dx of [-94,94,-65,65])if(valid(px+dx,py)&&openLine([px+dx,py],[px,py])){
          people[j].setPosition(px+dx,py);break;
        }
      }
    });
  }
  let b = $("#skill" + i);
  b.disabled = true;
  b.querySelector("span").textContent = "USED";
  tell(
    [
      "Bab-E!   Super Rings   +" + refill + "% stamina",
      "Football   •   ADR distracted for 9s",
      "Coaching   •   ADR distracted for 7s",
      got?"Shortcut • Exit approach":"Shortcut • Objective",
      "Sports drink   +" + refill + "% stamina",
    ][i] + "   +100 pts",
  );
}
$("#use").onclick = interact;
const movie = $("#victory");
let victoryRun = null;
function playVictory() {
  const run = {};
  victoryRun = run;
  movie.hidden = false;
  movie.muted = true; // Victory audio and speech share one Web Audio mix.
  movie.currentTime = 0;
  function complete() {
    if (victoryRun !== run) return;
    characterFX.stop();victoryRun = null;
    clearTimeout(run.timer);
    movie.onended = movie.onerror = movie.ontimeupdate = null;
    movie.pause();
    movie.hidden = true;
    leaveOffice();
  }
  function fallback() {
    if (victoryRun !== run || run.failed) return;
    run.failed = true;run.stillAt=performance.now()-1000*movie.currentTime;
    clearTimeout(run.timer);
    movie.pause();
    movie.style.visibility = "hidden";
    $("#victoryStill").hidden = false;
    run.timer = setTimeout(() => {
      $("#victoryStill").hidden = true;
      movie.style.visibility = "";
      complete();
    }, Math.max(0,5000 - movie.currentTime*1000));
  }
  function watch() {
    clearTimeout(run.timer);
    run.timer = setTimeout(fallback, 6000);
  }
  movie.onended = complete;
  movie.onerror = fallback;
  let lastPlayed=0;
  movie.ontimeupdate = () => {
    if (!run.failed && movie.currentTime > lastPlayed+.03) {
      lastPlayed=movie.currentTime;watch();
    }
  };
  watch();
  movie.play().catch(() => {
    if (victoryRun !== run || run.failed) return;
    movie.muted = true;
    movie.play().catch(fallback);
  });
}

function finish(win) {
  if (done) return;
  done = true;
  clearKeys();
  sound.stop();
  if (win) return playVictory();
  sound.play("timeout");
  showResults(false);
}
function showResults(win) {
  $("#resume").hidden = true;
  advance = win;
  $("#reset").textContent = win
    ? day === 5
      ? "New week"
      : "Next day  •  " + weekdays[day]
    : "Retry " + weekdays[day - 1];
  summary(win);
  if(win)recordWin();
  if(win&&day===5)return screenPage("end");
  dialog.showModal();
}

let rest = 0,
  distance = 0;
function ray(x, y, a, len) {
  const u = Math.cos(a) || 1e-10,
    v = Math.sin(a) || 1e-10;
  for (const [l, t, r, b] of blocks) {
    const ax = (l - x) / u,
      bx = (r - x) / u,
      ay = (t - y) / v,
      by = (b - y) / v;
    const near = Math.max(0, Math.min(ax, bx), Math.min(ay, by));
    if (near <= Math.min(Math.max(ax, bx), Math.max(ay, by)))
      len = Math.min(len, near);
  }
  return len;
}
let beat = 0,
  scan = 0,
  origin = 0,
  half = 0.58,
  radius = 265,
  alertHue = 0xffbf48;
function openLine([x, y], [u, v]) {
  const dx = u - x || 1e-10,
    dy = v - y || 1e-10;
  return !barriers.some(([l, t, r, b]) => {
    let a = (l - x) / dx,
      c = (r - x) / dx,
      h = (t - y) / dy,
      k = (b - y) / dy;
    return (
      Math.max(0, Math.min(a, c), Math.min(h, k)) + 1e-8 <
      Math.min(1, Math.max(a, c), Math.max(h, k))
    );
  });
}
let barriers,corners,edges;
function rebuildPaths(){
barriers = blocks.map(([l, t, r, b]) => [l - 18, t - 8, r + 18, b + 5]);
corners = barriers
  .flatMap(([l, t, r, b]) => [
    [l - 2, t - 2],
    [r + 2, t - 2],
    [l - 2, b + 2],
    [r + 2, b + 2],
  ])
  .filter((p) => valid(...p));
edges = corners.map((p) =>
  corners.filter((q) => p !== q && openLine(p, q)),
);
}
rebuildPaths();
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
function navigate(start, end) {
  if (openLine(start, end)) return [end];
  let q = [start],
    cost = new Map([[start, 0]]),
    prev = new Map();
  while (q.length) {
    q.sort((a, b) => cost.get(b) + dist(b, end) - cost.get(a) - dist(a, end));
    let p = q.pop();
    if (p === end) {
      let result = [];
      while (p !== start) {
        result.unshift(p);
        p = prev.get(p);
      }
      return result;
    }
    let next =
      p === start
        ? corners.filter((c) => openLine(p, c))
        : edges[corners.indexOf(p)].slice();
    if (openLine(p, end)) next.push(end);
    for (let n of next) {
      let g = cost.get(p) + dist(p, n);
      if (g < (cost.get(n) ?? Infinity)) {
        cost.set(n, g);
        prev.set(n, p);
        q.push(n);
      }
    }
  }
  return [];
}
function face(a) {
  return [1, 0, 3, 2][(Math.round(a / (Math.PI / 2)) + 4) % 4];
}
function travel(goal, speed, dt, sprint = false) {
  const here = [boss.x, boss.y];
  if (dist(here, goal) < 0.01) return true;
  if (!route.length || dist(route.at(-1), goal) > 8 || openLine(here, goal))
    route = navigate(here, goal);
  if (!route.length) return false;
  let [x, y] = route[0],
    dx = x - boss.x,
    dy = y - boss.y,
    d = Math.hypot(dx, dy),
    step = Math.min(d, speed * dt);
  angle = Math.atan2(dy, dx);
  boss.face = face(angle);
  distance += step;
  if (step >= d) {
    boss.setPosition(x, y);
    route.shift();
  } else boss.setPosition(boss.x + (dx * step) / d, boss.y + (dy * step) / d);
  let diag =
    Math.min(Math.abs(dx), Math.abs(dy)) >
    0.42 * Math.max(Math.abs(dx), Math.abs(dy));
  let row = diag && !sprint ? (dy > 0 ? 0 : 2) + (dx < 0 ? 1 : 0) : boss.face;
  boss.setTexture(
    sprint ? "adr15" : diag ? "adr14" : "adr5",
    row * 4 + (Math.floor(distance / (sprint ? 21 : 15)) % 4),
  );
  return dist([boss.x, boss.y], goal) < 0.01;
}
function enter(next) {
  if(next!=="Chase")j.report=false;
  if (next === "Detected") {
    detections++;
    if (!reduced.matches && !overview)
      actor.scene.cameras.main.shake(165, 0.004);
  }
  if (state === "Chase") sound.stop();
  if(next!=="Caught")sound.play(next);
  state = next;
  beat = lost = rest = attention = 0;
  route = [];
  origin = angle;
  if (next === "Caught") {
    clearKeys();
    if (overview) mapView();
    $("#use").hidden = true;
  }
}
// Sample displacement once per gameplay tick. Only project a visible runner along a clear corridor.
function leadPoint(seconds){
  const p=[px,py], q=[px+j.vx*seconds,py+j.vy*seconds];
  return valid(...q)&&openLine(p,q)?q:p;
}
function guard(dt, hidden, low, running) {
  cone.clear();
  beat += dt;
  let d = gap(boss.x, boss.y),
    a = Math.atan2(py - boss.y, px - boss.x);
  let clear = ray(boss.x, boss.y, a, d) >= d - 0.001;
  let contact = d < 44 && clear;
  half = 0.58 + Math.max(0, day - 2) * 0.045;
  radius = low ? rules().sight * .49 : rules().sight;
  if(day>=4){
    const tracking=['Suspicious','Detected','Chase'].includes(state);
    const alert=started && grace<=0 && !distraction && !hidden;
    const heard=alert && running && clear && d<(day===5?385:315);
    if(heard || (alert && tracking && clear && d<radius && Math.cos(angle-a)>-.2)){
      const delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
      angle+=Math.sign(delta)*Math.min(Math.abs(delta),dt*(day===5?9:7));
    }
    if(heard && ['Patrol','Return'].includes(state)){
      enter('Search');origin=a;
    }
  }
  const sees =
    started &&
    grace <= 0 &&
    !distraction &&
    clear &&
    (contact ||
      (!hidden && d < radius && Math.cos(angle - a) > Math.cos(half)));
  if (distraction > 0) {
    boss.setTexture(
      "adr18",
      footballActive
        ? Math.floor(time * 4) % 8
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11][
            Math.floor((7 - distraction) * 2) % 12
          ],
    );
    return;
  }
  if (["Patrol", "Return", "Search"].includes(state) && sees)
    enter("Suspicious");
  if (state === "Suspicious") {
    if (sees) {
      seenAt = [px, py];
      attention +=
        dt *
        (contact ? 4 : running ? 1.65 : low ? 0.72 : 1) *
        (rules().notice);
      if(day>=4 && d>50)travel(seenAt,rules().patrol,dt);
    } else attention -= dt * 1.65;
    boss.setTexture("adr13", Math.min(3, Math.floor(beat * 6)));
    if (attention >= 0.85) enter("Detected");
    else if (attention <= 0) enter("Return");
  }
  if (state === "Detected") {
    if (sees) seenAt = day>=4?leadPoint(day===5 ? .45:.25):[px,py];
    boss.setTexture(
      "adr16",
      beat < 0.38
        ? Math.min(3, Math.floor(beat * 12))
        : (seenAt[0] < boss.x ? 8 : 4) +
            Math.min(3, Math.floor((beat - 0.38) * 13)),
    );
    if(day>=4 && seenAt && dist([boss.x,boss.y],seenAt)>38)
      travel(seenAt,rules().patrol,dt);
    if (beat > 0.73) enter("Chase");
  }
  if (state === "Chase") {
    if (contact && grace <= 0) {
      startCut(ADR_CUT);
      enter("Caught");
      return;
    }
    else {
      if (sees) {
        j.report=false;seenAt = day>=4?leadPoint(day===5 ? .4:.22):[px,py];
        lost = 0;
      } else lost += dt;
      const arrived = travel(seenAt, rules().chase, dt, true);
      if (!sees && (arrived || (!j.report && lost > 1.6 + 0.25 * day))) enter("Search");
    }
  }
  if (state === "Search") {
    angle = origin + Math.sin(beat * 2.5) * (day>=4?2.45:1.52);
    boss.setTexture("adr13", 4 + (Math.floor(beat * 4) % 4));
    if (beat > 2.5 + 0.25 * day) {
      enter("Return");
      tell("Lost ADR", 1.4);
    }
  }
  if (state === "Return") {
    if (beat < 0.65)
      boss.setTexture("adr19", 12 + Math.min(3, Math.floor(beat * 6)));
    else if (travel(way[patrol], 98, dt)) {
      patrol = (patrol + 1) % way.length;
      enter("Patrol");
    }
  }
  if (state === "Patrol") patrolStep(dt);
  boss.setDepth(boss.y);
  alertHue = ["Chase", "Detected"].includes(state)
    ? 0xff374e
    : state === "Suspicious"
      ? 0xffed42
      : state === "Search"
        ? 0x59ceff
        : 0xffbf48;
  drawCone();
}

function patrolStep(dt) {
  cone.clear();
  if (distraction > 0) {
    boss.setTexture("adr13", 12 + (Math.floor(time * 3) % 4));
    return;
  }
  if (rest > 0) {
    rest = Math.max(0, rest - dt);
    boss.setTexture(
      "adr13",
      [8, 9, 10, 10, 10, 11][Math.min(5, Math.floor((1.8 - rest) / 0.3))],
    );
    angle = Math.PI / 2;
  } else {
    if(day>1){
      if(travel(way[patrol],rules().patrol,dt)){
        if(patrol===0||patrol===4)rest=1.8;
        patrol=(patrol+1)%way.length;
      }
      boss.setDepth(boss.y);return;
    }
    const [tx, ty] = way[patrol],
      dx = tx - boss.x,
      dy = ty - boss.y,
      d = Math.hypot(dx, dy),
      step = Math.min(d, dt * (rules().patrol));
    angle = Math.atan2(dy, dx);
    boss.face = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 0 : 2;
    distance += step;
    boss.setPosition(
      boss.x + (dx * step) / (d || 1),
      boss.y + (dy * step) / (d || 1),
    );
    boss.setTexture("adr5", boss.face * 4 + (Math.floor(distance / 15) % 4));
    if (step >= d) {
      boss.setPosition(tx, ty);
      if (patrol === 0 || patrol === 4) rest = 1.8;
      patrol = (patrol + 1) % way.length;
    }
  }
  boss.setDepth(boss.y);
}
function drawCone() {
  const points = [{ x: boss.x, y: boss.y }];
  const angles = Array.from({ length: 65 }, (_, i) => half * (i / 32 - 1));
  for (const [l, t, r, b] of blocks)
    for (const x of [l, r])
      for (const y of [t, b]) {
        let a = Math.atan2(y - boss.y, x - boss.x) - angle;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(a) < half) angles.push(a - 0.00001, a, a + 0.00001);
      }
  for (const off of angles.sort((a, b) => a - b)) {
    const a = angle + off,
      d = ray(boss.x, boss.y, a, radius);
    points.push({ x: boss.x + Math.cos(a) * d, y: boss.y + Math.sin(a) * d });
  }
  cone.fillStyle(alertHue, 0.22).fillPoints(points, true);
  cone.lineStyle(1.5, alertHue, 0.8).strokePoints(points, true);
}
function walk(o, goal, speed, dt) {
  let dx = goal[0] - o.x,
    dy = goal[1] - o.y,
    d = Math.hypot(dx, dy),
    v = Math.min(d, speed * dt) / (d || 1);
  if (d > 1) {
    o.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
    o.x += dx * v;
    o.y += dy * v;
  }
  o.setDepth(o.y).setFrame(
    (o.face || 0) * 10 + (d > 1 ? 1 + (Math.floor(time * 8) % 4) : 0),
  );
  return d <= speed * dt + 1;
}
let drinkAt=-100,fioJoined=-100,zulJoined=-100,portalAt=-100,aduJoined = -100,
  kickAt = -100,
  azrJoined = -100,
  football,
  ballShade,
  shot = null,
  footballActive = false;
function startKick() {
  const o = people[1];
  kickAt = time;
  const reach = (dir) => {
    let n = 0;
    while (n < 410 && valid(o.x + dir * (n + 5), o.y)) n += 5;
    return n;
  };
  let right = reach(1),
    left = reach(-1),
    dir = right >= left ? 1 : -1;
  shot = { x: o.x, y: o.y, dir, range: Math.max(left, right), hit: false };
}
function moveBall() {
  const t = time - kickAt - 1;
  football.visible = ballShade.visible = false;
  if (!shot || t < 0 || t >= 1.55) return;
  if (!shot.hit) {
    sound.play("kick");
    shot.hit = true;
  }
  const { dir, x, y, range } = shot;
  const travel = Math.min(range, 52 + 370 * t - 116 * t * t);
  const lift =
    42 *
    Math.abs(Math.sin(2.35 * Math.PI * t + 0.64)) *
    Math.pow(1 - t / 1.55, 2);
  const X = x + dir * travel;
  const alpha = Math.min(1, (1.55 - t) * 4);
  football
    .setVisible(true)
    .setPosition(X, y - 15 - lift)
    .setDepth(y + 1)
    .setAlpha(alpha)
    .setRotation((dir * travel) / 14);
  ballShade
    .setVisible(true)
    .setPosition(X, y)
    .setAlpha(alpha * 0.35)
    .setDepth(4);
}
function makeBall(scene, add) {
  let tex = scene.textures.createCanvas("football", 64, 64),
    c = tex.context;
  c.translate(32, 32);
  c.fillStyle = "#f8faff";
  c.strokeStyle = "#101929";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 29, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.clip();
  c.fillStyle = "#111c31";
  for (let j = 0; j < 5; j++) {
    c.rotate((Math.PI * 2) / 5);
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(0, -25);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(-13, -29);
    c.lineTo(13, -29);
    c.fill();
  }
  c.beginPath();
  for (let j = 0; j < 5; j++) {
    c.lineTo(0, -12);
    c.rotate((Math.PI * 2) / 5);
  }
  c.fill();
  tex.refresh();
  football = add(
    scene.add.image(0, 0, "football").setScale(0.47).setVisible(false),
  );
  ballShade = add(scene.add.ellipse(0, 0, 29, 8, 0x111124).setVisible(false));
}

let welcomeAt = -100,
  snackAt = -100;
function crewFrame(o, n, f, flip = false) {
  o.setTexture(
    (o===people[4]?"fio":o===people[3]?"zul":o === people[2] ? "adu" : o === people[1] ? "azr" : "frz") + n,
    f,
  )
    .setFlipX(flip)
    .setDepth(o.y);
}
function waitForLunch(o) {
  const t = (time + (o===people[4]?21:o===people[3]?6:o === people[2] ? 17 : o === people[1] ? 2 : 0)) % 28;
  if (t < 1.6) return crewFrame(o, 1, 0);
  if (t < 5.6) return crewFrame(o, 7, 8 + Math.floor((t - 1.6) * 2));
  if (t < 9) return crewFrame(o, 8, 12 + (Math.floor((t - 5.6) * 1.2) % 4));
  if (t < 13) return crewFrame(o, 7, 4 + Math.floor(t - 9));
  if (t < 17) return crewFrame(o, 8, Math.floor(t - 13));
  if (t < 21) return crewFrame(o, 7, Math.floor((t - 17) * 3) % 4);
  if (t < 25) return crewFrame(o, 8, 4 + Math.floor((t - 21) * 2));
  crewFrame(o, 1, 0);
}
function followCrew(id, dt, low, running) {
  const o = people[id],
    slot = crew.indexOf(id),
    q = o.steps;
  if (slot < 0) return waitForLunch(o);
  const flip = px < o.x;
  if (state === "Caught")
    return crewFrame(o, 6, 8 + Math.min(3, Math.floor(beat * 4)));
  const start = q.at(-1) || [o.x, o.y],
    end = [px, py];
  if (dist(start, end) > 2) {
    if (openLine(start, end)) q.push(end);
    else q.push(...navigate(start, end));
  }
  if (id === 2 && distraction > 0 && !footballActive) {
    const elapsed = 7 - distraction;
    const frame =
      elapsed < 2
        ? Math.floor(elapsed * 4)
        : elapsed < 6
          ? 8 + [0, 1, 2, 3, 2, 1][Math.floor((elapsed - 2) * 4) % 6]
          : 12 + Math.min(3, Math.floor((elapsed - 6) * 4));
    return crewFrame(o, 5, frame);
  }
  if(id===4 && time-drinkAt<1.6)return crewFrame(o,5,Math.floor((time-drinkAt)*10));
  if(id===3 && time-portalAt<1.6)return crewFrame(o,5,Math.floor((time-portalAt)*10));
  const offer = id >= 2 ? Infinity : time - (id ? kickAt : snackAt),
    greet = time - (id===4?fioJoined:id===3?zulJoined:id === 2 ? aduJoined : id ? azrJoined : welcomeAt);
  if (id === 1 && offer < 1.1)
    return crewFrame(
      o,
      5,
      Math.min(11, Math.floor(offer * 10) + 1),
      shot.dir < 0,
    );
  if (state === "Detected")
    return crewFrame(o, 6, Math.min(3, Math.floor(beat * 7)));
  if (offer < 0.94)
    return crewFrame(
      o,
      5,
      [0, 2, 3, 5, 7, 8, 9, 10, 11, 11, 11][Math.floor(offer * 11)],
      flip,
    );
  if (greet < 0.72 && offer > greet)
    return crewFrame(o, 4, [5, 6, 7, 9, 10, 11][Math.floor(greet * 8)], flip);
  let length = 0,
    prev = [o.x, o.y];
  for (const p of q) {
    length += dist(prev, p);
    prev = p;
  }
  const excess = length - 78 * (slot + 1);
  let budget = Math.min(
    excess,
    dt * (running || excess > 34 ? 328 : low ? 105 : 190),
  );
  const x = o.x,
    y = o.y;
  while (q.length && budget > 0.001) {
    let [a, b] = q[0],
      d = Math.hypot(a - o.x, b - o.y);
    if (d <= budget) {
      o.setPosition(a, b);
      q.shift();
      budget -= d;
    } else {
      o.setPosition(
        o.x + ((a - o.x) * budget) / d,
        o.y + ((b - o.y) * budget) / d,
      );
      break;
    }
  }
  const dx = o.x - x,
    dy = o.y - y,
    step = Math.hypot(dx, dy);
  if (step > 0.01) {
    o.face = face(Math.atan2(dy, dx));
    o.stride += step;
    let diagonal =
      Math.min(Math.abs(dx), Math.abs(dy)) >
      0.38 * Math.max(Math.abs(dx), Math.abs(dy));
    if (running || step / dt > 212)
      return crewFrame(o, 3, o.face * 4 + (Math.floor(o.stride / 23) % 4));
    let row = diagonal ? (dy > 0 ? 0 : 2) + (dx < 0 ? 1 : 0) : o.face;
    return crewFrame(
      o,
      diagonal ? 2 : 1,
      row * 4 + (Math.floor(o.stride / 19) % 4),
    );
  }
  if (low) return crewFrame(o, 6, 7, flip);
  if (offer < (id ? 1.9 : 1.4))
    return crewFrame(
      o,
      5,
      Math.min(15, 12 + Math.floor((offer - (id ? 1.1 : 0.94)) * (id ? 5 : 9))),
      flip,
    );
  crewFrame(o, 1, o.face * 4);
}

let joe, question, meter, j;
let stops;
function resetJoe(){
  j={ask:0,rest:0,call:0,wait:0,index:1,path:[],stride:0};
  joe.setPosition(...(stops[0])).setVisible(day>1).setTexture('joe1',12).setDepth(stops[0][1]);
  question.setVisible(false);meter.clear();
}
// Day 1 has no JOE. Radius and speed are in world pixels and pixels/s.
const joeRules=[null,null,
  {range:142, approach:212, speed:82, delay:3},
  {range:150, approach:250, speed:98, delay:2.5},
  {range:158, approach:290, speed:116, delay:2},
  {range:165, approach:330, speed:143, delay:1.5}
];
function joeStep(dt,hidden,low){
  if(day<2)return;
  question.setVisible(false);meter.clear();
  const here=[joe.x,joe.y],goal=[px,py],d=dist(here,goal);
  const pose=(n,f)=>joe.setTexture('joe'+n,f).setDepth(joe.y);
  const label=(msg,color)=>{
    question.setText(msg).setColor(color).setScale(overview?1.4:1);
    question.setPosition(Math.max(116,Math.min(1420,joe.x)),joe.y-139).setVisible(true);
  };
  if(!started||state==='Caught')return;
  j.rest=Math.max(0,j.rest-dt);
  if(distraction>0){
    j.ask=j.call=0;
    return pose(6,(footballActive?4:8)+Math.floor(time*4)%4);
  }
  if(j.call>0){
    label('ADR!','#ff7488');
    pose(5,Math.min(15,Math.floor((1.6-j.call)*10)));
    j.call=Math.max(0,j.call-dt);return;
  }
  const visible=!hidden&&!j.rest&&grace<=0&&!['Chase','Detected'].includes(state)&&openLine(here,goal);
  const tuning=joeRules[day];
  const close=visible && d*(day>=4&&j.ask>0?0.84:1)<tuning.range*(low ? .60 : 1);
  if(day===5 && state==='Chase' && !hidden && grace<=0 && d<tuning.approach && openLine(here,goal) && time>=(j.radioAt||0)){
    // A relay gives ADR one snapshot, never a live position through cover.
    j.radioAt=time+2.4;j.signal=time+.75;
    seenAt=leadPoint(.35);lost=0;j.report=true;
  }
  if(time<j.signal)label("ADR!","#ff7488");
  if(close){
    if(day>=4 && d>86){
      const step=Math.min(d-86,dt*tuning.speed*(day===5?1:.9));
      joe.setPosition(joe.x+(px-joe.x)*step/d,joe.y+(py-joe.y)*step/d);
    }
    const delay=tuning.delay;
    j.ask+=dt;
    const progress=Math.min(1,j.ask/delay);
    if(day>=4 && d>86)pose(1,face(Math.atan2(py-joe.y,px-joe.x))*4+Math.floor(time*8)%4);
    else pose(4,Math.min(15,Math.floor(progress*16)));
    label('JOE  •  '+(Math.ceil(Math.max(0,delay-j.ask)*10)/10).toFixed(1)+'s',progress>.7?'#ff8593':'#ffe067');
    const x=question.x-69,y=question.y+2;
    meter.fillStyle(0x071529).fillRoundedRect(x-2,y-2,142,11,4);
    meter.fillStyle(progress>.7?0xff455c:0xffcd47).fillRoundedRect(x,y,138*progress,7,3);
    if(j.ask>=delay-1e-7){
      question.setVisible(false);
      meter.clear();
      startCut(JOE_CUT);
    }
    return;
  }
  if(j.ask>0){j.ask=0;j.rest=1.5}
  const approach=visible && j.rest<=0 && d<tuning.approach*(low ? .68 : 1);
  if(!approach&&j.wait>0){
    j.wait-=dt;return pose(j.index%2?7:8,Math.floor(time*4)%16);
  }
  if(approach)j.path=[];
  else if(!j.path.length)j.path=navigate(here,stops[j.index]);
  const lead=approach&&day>=4?leadPoint(day===5 ? .64:.38):goal;
  const to=approach?(openLine(here,lead)?lead:goal):j.path[0];
  if(!to)return pose(1,0);
  const len=dist(here,to),step=Math.min(len,(approach?tuning.speed:52+day*9)*dt);
  const dx=to[0]-joe.x,dy=to[1]-joe.y;
  joe.setPosition(joe.x+dx*step/(len||1),joe.y+dy*step/(len||1));
  j.stride+=step;
  const diagonal=Math.min(Math.abs(dx),Math.abs(dy))>.32*Math.max(Math.abs(dx),Math.abs(dy));
  const sprint=approach&&day===5;
  const row=diagonal&&!sprint?(dy>0?0:2)+(dx<0?1:0):face(Math.atan2(dy,dx));
  pose(sprint?3:diagonal?2:1,row*4+Math.floor(j.stride/17)%4);
  if(!approach&&len<=step){
    j.path.shift();
    if(!j.path.length){j.index=(j.index+1)%stops.length;j.wait=1.3}
  }
}

function mission(dt, moving, low, running) {
  actor.setDepth(py + 0.5);
  shade.setDepth(2);
  halo.setDepth(3);
  if (moving && !started){started=true;grace=day===1?2:0.75;}
  if (started && state !== "Caught") remain -= dt;
  if (remain <= 0) return finish(false);
  grace -= dt;
  let hidden =
    low &&
    cover.some(
      ([l, t, r, b]) =>
        px > l - 44 && px < r + 44 && py > t - 15 && py < b + 37,
    );
  distraction = distraction <= dt + 1e-8 ? 0 : distraction - dt;
  if(flight){
    cone.clear();meter.clear();question.setVisible(false);bt.setVisible(false);
    for(const id of crew){
      const o=people[id];if(!o.flightPath){o.steps=navigate([o.x,o.y],door);o.flightPath=true;}
      if(dist([o.x,o.y],door)<40)o.setVisible(false);
      if(o.steps.length){
        const [x,y]=o.steps[0],a=Math.atan2(y-o.y,x-o.x),step=Math.min(dist([o.x,o.y],[x,y]),dt*280);
        o.setPosition(o.x+step*Math.cos(a),o.y+step*Math.sin(a));
        if(dist([o.x,o.y],o.steps[0])<.1)o.steps.shift();
        crewFrame(o,3,face(a)*4+Math.floor(time*12)%4);
      }
    }
  } else {
  if(day>=4){
    const dx=px-(j.prevX??px),dy=py-(j.prevY??py);
    const continuous=dt>0&&Math.hypot(dx,dy)<=dt*275;
    j.vx=continuous?dx/dt:0;j.vy=continuous?dy/dt:0;
    j.prevX=px;j.prevY=py;
  }
  guard(dt, hidden, low, running);
  if (cut) return;
  joeStep(dt,hidden,low);
  if (cut) return;
  followCrew(0, dt, low, running);
  if (day >= 2) followCrew(1, dt, low, running);
  if (day >= 3) followCrew(2, dt, low, running);
  if(day>=4)followCrew(3,dt,low,running);
  if(day>=5)followCrew(4,dt,low,running);
  moveBall();
  }
  let size = overview ? 1.65 : 1;
  let danger = ["Detected", "Chase", "Caught"].includes(state);
  bt.setColor(
    danger
      ? "#ffffff"
      : state === "Suspicious"
        ? "#ffec52"
        : state === "Search"
          ? "#8ce9ff"
          : "#ff8792",
  )
    .setBackgroundColor(danger ? "#ba233d" : "#08192e")
    .setText(
      distraction
        ? Math.ceil(distraction) + "s"
        : danger
          ? "!"
          : state === "Suspicious"
            ? "? " + Math.floor((100 * attention) / 0.85) + "%"
            : state === "Search"
              ? "?"
              : "",
    )
    .setVisible(Boolean(bt.text))
    .setPosition(boss.x, boss.y - 139);
  tags.forEach((tag, i) =>
    tag
      .setVisible(i < day && !crew.includes(i))
      .setScale(size)
      .setPosition(people[i].x, people[i].y - 130),
  );
  part.setVisible(!got).y = target[1] - 38 + Math.sin(time * 4) * 5;
  ht.setVisible(!got).setPosition(target[0], target[1] - 88);
  et.setTexture(joined && got ? "go" : "stop").setScale(overview ? 1.55 : 1);
  for (let tag of [bt, ht]) tag.setScale(size);
  $("#hud").style.top = overview ? "auto" : "1%";
  $("#hud").style.bottom = overview ? "1%" : "auto";
  const secs=Math.ceil(remain);
  $("#timer").textContent=Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0");
  $("#timer").classList.toggle("urgent",secs<=10);
  $("#timer").title="Speed star • Finish within "+par()+" seconds";
  $("#timer").style.color = remain < 30 ? "#ff7785" : "#ffdf63";
  $("#tasks").innerHTML =
    flight ? "<b>FLIGHT</b>　Suit 100%　"+score+" pts" : "<b>Crew " +
    crew.length +
    "/" +
    day +
    "</b>　Speed " +
    Math.round(100 * speedFactor()) +
    "%　" +
    (got ? "✓" : "◇") +
    " Part　" +
    score +
    " pts";
  drawGold();
  let use = flight || state === "Caught" ? "" : action();
  $("#use").hidden = !use;
  $("#use").textContent =
    ($("#room").classList.contains("mobile") ? "" : "E  ·  ") + use;
  $("#note").textContent =
    flight ? "Fly to the green EXIT" : captures && grace>0 && time<safeUntil ? "Caught  −15s   •   Protected "+Math.ceil(grace)+"s" : j.call>0 && state!=="Caught" ? "JOE called ADR! Get out of sight" : j.ask>0 ? "JOE is asking! Move away or hide." : state === "Caught"
      ? beat < 1.25
        ? "ADR   “Where are you going?”"
        : "ADR   “Back to your desk!”"
      : state === "Detected"
        ? "Spotted!  Run for cover"
        : state === "Chase"
          ? lost > 0
            ? "Stay out of sight"
            : "Run!  Break line of sight"
          : state === "Suspicious"
            ? "?   Move out of sight"
            : state === "Search"
              ? "ADR is searching • Stay hidden"
              : until > time
                ? notice
                : !started && !overview && !crew.length && !got
                  ? "Recruit " +
                    day +
                    (day === 1 ? " friend" : " friends") +
                    " · Collect the " +
                    parts[day - 1].toLowerCase() +
                    " · Reach EXIT"
                  : hidden
                    ? "HIDDEN"
                    : overview
                      ? "Amber • Patrol　 Red • Chase　 Blue • Search　 |　"+nextGoal()+""
                      : use ? "" : remain<=10 ? "Final seconds • "+nextGoal() : joined&&got ? "Head to the green EXIT" : "";
}
function nextGoal(){
  if(!joined)return "Recruit "+(day-crew.length)+" more";
  return got?"Reach EXIT":"Collect the "+parts[day-1].toLowerCase();
}
function clearRoute(x, y, u, v) {
  let steps = Math.ceil(Math.hypot(u - x, v - y) / 4);
  for (let i = 1; i < steps; i++)
    if (!valid(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps))
      return false;
  return true;
}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden && stage.hidden && !dialog.open && !done && !victoryRun && !escapeScene) pause();
});
function openingFilm(){playFilm("Butterfly-Opening.mp4",()=>launch(1))}
function playFilm(src,after){
 sound.stop();stage.hidden=false;
 clearKeys();stage.dataset.page='opening';syncTheme();
 const layer=document.createElement('div');
 layer.style.cssText='position:absolute;inset:0;background:black;z-index:999;display:grid;place-items:center';
 layer.innerHTML='<video id="film" playsinline preload="auto" style="width:100%;height:100%;position:absolute;object-fit:contain"></video><button style="position:absolute;right:2%;bottom:3%;width:auto;font-size:1.35cqw;padding:.75cqw 1.3cqw">Skip ››</button>';
 stage.append(layer);
 const film=layer.firstChild,skip=layer.lastChild;
 film.muted=!sound.enabled;
 film.controls=false;
 const loading=document.createElement("span");
 loading.style.cssText="position:relative;color:white";
 loading.textContent="Loading video…";layer.append(loading);
 let url,request;
 async function prepare(){
   retry.hidden=true;loading.hidden=false;
   if(src==="PostCredits.mp4"){film.src=src;loading.hidden=true;play();return}
   request=new AbortController();
   try{
     const pieces=await Promise.all(["00","01","02"].map(async id=>{
       const r=await fetch(src+".part"+id,{signal:request.signal});
       if(!r.ok)throw Error("Video unavailable");
       return r.blob();
     }));
     if(!layer.isConnected)return;
     const video=new Blob(pieces,{type:"video/mp4"});
     if(video.size!==({"Butterfly-Opening.mp4":17988787,"Ending_v2.mp4":20761777,"Butterfly-Awakens.mp4":16441054})[src])throw Error("Incomplete video");
     url=URL.createObjectURL(video);film.src=url;
     loading.hidden=true;play();
   }catch(e){
     request.abort();loading.hidden=true;retry.textContent="Retry video";retry.hidden=false;
   }
 }
 const retry=document.createElement("button");
 retry.textContent="Tap to play";retry.style.cssText="position:relative;width:auto;padding:1em";retry.hidden=true;
 layer.append(retry);
 retry.onclick=()=>{
   if(!film.src)return prepare();
   if(retry.textContent==="Retry video"){
     const position=film.currentTime;
     film.load();
     if(position>0)film.currentTime=position;
   }
   play();
 };
 skip.style.minHeight="36px";skip.style.fontSize="max(13px,1.35cqw)";
 const audioToggle=document.createElement('button');
 audioToggle.style.cssText="position:absolute;left:2%;bottom:3%;width:auto;font-size:max(13px,1.35cqw);padding:.75cqw 1.3cqw;min-height:36px";
 function showSound(){audioToggle.textContent=film.muted?"Unmute":"Mute"}
 audioToggle.onclick=()=>{film.muted=!film.muted;showSound();if(film.src&&film.paused)play()};
 film.onvolumechange=showSound;
 showSound();layer.append(audioToggle);
 let lastTime=0,triedMuted=false;
 const monitor=setInterval(()=>{
   if(document.hidden||!film.src)return;
   if(film.currentTime===lastTime && !film.ended && !(film.paused && !retry.hidden)){
     if(!triedMuted && !film.muted && !film.error && !film.currentTime){
       triedMuted=true;film.muted=true;showSound();film.load();play();return;
     }
     retry.textContent="Retry video";
     retry.hidden=false;
   }
   lastTime=film.currentTime;
 },8000);
 film.onplaying=()=>{retry.hidden=true};
 film.onpause=()=>{
   if(!layer.isConnected||document.hidden||film.ended||film.error||film.seeking)return;
   retry.textContent="Tap to resume";retry.hidden=false;
   if(!triedMuted && !film.muted){
     triedMuted=true;film.muted=true;showSound();play();
   }
 };
 film.ontimeupdate=()=>{if(!film.paused && film.currentTime>lastTime)retry.hidden=true};
 function finish(){
  if(!layer.isConnected)return;
  clearInterval(monitor);
  document.removeEventListener('visibilitychange',visibility);
  film.onpause=film.onended=film.onerror=null;film.pause();film.removeAttribute("src");film.load();layer.remove();request?.abort();if(url)URL.revokeObjectURL(url);after();
 }
 function play(){if(!film.src||!layer.isConnected)return;retry.hidden=true;film.play().catch(e=>{if(e.name==='NotAllowedError'&&!film.muted&&!triedMuted){triedMuted=true;film.muted=true;showSound();play()}else if(e.name!=='AbortError')retry.hidden=false})}
 function visibility(){if(document.hidden)film.pause();else play()}
 document.addEventListener('visibilitychange',visibility);
 film.onended=skip.onclick=finish;
 film.onerror=()=>{retry.textContent="Retry video";retry.hidden=false};
 skip.focus({preventScroll:true});prepare();
}
