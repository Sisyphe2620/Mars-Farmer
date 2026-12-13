/* V0.41.0 sound: everything is synthesized with WebAudio (no audio files). Retro-futurist / cassette-futurism: soft synth blips, tape wobble, warm pads. */
window.MarsAudioConfig={
 storageKey:"mars-audio-v1",defaults:{music:true,sfx:true,musicVol:0.45,sfxVol:0.7},
 master:{lowpass:6200,makeup:2.4,delay:{time:0.34,feedback:0.3,wet:0.22,tone:1800}},
 // one-shot sounds: list of notes {t:start s, f:Hz, to:end Hz, d:dur s, w:wave, g:gain, a:attack, lp:lowpass, echo:send 0..1} or noise {noise:true, bp:Hz, q, d, g}
 sfx:{
  tap:[{f:880,to:700,d:.06,w:"triangle",g:.10,lp:2600}],
  open:[{f:523,to:784,d:.12,w:"sine",g:.12},{t:.05,f:1046,d:.08,w:"sine",g:.05,echo:.4}],
  close:[{f:660,to:440,d:.10,w:"sine",g:.10}],
  type:[{f:1500,d:.018,w:"square",g:.022,lp:3200,jitter:120}],
  plant:[{noise:true,bp:420,q:1.2,d:.10,g:.18},{t:.03,f:330,to:392,d:.12,w:"sine",g:.10}],
  water:[{noise:true,bp:1500,to:700,q:2,d:.32,g:.12},{t:.06,f:1175,d:.05,w:"sine",g:.05},{t:.14,f:1397,d:.05,w:"sine",g:.04}],
  till:[{noise:true,bp:260,q:1,d:.14,g:.2}],
  harvest:[{f:523,d:.12,w:"triangle",g:.12,echo:.3},{t:.07,f:659,d:.12,w:"triangle",g:.12,echo:.3},{t:.14,f:784,d:.12,w:"triangle",g:.12,echo:.3},{t:.21,f:1046,d:.3,w:"triangle",g:.11,echo:.5}],
  ding:[{f:1318,d:1.2,w:"sine",g:.12,echo:.5},{f:2637,d:.6,w:"sine",g:.04}],
  collect:[{f:988,d:.08,w:"sine",g:.11},{t:.07,f:1319,d:.22,w:"sine",g:.11,echo:.4}],
  build:[{f:131,d:.7,w:"sawtooth",g:.06,a:.08,lp:700},{f:196,d:.7,w:"sawtooth",g:.05,a:.08,lp:700},{noise:true,bp:300,q:.8,d:.25,g:.08}],
  buildDone:[{f:523,d:.14,w:"triangle",g:.1,echo:.3},{t:.09,f:659,d:.14,w:"triangle",g:.1,echo:.3},{t:.18,f:784,d:.14,w:"triangle",g:.1,echo:.3},{t:.27,f:988,d:.14,w:"triangle",g:.1,echo:.3},{t:.36,f:1175,d:.5,w:"sine",g:.1,echo:.6}],
  upgrade:[{f:300,to:900,d:.45,w:"sine",g:.1,echo:.3},{t:.35,f:1568,d:.3,w:"sine",g:.06,echo:.6}],
  error:[{f:196,to:165,d:.16,w:"square",g:.05,lp:700}]
 },
 // generative background music: slow detuned-saw pads + sparse sine arpeggio + cassette hiss and wobble.
 music:{
  day:{chords:[[53,57,60,64],[52,55,59,62],[50,53,57,60,64],[48,52,55,59]],bar:8,padLp:1500,arpEvery:[1.1,2.4],arpOct:24,gain:.13},
  night:{chords:[[45,48,52,55,59],[41,45,48,52],[38,41,45,48],[40,43,47,50]],bar:10,padLp:950,arpEvery:[1.8,3.6],arpOct:24,gain:.12},
  // V0.45.4 packing-table tune: busy but easy-going — 104 BPM, soft kick/rim, light hats, bouncy bass, 8th-note arpeggio, soft chord taps.
  work:{bpm:104,prog:[[48,52,55,59],[45,48,52,55],[41,45,48,52],[43,47,50,53]],gain:.1,kick:.32,snare:.06,hat:.025,bass:.12,arp:.035,stab:.035},
  nightHours:[19,6],wobble:{rate:.35,cents:7},hiss:.012,bass:.05
 }
};
