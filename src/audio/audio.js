/* V0.41.0 MarsAudio: WebAudio synth for sound effects and generative cassette-futurist music. Silent until the first user gesture (browser / WeChat rule). */
window.MarsAudio=(()=>{
 const C=window.MarsAudioConfig,AC=window.AudioContext||window.webkitAudioContext;
 let st={...C.defaults};try{const v=JSON.parse(localStorage.getItem(C.storageKey)||"null");if(v&&typeof v==="object")for(const k of Object.keys(st))if(typeof v[k]===typeof st[k])st[k]=v[k]}catch(_){}
 const saveSt=()=>{try{localStorage.setItem(C.storageKey,JSON.stringify(st))}catch(_){}};
 let ctx=null,musicBus,sfxBus,echoIn,noiseBuf,wob,unlocked=false,music=null,lastType=0,scene="base";
 const mtof=n=>440*2**((n-69)/12);
 function build(){if(ctx||!AC)return ctx;try{ctx=new AC()}catch(_){return null}
  const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=C.master.lowpass;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;const mk=ctx.createGain();mk.gain.value=C.master.makeup||1;lp.connect(comp);comp.connect(mk);mk.connect(ctx.destination);
  musicBus=ctx.createGain();sfxBus=ctx.createGain();musicBus.connect(lp);sfxBus.connect(lp);
  const D=C.master.delay,dl=ctx.createDelay(1.5),fb=ctx.createGain(),tone=ctx.createBiquadFilter(),wet=ctx.createGain();dl.delayTime.value=D.time;fb.gain.value=D.feedback;tone.type="lowpass";tone.frequency.value=D.tone;wet.gain.value=D.wet;
  echoIn=ctx.createGain();echoIn.connect(dl);dl.connect(tone);tone.connect(fb);fb.connect(dl);tone.connect(wet);wet.connect(lp);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // cassette wobble: one slow LFO feeding every music oscillator's detune
  wob=ctx.createGain();wob.gain.value=C.music.wobble.cents;const lfo=ctx.createOscillator();lfo.frequency.value=C.music.wobble.rate;lfo.connect(wob);lfo.start();
  applyVol();return ctx}
 function applyVol(){if(!ctx)return;musicBus.gain.setTargetAtTime(st.music?st.musicVol:0,ctx.currentTime,.3);sfxBus.gain.setTargetAtTime(st.sfx?st.sfxVol:0,ctx.currentTime,.05)}
 function note(n,t0,bus){const t=t0+(n.t||0),d=n.d||.1,g=ctx.createGain(),a=n.a||.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(n.g||.1,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);let src;
  if(n.noise){src=ctx.createBufferSource();src.buffer=noiseBuf;const bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.setValueAtTime(n.bp||1000,t);if(n.to)bp.frequency.exponentialRampToValueAtTime(n.to,t+d);bp.Q.value=n.q||1;src.connect(bp);bp.connect(g)}
  else{src=ctx.createOscillator();src.type=n.w||"sine";const f=n.f+(n.jitter?(Math.random()-.5)*n.jitter:0);src.frequency.setValueAtTime(f,t);if(n.to)src.frequency.exponentialRampToValueAtTime(n.to,t+d);if(n.lp){const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=n.lp;src.connect(lp);lp.connect(g)}else src.connect(g)}
  g.connect(bus);if(n.echo){const e=ctx.createGain();e.gain.value=n.echo;g.connect(e);e.connect(echoIn)}src.start(t);src.stop(t+d+.05)}
 function play(name){if(!st.sfx||!unlocked||!ctx||ctx.state!=="running")return;const def=C.sfx[name];if(!def)return;
  if(name==="type"){const now=performance.now();if(now-lastType<55)return;lastType=now}for(const n of def)note(n,ctx.currentTime+.01,sfxBus)}
 // ---- music ----
 function isNight(){const h=new Date().getHours(),[a,b]=C.music.nightHours;return h>=a||h<b}
 function pad(chord,t,dur,P,out){const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(P.gain,t+2.5);g.gain.setValueAtTime(P.gain,t+dur-.5);g.gain.linearRampToValueAtTime(0,t+dur+2.5);
  const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=P.padLp;lp.Q.value=.7;lp.connect(g);g.connect(out);
  for(const m of chord)for(const det of[-6,6]){const o=ctx.createOscillator();o.type="sawtooth";o.frequency.value=mtof(m);o.detune.value=det;wob.connect(o.detune);const og=ctx.createGain();og.gain.value=.16/chord.length;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+2.6)}
  const b=ctx.createOscillator(),bg=ctx.createGain();b.type="sine";b.frequency.value=mtof(chord[0]-12);wob.connect(b.detune);bg.gain.setValueAtTime(0,t);bg.gain.linearRampToValueAtTime(C.music.bass,t+1.5);bg.gain.linearRampToValueAtTime(0,t+dur+1.5);b.connect(bg);bg.connect(out);b.start(t);b.stop(t+dur+1.6)}
 function arp(chord,t,P,out){const m=chord[Math.floor(Math.random()*chord.length)]+P.arpOct-(Math.random()<.3?12:0),o=ctx.createOscillator(),g=ctx.createGain();o.type=Math.random()<.5?"sine":"triangle";o.frequency.value=mtof(m);wob.connect(o.detune);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);o.connect(g);g.connect(out);const e=ctx.createGain();e.gain.value=.6;g.connect(e);e.connect(echoIn);o.start(t);o.stop(t+1.7)}
 // V0.45.3 "work" scene: an upbeat 16-step pattern for the packing table.
 function hit(t,f,to,d,g,type,out){const o=ctx.createOscillator(),gg=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);gg.gain.setValueAtTime(g,t);gg.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gg);gg.connect(out);o.start(t);o.stop(t+d+.02);return gg}
 function noiseHit(t,bp,d,g,out){const s=ctx.createBufferSource();s.buffer=noiseBuf;const f=ctx.createBiquadFilter();f.type="bandpass";f.frequency.value=bp;f.Q.value=.9;const gg=ctx.createGain();gg.gain.setValueAtTime(g,t);gg.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(gg);gg.connect(out);s.start(t,Math.random());s.stop(t+d+.02)}
 function workStep(i,t,out){const P=C.music.work,ch=P.prog[Math.floor(i/16)%P.prog.length],k=i%16;
  if(k%4===0)hit(t,140,45,.22,P.kick,"sine",out);if(k===4||k===12)noiseHit(t,1800,.14,P.snare,out);if(k%2===0)noiseHit(t,7000,.04,P.hat*(k%4===2?1.4:1),out);
  if(k%2===0){const b=[0,0,12,0,7,0,12,7][k/2]||0;const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();o.type="sawtooth";o.frequency.value=mtof(ch[0]-12+b);wob.connect(o.detune);lp.type="lowpass";lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(220,t+.18);g.gain.setValueAtTime(P.bass,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(lp);lp.connect(g);g.connect(out);o.start(t);o.stop(t+.22)}
  {const n=ch[[0,1,2,3,2,1,2,3,0,2,3,2,1,2,3,1][k]]+24;const g=hit(t,mtof(n),0,.11,P.arp,"triangle",out);const e=ctx.createGain();e.gain.value=.35;g.connect(e);e.connect(echoIn)}
  if(k===2||k===6||k===10||k===14)for(const m of ch.slice(1)){const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();o.type="square";o.frequency.value=mtof(m+12);wob.connect(o.detune);lp.type="lowpass";lp.frequency.value=1600;g.gain.setValueAtTime(P.stab/3,t);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(lp);lp.connect(g);g.connect(out);o.start(t);o.stop(t+.14)}}
 function startMusic(){if(music||!ctx)return;const out=ctx.createGain();out.gain.value=1;out.connect(musicBus);
  const hs=ctx.createBufferSource();hs.buffer=noiseBuf;hs.loop=true;const hf=ctx.createBiquadFilter();hf.type="bandpass";hf.frequency.value=4200;hf.Q.value=.6;const hg=ctx.createGain();hg.gain.value=C.music.hiss;hs.connect(hf);hf.connect(hg);hg.connect(out);hs.start();
  music={out,hs,i:0,next:ctx.currentTime+.2,arpAt:ctx.currentTime+1.5,timer:0,scene};
  const step=()=>{if(!music||!ctx)return;const now=ctx.currentTime;if(music.scene==="work"){const dt=60/C.music.work.bpm/4;while(music.next<now+.6){workStep(music.i++,music.next,out);music.next+=dt}return}const P=isNight()?C.music.night:C.music.day;
   while(music.next<now+1){const ch=P.chords[music.i%P.chords.length];pad(ch,music.next,P.bar,P,out);music.cur=ch;music.curEnd=music.next+P.bar;music.i++;music.next+=P.bar}
   while(music.arpAt<now+1){const ch=music.cur||P.chords[0];arp(ch,music.arpAt,P,out);const [a,b]=P.arpEvery;music.arpAt+=a+Math.random()*(b-a)}};
  step();music.timer=setInterval(step,400)}
 function stopMusic(){if(!music)return;clearInterval(music.timer);const {out,hs}=music;music=null;try{out.gain.setTargetAtTime(0,ctx.currentTime,.4);setTimeout(()=>{try{hs.stop();out.disconnect()}catch(_){}},2500)}catch(_){}}
 function unlock(){if(!build())return;if(ctx.state!=="running")ctx.resume?.();if(!unlocked){unlocked=true;try{const s=ctx.createBufferSource();s.buffer=ctx.createBuffer(1,1,22050);s.connect(ctx.destination);s.start(0)}catch(_){}}if(st.music)startMusic()}
 const first=()=>{unlock()};["pointerdown","touchend","keydown"].forEach(ev=>document.addEventListener(ev,first,{capture:true,passive:true}));
 document.addEventListener("WeixinJSBridgeReady",()=>{build();ctx?.resume?.()},false);
 document.addEventListener("visibilitychange",()=>{if(!ctx||!unlocked)return;if(document.hidden)ctx.suspend?.();else ctx.resume?.()});
 // every button gives a soft tap; dock buttons open, *-close buttons close
 document.addEventListener("click",e=>{const b=e.target.closest?.("button");if(!b||b.disabled||b.dataset.sfx==="none")return;play(/-close$/.test(b.id)?"close":b.closest("#main-dock")?"open":"tap")},true);
 function setScene(n){if(n===scene)return;scene=n;if(music){stopMusic();if(st.music&&unlocked)setTimeout(()=>{if(!music&&st.music)startMusic()},300)}}
 function set(k,v){if(!(k in st))return;st[k]=v;saveSt();if(k==="music"){if(v&&unlocked){build();startMusic()}else if(!v)stopMusic()}applyVol()}
 return {play,unlock,set,setScene,get state(){return {...st}},isNight}})();
