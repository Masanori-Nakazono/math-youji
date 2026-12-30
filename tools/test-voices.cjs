#!/usr/bin/env node
/* Deterministic regression tests for downloaded speech and playback ownership.
   No browser, network, installed voice, generated audio, or npm dependency needed.
   Run with: node tools/test-voices.cjs */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto, createHash } = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const packsSource = fs.readFileSync(path.join(ROOT, 'src/js/00-voice-packs.js'), 'utf8');
const readingSource = ['00-util.js', '00-yomi.js'].map(f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8')).join('\n');
const audioSource = fs.readFileSync(path.join(ROOT, 'src/js/01-audio.js'), 'utf8');
// one voice's files in the manifest, and their total size
const files = (...parts) => ({ files: parts, bytes: parts.reduce((n, part) => n + part.bytes, 0) });
const fixture = { voices: ['a', 'b', 'c'].map((name, i) => ({
  id: 'natural:' + name, name: '声' + name, description: 'テスト音声', ...files({ file: 'voices/' + name + '.pack', bytes: 8 }),
  clips: { 'こんにちは': [0, 2], 'いっしょにあそぼう': [2, 2], '一つ': [4, 2],
    'こんにちは。今日も一緒に、数を数えよう': [6, 2] }, index: i
})) };
const JAPANESE = { lang: 'ja-JP', name: '日本語の声', voiceURI: 'device-ja', localService: true };
const byteBuffer = (n = 8, first = 1) => { const bytes = new Uint8Array(n); for(let i = 0; i < n; i++) bytes[i] = first + i; return bytes.buffer; };
const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return { promise, resolve, reject }; };
const flush = async () => { for(let i = 0; i < 25; i++) await Promise.resolve(); };

class Response {
  constructor(data, opts = {}){ this.data = data.slice(0); this.ok = opts.ok !== false; }
  async arrayBuffer(){ return this.data.slice(0); }
  clone(){ return new Response(this.data, { ok:this.ok }); }
}

// A fetch stream whose chunks and pauses are explicitly controlled by each test.
// Aborting behaves like the browser: the pending reader rejects immediately.
function streamResponse(signal){
  const chunks=[];let waiting=null,closed=false,cancels=0;
  const abort=()=>{if(waiting){waiting.reject(new Error('aborted'));waiting=null;}};
  signal.addEventListener('abort',abort);
  const reader={
    read(){
      if(signal.aborted)return Promise.reject(new Error('aborted'));
      if(chunks.length)return Promise.resolve({done:false,value:chunks.shift()});
      if(closed)return Promise.resolve({done:true});
      waiting=deferred();return waiting.promise;
    },
    cancel(){cancels++;closed=true;signal.removeEventListener('abort',abort);if(waiting){waiting.resolve({done:true});waiting=null;}return Promise.resolve();}
  };
  return {
    response:{ok:true,body:{getReader:()=>reader}},
    write(bytes){assert.equal(closed,false);if(waiting){waiting.resolve({done:false,value:bytes});waiting=null;}else chunks.push(bytes);},
    close(){closed=true;if(waiting){waiting.resolve({done:true});waiting=null;}},
    get cancels(){return cancels;}
  };
}
function environment(options = {}){
  let now = 0, timerId = 0;
  const timers = new Map(), windowEvents = new Map(), speechEvents = new Map();
  const log = { fetch:[], decoded:[], sources:[], spoken:[], canceled:0, resumes:0, cacheReads:0, cacheWrites:0, cacheDeletes:0, events:0 };
  const cacheData = options.cacheData || new Map();
  const cache = {
    async match(url){ log.cacheReads++; if(options.cacheReadError) throw new Error('CacheStorage unavailable'); return cacheData.has(url) ? new Response(cacheData.get(url)) : undefined; },
    async put(url,response){ if(options.cacheWriteError) throw new Error('quota'); log.cacheWrites++; cacheData.set(url, await response.arrayBuffer()); },
    async delete(request){ if(options.cacheDeleteError) throw new Error('cannot delete'); log.cacheDeletes++; return cacheData.delete(typeof request==='string'?request:request.url); },
    async keys(){return [...cacheData.keys()].map(url=>({url}));}
  };
  const setTimer = (fn,delay = 0) => { const id=++timerId; timers.set(id,{fn,at:now + Number(delay)}); return id; };
  const clearTimer = id => timers.delete(id);
  async function advance(ms){
    await flush(); const until = now + ms;
    let guard = 0;
    while(true){
      const entry = [...timers].filter(([,t])=>t.at <= until).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!entry) break;
      if(++guard > 1000) throw new Error('Timer did not settle');
      const [id,timer] = entry; timers.delete(id); now=timer.at; timer.fn(); await flush();
    }
    now=until; await flush();
  }
  class AudioContext {
    constructor(){ this.state = options.audioState || 'running'; this.destination={}; this.currentTime=0; this.sampleRate=44100; }
    resume(){ log.resumes++; if(options.resumeError) return Promise.reject(new Error('gesture required')); this.state='running'; return Promise.resolve(); }
    createBuffer(channels,length,rate){ const data=new Float32Array(length); return {duration:length/rate,length,sampleRate:rate,joined:true,getChannelData:()=>data}; }
    createGain(){ return {gain:{value:1},connect(){},disconnect(){}}; }
    async decodeAudioData(data){
      log.decoded.push([...new Uint8Array(data)]);
      if(options.decodeError) throw new Error('bad codec');
      if(options.decode) return options.decode(data);
      return {duration:.4, bytes:[...new Uint8Array(data)]};
    }
    createBufferSource(){
      if(options.sourceError) throw new Error('audio context lost');
      const source={onended:null,buffer:null,started:false,stopped:false,disconnected:false,
        connect(){},disconnect(){source.disconnected=true;},
        start(){ if(options.startError) throw new Error('start failed'); source.started=true; },
        stop(){source.stopped=true;},end(){if(source.onended) source.onended();}};
      log.sources.push(source); return source;
    }
  }
  class SpeechSynthesisUtterance { constructor(text){ this.text=text; } }
  const speech = {
    voices:options.voices === undefined ? [JAPANESE] : options.voices,
    getVoices(){return this.voices;},
    addEventListener(name,fn){ if(!speechEvents.has(name)) speechEvents.set(name,new Set()); speechEvents.get(name).add(fn); },
    removeEventListener(name,fn){speechEvents.get(name)?.delete(fn);},
    speak(utterance){
      if(options.speakError) throw new Error('speech engine unavailable');
      log.spoken.push(utterance);
    },
    cancel(){log.canceled++;},
    changed(){for(const fn of speechEvents.get('voiceschanged') || []) fn();}
  };
  const window = {
    AudioContext: options.noAudio ? undefined : AudioContext,
    speechSynthesis: options.noSpeech ? undefined : speech,
    caches: options.noCache ? undefined : {open:async()=>cache},
    crypto:options.crypto ? webcrypto : undefined,
    addEventListener(name,fn){if(!windowEvents.has(name)) windowEvents.set(name,new Set()); windowEvents.get(name).add(fn);},
    dispatchEvent(event){log.events++;for(const fn of windowEvents.get(event.type)||[]) fn();}
  };
  const context = vm.createContext({window,location:{protocol:options.protocol||'https:'},document:{baseURI:'https://example.test/app/',hidden:false,addEventListener:window.addEventListener},
    URL,Response,AbortController,Event:class Event{constructor(type){this.type=type;}},
    SpeechSynthesisUtterance,speechSynthesis:window.speechSynthesis,caches:window.caches,
    crypto:window.crypto,
    setTimeout:setTimer,clearTimeout:clearTimer,
    fetch:async(url,init)=>{log.fetch.push({url,init}); return options.fetch ? options.fetch(url,init) : new Response(byteBuffer());}
  });
  vm.runInContext((options.memory ? packsSource.replace('MEMORY = 200e6', 'MEMORY = ' + options.memory) : packsSource).replace(/\/\*__VOICE_PACK_MANIFEST__\*\/\s*\{ voices: \[\] \}/, JSON.stringify(options.manifest || fixture)) + '\nglobalThis.VoicePacks = VoicePacks;', context);
  vm.runInContext(readingSource + '\nglobalThis.readings = { yomi, mathYomi, numKana, countUpKana, koKana, poKana, haiKana, hikiKana, honKana, tsuKana };', context);
  vm.runInContext(audioSource + '\nglobalThis.Sound = Sound;', context);
  const Sound=context.Sound, VoicePacks=context.VoicePacks;
  return {Sound,VoicePacks,fire:type=>window.dispatchEvent({type}),readings:context.readings,advance,log,speech,cacheData,options,
    onVoiceChange:fn=>window.addEventListener('kazu-voices-changed',fn),
    activeSources:()=>log.sources.filter(s=>s.started && !s.stopped),
    realSpoken:()=>log.spoken.filter(u=>u.text.trim()),
    endAudio:async()=>{log.sources.find(s=>s.started && !s.stopped)?.end();await flush();},
    endSpeech:async(error=false)=>{const utterance=log.spoken.findLast(u=>u.text.trim() && (u.onend || u.onerror));const fn=utterance && (error?utterance.onerror:utterance.onend); if(fn)fn();await flush();},
    timers,speechEvents};
}
const tests=[];
function test(name,fn){tests.push({name,fn});}

test('one shared download and decoded phrase reuse',async()=>{
  const held=deferred(), env=environment({fetch:()=>held.promise});
  const a=env.VoicePacks.load('natural:a'), b=env.VoicePacks.load('natural:a');
  assert.equal(a,b); await flush(); assert.equal(env.log.fetch.length,1);
  held.resolve(new Response(byteBuffer())); await a;
  env.Sound.say('こんにちは',{delay:0}); await env.advance(0); await env.endAudio();
  env.Sound.say('こんにちは',{delay:0}); await env.advance(0); await env.endAudio();
  assert.equal(env.log.decoded.length,1); assert.equal(env.log.cacheWrites,1);
});

test('cancel during download settles once and never starts late audio',async()=>{
  const held=deferred(), env=environment({fetch:()=>held.promise}); let ended=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++}); await env.advance(0);
  env.Sound.hush(); assert.equal(ended,1);
  held.resolve(new Response(byteBuffer())); await flush(); await env.advance(5000);
  assert.equal(env.activeSources().length,0);assert.equal(env.realSpoken().length,0);assert.equal(ended,1);
});

test('a newer line owns audio even if the old decode finishes last',async()=>{
  const old=deferred(), env=environment({decode:data=>new Uint8Array(data)[0]===1 ? old.promise : Promise.resolve({duration:.4})});
  let oldEnded=0, newEnded=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>oldEnded++});await env.advance(0);
  env.Sound.say('一つ',{delay:0,onend:()=>newEnded++});await env.advance(0);
  assert.equal(oldEnded,1);assert.equal(env.activeSources().length,1);
  old.resolve({duration:.4});await flush();assert.equal(env.log.sources.length,1);
  await env.endAudio();assert.equal(newEnded,1);
});

test('slow normal download falls back once, without replaying after completion',async()=>{
  const held=deferred(), env=environment({fetch:()=>held.promise});let ended=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++});await env.advance(1800);
  assert.equal(env.realSpoken().length,1);
  held.resolve(new Response(byteBuffer()));await flush();assert.equal(env.log.sources.length,0);
  await env.endSpeech();assert.equal(ended,1);assert.equal(env.Sound.voiceStatus.state,'fallback');
});

test('downloaded pack works offline in a fresh session',async()=>{
  const first=environment();await first.VoicePacks.load('natural:a');
  const offline=environment({cacheData:first.cacheData,fetch:()=>{throw new Error('offline');}});
  offline.Sound.say('こんにちは',{delay:0});await offline.advance(0);
  assert.equal(offline.log.fetch.length,0);assert.equal(offline.activeSources().length,1);
  await offline.endAudio();assert.equal(offline.Sound.voiceStatus.state,'ready');
});

test('corrupt cached data is replaced and invalid network data is rejected',async()=>{
  const url='https://example.test/app/voices/a.pack';
  const env=environment({cacheData:new Map([[url,byteBuffer(2)]])});
  assert.ok(await env.VoicePacks.load('natural:a'));assert.equal(env.log.cacheDeletes,1);assert.equal(env.log.fetch.length,1);
  const bad=environment({fetch:async()=>new Response(byteBuffer(3))});
  assert.equal(await bad.VoicePacks.load('natural:a'),null);assert.equal(bad.VoicePacks.status('natural:a').state,'error');
  assert.equal(bad.cacheData.size,0);
});

test('cache quota failure preserves playback and reports online-only storage',async()=>{
  const env=environment({cacheWriteError:true});
  assert.ok(await env.VoicePacks.load('natural:a'));
  assert.match(env.VoicePacks.status('natural:a').text,/保存できなかった/);
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);assert.equal(env.activeSources().length,1);await env.endAudio();
});

test('failed downloads do not retry on every count; explicit preview retries',async()=>{
  let online=false;const env=environment({fetch:async()=>{if(!online)throw new Error('offline');return new Response(byteBuffer());}});
  assert.equal(await env.VoicePacks.load('natural:a'),null);
  await env.VoicePacks.load('natural:a');await env.VoicePacks.load('natural:a');assert.equal(env.log.fetch.length,1);
  online=true;env.Sound.preview({});await env.advance(60);
  assert.equal(env.log.fetch.length,2);assert.equal(env.activeSources().length,1);await env.endAudio();
});

test('preview works while narration and sound effects are disabled',async()=>{
  const env=environment();env.Sound.voiceOn=false;env.Sound.sfxOn=false;let ended=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++});await env.advance(0);assert.equal(ended,1);assert.equal(env.log.sources.length,0);
  env.Sound.preview({onend:()=>ended++});await env.advance(60);assert.equal(env.activeSources().length,1);
  await env.endAudio();assert.equal(ended,2);assert.equal(env.Sound.voiceOn,false);assert.equal(env.Sound.sfxOn,false);
});

test('missing saved device preference is retained until its voice arrives',async()=>{
  const env=environment();env.Sound.voiceId='later-ja';
  assert.equal(env.Sound.voicePreference,'later-ja');assert.equal(env.Sound.voiceId,'device-ja');assert.equal(env.Sound.voiceStatus.state,'fallback');
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);assert.equal(env.realSpoken()[0].voice.voiceURI,'device-ja');await env.endSpeech();
  env.speech.voices.push({...JAPANESE,name:'あとから読み込んだ声',voiceURI:'later-ja'});env.speech.changed();
  assert.equal(env.Sound.voicePreference,'later-ja');assert.equal(env.Sound.voiceId,'later-ja');
});

test('unrecorded sentences fall back individually and preserve order',async()=>{
  const env=environment();let ended=0;
  env.Sound.say('こんにちは。未収録のなまえ！一つ。',{delay:0,onend:()=>ended++});await env.advance(0);
  assert.equal(env.activeSources().length,1);assert.equal(env.realSpoken().length,0);await env.endAudio();
  assert.equal(env.realSpoken()[0].text,'未収録のなまえ！');await env.endSpeech();
  assert.equal(env.activeSources().length,1);await env.endAudio();assert.equal(ended,1);assert.equal(env.Sound.voiceStatus.state,'fallback');
});

test('decode failures use the device voice and settle exactly once',async()=>{
  const env=environment({decodeError:true});let ended=0,errors=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++,onerror:()=>errors++});await env.advance(0);
  assert.equal(env.realSpoken().length,1);await env.endSpeech();await env.advance(5000);
  assert.equal(ended,1);assert.equal(errors,0);assert.equal(env.Sound.voiceStatus.state,'fallback');
});

test('async device error calls onerror and onend once; stale events cannot repeat',async()=>{
  const env=environment();env.Sound.voiceId='device:auto';let ended=0,errors=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++,onerror:()=>errors++});await env.advance(0);
  const old=env.realSpoken()[0].onerror;await env.endSpeech(true);old();env.Sound.hush();await env.advance(5000);
  assert.equal(errors,1);assert.equal(ended,1);assert.equal(env.Sound.voiceStatus.state,'error');
});

test('speech engine watchdog cannot strand a question or callback',async()=>{
  const env=environment();env.Sound.voiceId='device:auto';let ended=0,errors=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++,onerror:()=>errors++});await env.advance(5000);
  assert.equal(ended,1);assert.equal(errors,1);assert.ok(env.log.canceled>0);
});

test('switching voices cancels current playback, and old onended stays harmless',async()=>{
  const env=environment();let ended=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++});await env.advance(0);
  const source=env.activeSources()[0], stale=source.onended;env.Sound.voiceId='natural:b';
  assert.equal(ended,1);assert.ok(source.stopped);assert.ok(source.disconnected);stale();await flush();assert.equal(ended,1);
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);assert.equal(env.activeSources().length,1);await env.endAudio();
});

test('file URLs use device voices without downloading natural packs',async()=>{
  const env=environment({protocol:'file:'});assert.equal(env.Sound.voiceId,'device-ja');
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);assert.equal(env.log.fetch.length,0);assert.equal(env.realSpoken().length,1);await env.endSpeech();
  env.Sound.voiceId='natural:a';env.Sound.preview({});await env.advance(60);
  assert.equal(env.log.fetch.length,0);assert.equal(env.realSpoken().length,2);await env.endSpeech();assert.equal(env.Sound.voiceStatus.state,'fallback');
});

test('device voice probing waits for late voices and removes its listener',async()=>{
  const env=environment({voices:[]});env.Sound.voiceId='device:auto';
  let result;env.Sound.probeVoice(1200).then(v=>result=v);await env.advance(400);assert.equal(result,undefined);
  env.speech.voices.push(JAPANESE);env.speech.changed();await flush();assert.equal(result,true);
  assert.equal(env.speechEvents.get('voiceschanged').size,1);await env.advance(1200);assert.equal(result,true);
});

test('cache-read rejection still allows a network download',async()=>{
  const env=environment({cacheReadError:true});
  assert.ok(await env.VoicePacks.load('natural:a'));assert.equal(env.log.fetch.length,1);
});

test('audio construction failure falls back without silently claiming success',async()=>{
  const env=environment({sourceError:true});let ended=0,errors=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>ended++,onerror:()=>errors++});await env.advance(0);
  assert.equal(env.realSpoken().length,1);await env.endSpeech();assert.equal(ended,1);assert.equal(errors,0);assert.equal(env.Sound.voiceStatus.state,'fallback');
});

test('only two compressed packs remain in memory; evicted packs use browser cache',async()=>{
  const env=environment();
  for(const id of ['natural:a','natural:b','natural:c']) await env.VoicePacks.load(id);
  assert.equal(env.log.fetch.length,3);const reads=env.log.cacheReads;
  await env.VoicePacks.load('natural:b');assert.equal(env.log.cacheReads,reads);
  await env.VoicePacks.load('natural:a');assert.equal(env.log.cacheReads,reads+1);assert.equal(env.log.fetch.length,3);
});

test('two voices too big to hold together do not stay in memory together',async()=>{
  // the size the manifest gives is what counts; the files here are only a few bytes
  const manifest={voices:fixture.voices.map(v=>({...v}))};
  const env=environment({manifest});
  await env.VoicePacks.load('natural:a');
  env.VoicePacks.get('natural:b').bytes=150e6;env.VoicePacks.get('natural:a').bytes=150e6;
  await env.VoicePacks.load('natural:b');const reads=env.log.cacheReads;
  await env.VoicePacks.load('natural:b');assert.equal(env.log.cacheReads,reads);
  await env.VoicePacks.load('natural:a');assert.equal(env.log.cacheReads,reads+1);assert.equal(env.log.fetch.length,2);
});

test('decoded cache evicts older phrases and retains a recently used phrase',async()=>{
  const line=i=>'文'+String.fromCharCode(97+i);
  const manifest={voices:[{...fixture.voices[0],...files({file:'voices/a.pack',bytes:40}),
    clips:Object.fromEntries(Array.from({length:20},(_,i)=>[line(i),[i*2,2]]))}]};
  const env=environment({manifest,fetch:async()=>new Response(byteBuffer(40))});
  const play=async text=>{env.Sound.say(text,{delay:0});await env.advance(0);await env.endAudio();};
  for(let i=0;i<18;i++) await play(line(i));
  await play(line(0));assert.equal(env.log.decoded.length,18);
  await play(line(18));await play(line(19));assert.equal(env.log.decoded.length,20);
  await play(line(0));assert.equal(env.log.decoded.length,20);
  await play(line(1));assert.equal(env.log.decoded.length,21);
});

test('checksum detects same-length corruption before any audio is cached',async()=>{
  const sha256=createHash('sha256').update(Buffer.from(byteBuffer())).digest('hex');
  const manifest={voices:[{...fixture.voices[0],...files({file:'voices/a.pack',bytes:8,sha256})}]};
  const bad=environment({manifest,crypto:true,fetch:async()=>new Response(byteBuffer(8,9))});
  assert.equal(await bad.VoicePacks.load('natural:a'),null);assert.equal(bad.cacheData.size,0);assert.equal(bad.VoicePacks.status('natural:a').state,'error');
  const good=environment({manifest,crypto:true});assert.ok(await good.VoicePacks.load('natural:a'));assert.equal(good.log.cacheWrites,1);
});

test('invalid clip ranges fall back without attempting native audio decoding',async()=>{
  const manifest={voices:[{...fixture.voices[0],clips:{'こんにちは':[7,4]}}]};
  const env=environment({manifest});env.Sound.say('こんにちは',{delay:0});await env.advance(0);
  assert.equal(env.log.decoded.length,0);assert.equal(env.realSpoken().length,1);await env.endSpeech();
});

test('a stalled download aborts and preview settles through the device fallback',async()=>{
  const env=environment({fetch:(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted'))))});
  let ended=0;env.Sound.preview({onend:()=>ended++});await env.advance(45000);
  assert.equal(env.log.fetch[0].init.signal.aborted,true);assert.equal(env.realSpoken().length,1);
  await env.endSpeech();assert.equal(ended,1);await env.advance(5000);assert.equal(ended,1);
});

test('canceling a delayed line prevents both downloads and playback',async()=>{
  const env=environment();let ended=0;
  env.Sound.say('こんにちは',{delay:900,onend:()=>ended++});env.Sound.hush();await env.advance(10000);
  assert.equal(ended,1);assert.equal(env.log.fetch.length,0);assert.equal(env.log.sources.length,0);assert.equal(env.realSpoken().length,0);
});

test('when both speech paths are unavailable, callbacks finish and expose failure',async()=>{
  const env=environment({noSpeech:true,fetch:async()=>{throw new Error('offline');}});let ended=0,errors=0;
  env.Sound.preview({onend:()=>ended++,onerror:()=>errors++});await env.advance(60);
  assert.equal(ended,1);assert.equal(errors,1);assert.equal(env.Sound.voiceStatus.state,'error');assert.equal(env.Sound.hasVoice,false);
});

test('suspended audio and failed starts use the available device voice',async()=>{
  for(const options of [{audioState:'suspended',resumeError:true},{startError:true}]){
    const env=environment(options);let ended=0;env.Sound.preview({onend:()=>ended++});await env.advance(60);
    assert.equal(env.realSpoken().length,1);await env.endSpeech();assert.equal(ended,1);assert.equal(env.Sound.voiceStatus.state,'fallback');
  }
});

test('normal narration resumes suspended or interrupted audio even with effects off',async()=>{
  for(const audioState of ['suspended','interrupted']){
    const env=environment({audioState});env.Sound.sfxOn=false;let ended=0;
    env.Sound.say('こんにちは',{delay:0,onend:()=>ended++});await env.advance(0);
    assert.equal(env.log.resumes,1);assert.equal(env.activeSources().length,1);assert.equal(env.realSpoken().length,0);
    await env.endAudio();assert.equal(ended,1);assert.equal(env.Sound.sfxOn,false);
  }
});

test('a late error loading the previous voice does not change current voice status',async()=>{
  const old=deferred();const env=environment({fetch:url=>url.endsWith('/a.pack')?old.promise:Promise.resolve(new Response(byteBuffer()))});
  const previous=env.Sound.prepareVoice();await flush();env.Sound.voiceId='natural:b';await env.Sound.prepareVoice();
  assert.equal(env.Sound.voiceStatus.state,'ready');old.reject(new Error('offline'));await previous;
  assert.equal(env.Sound.voicePreference,'natural:b');assert.equal(env.Sound.voiceStatus.state,'ready');
});

test('deleting corrupt cached data can fail without blocking healthy network audio',async()=>{
  const env=environment({cacheData:new Map([['https://example.test/app/voices/a.pack',byteBuffer(2)]]),cacheDeleteError:true});
  assert.ok(await env.VoicePacks.load('natural:a'));assert.equal(env.log.fetch.length,1);
});

test('streamed downloads report chunk progress and cache complete bytes only',async()=>{
  let stream;const env=environment({fetch:async(url,{signal})=>(stream=streamResponse(signal)).response});
  const progress=[];env.onVoiceChange(()=>progress.push(env.VoicePacks.status('natural:a').text));
  const loaded=env.VoicePacks.load('natural:a');await flush();
  for(let i=0;i<4;i++){
    stream.write(Uint8Array.from([i*2+1,i*2+2]));await flush();
    assert.match(env.VoicePacks.status('natural:a').text,new RegExp((i+1)*25+'%'));
    assert.equal(env.log.cacheWrites,0);
  }
  stream.close();const [{data:bytes}]=await loaded;
  assert.deepEqual([...new Uint8Array(bytes)],[1,2,3,4,5,6,7,8]);
  assert.equal(progress.filter(text=>text.includes('%')).length,4);
  assert.equal(env.VoicePacks.status('natural:a').state,'ready');assert.equal(env.log.cacheWrites,1);
  assert.equal(stream.cancels,1);assert.equal(env.timers.size,0);
});

test('a continuously progressing download may take longer than 45 seconds',async()=>{
  let stream;const env=environment({fetch:async(url,{signal})=>(stream=streamResponse(signal)).response});
  const loaded=env.VoicePacks.load('natural:a');await flush();
  for(let i=0;i<4;i++){
    await env.advance(40000);assert.equal(env.log.fetch[0].init.signal.aborted,false);
    stream.write(Uint8Array.from([i*2+1,i*2+2]));await flush();
  }
  stream.close();assert.ok(await loaded);assert.equal(env.log.cacheWrites,1);assert.equal(env.timers.size,0);
});

test('a stream aborts after 45 seconds without a new chunk',async()=>{
  let stream;const env=environment({fetch:async(url,{signal})=>(stream=streamResponse(signal)).response});
  const loaded=env.VoicePacks.load('natural:a');await flush();
  stream.write(Uint8Array.from([1,2]));await flush();
  await env.advance(44999);assert.equal(env.log.fetch[0].init.signal.aborted,false);
  await env.advance(1);assert.equal(env.log.fetch[0].init.signal.aborted,true);assert.equal(await loaded,null);
  assert.equal(env.VoicePacks.status('natural:a').state,'error');assert.equal(env.log.cacheWrites,0);
  assert.equal(stream.cancels,1);assert.equal(env.timers.size,0);
});

test('the five-minute overall deadline bounds an endlessly progressing stream',async()=>{
  let stream;const manifest={voices:[{...fixture.voices[0],...files({file:'voices/a.pack',bytes:16})}]};
  const env=environment({manifest,fetch:async(url,{signal})=>(stream=streamResponse(signal)).response});
  const loaded=env.VoicePacks.load('natural:a');await flush();
  for(let i=0;i<7;i++){
    await env.advance(40000);stream.write(Uint8Array.from([i+1]));await flush();
    assert.equal(env.log.fetch[0].init.signal.aborted,false);
  }
  await env.advance(20000);assert.equal(env.log.fetch[0].init.signal.aborted,true);assert.equal(await loaded,null);
  assert.equal(env.log.cacheWrites,0);assert.equal(stream.cancels,1);assert.equal(env.timers.size,0);
});

test('the five minutes start again with each file of a voice',async()=>{
  const manifest={voices:[{...fixture.voices[0],id:'nemo-a',...files({file:'voices/nemo-a-1.bin',bytes:8},{file:'voices/nemo-a-2.bin',bytes:8})}]};
  const streams=[];const env=environment({manifest,fetch:async(url,{signal})=>{const s=streamResponse(signal);streams.push(s);return s.response;}});
  const loaded=env.VoicePacks.load('nemo-a');await flush();
  for(let f=0;f<2;f++){
    for(let i=0;i<8;i++){
      if(i)await env.advance(30000);
      assert.equal(env.log.fetch[0].init.signal.aborted,false);
      streams[f].write(Uint8Array.from([i]));await flush();
    }
    streams[f].close();await flush();
  }
  assert.ok(await loaded);assert.equal(env.VoicePacks.status('nemo-a').state,'ready');assert.equal(env.timers.size,0);
});

test('oversized and truncated streams never enter persistent audio storage',async()=>{
  for(const length of [9,3]){
    let stream;const env=environment({fetch:async(url,{signal})=>(stream=streamResponse(signal)).response});
    const loaded=env.VoicePacks.load('natural:a');await flush();
    stream.write(new Uint8Array(length));await flush();if(length<8)stream.close();
    assert.equal(await loaded,null);assert.equal(env.VoicePacks.status('natural:a').state,'error');
    assert.equal(env.log.cacheWrites,0);assert.equal(stream.cancels,1);assert.equal(env.timers.size,0);
  }
});

test('successful replacement prunes only obsolete versions of the same voice',async()=>{
  const prefix='https://example.test/app/voices/';
  const manifest={voices:[{...fixture.voices[0],id:'nemo-a',...files({file:'voices/nemo-a-new.bin',bytes:8})}]};
  const entries=[prefix+'nemo-a-old.bin',prefix+'nemo-b-old.bin',prefix+'unrelated.bin',
    'https://example.test/another-app/voices/nemo-a-old.bin'];
  const env=environment({manifest,cacheData:new Map(entries.map(url=>[url,byteBuffer()]))});
  assert.ok(await env.VoicePacks.load('nemo-a'));
  assert.equal(env.cacheData.has(entries[0]),false);
  assert.equal(env.cacheData.has(entries[1]),true);assert.equal(env.cacheData.has(entries[2]),true);
  assert.equal(env.cacheData.has(entries[3]),true);
  assert.equal(env.cacheData.has(prefix+'nemo-a-new.bin'),true);assert.equal(env.log.cacheDeletes,1);
  const full=environment({manifest,cacheWriteError:true,cacheData:new Map([[entries[0],byteBuffer()]])});
  assert.ok(await full.VoicePacks.load('nemo-a'));assert.equal(full.cacheData.has(entries[0]),true);assert.equal(full.log.cacheDeletes,0);
});

// A voice in two files of 4 bytes. Offsets run on: 一つ is the first recording of the second.
const PART='https://example.test/app/voices/nemo-a-';
const split={voices:[{...fixture.voices[0],id:'nemo-a',
  ...files({file:'voices/nemo-a-1.bin',bytes:4},{file:'voices/nemo-a-2.bin',bytes:4})}]};
const partBytes=url=>byteBuffer(4,url.endsWith('-1.bin')?1:5);

test('a voice in several files is one download, and each line comes from its own file',async()=>{
  const env=environment({manifest:split,fetch:async url=>new Response(partBytes(url))});
  assert.equal(env.VoicePacks.voices[0].bytes,8);
  assert.ok(await env.VoicePacks.load('nemo-a'));
  assert.deepEqual(env.log.fetch.map(f=>f.url),[PART+'1.bin',PART+'2.bin']);assert.equal(env.cacheData.size,2);
  for(const line of ['こんにちは','いっしょにあそぼう','一つ']){env.Sound.say(line,{delay:0});await env.advance(0);await env.endAudio();}
  assert.deepEqual(env.log.decoded,[[1,2],[3,4],[5,6]]);
  const offline=environment({manifest:split,cacheData:env.cacheData,fetch:()=>{throw new Error('offline');}});
  offline.Sound.say('一つ',{delay:0});await offline.advance(0);
  assert.deepEqual(offline.log.decoded,[[5,6]]);assert.equal(offline.log.fetch.length,0);
  assert.match(offline.VoicePacks.status('nemo-a').text,/オフラインでも使えます/);assert.equal(offline.timers.size,1);
});

test('progress over several files is one percentage that never goes back',async()=>{
  const streams=[];const env=environment({manifest:split,fetch:async(url,{signal})=>{const s=streamResponse(signal);streams.push(s);return s.response;}});
  const seen=[];env.onVoiceChange(()=>{const m=/(\d+)%/.exec(env.VoicePacks.status('nemo-a').text);if(m)seen.push(+m[1]);});
  const loaded=env.VoicePacks.load('nemo-a');await flush();
  for(let i=0;i<2;i++){
    streams[i].write(Uint8Array.from([1,2]));await flush();streams[i].write(Uint8Array.from([3,4]));await flush();
    assert.equal(env.VoicePacks.status('nemo-a').state,'loading');
    streams[i].close();await flush();
  }
  assert.ok(await loaded);assert.deepEqual(seen,[25,50,75,100]);assert.equal(env.timers.size,0);
});

test('when a later file fails, retrying fetches only the rest and the old version stays until then',async()=>{
  let online=false;const old=PART+'old.bin';
  const env=environment({manifest:split,cacheData:new Map([[old,byteBuffer()]]),fetch:async url=>{
    if(url.endsWith('-2.bin')&&!online)throw new Error('offline');return new Response(partBytes(url));}});
  assert.equal(await env.VoicePacks.load('nemo-a'),null);
  assert.equal(env.VoicePacks.status('nemo-a').state,'error');
  assert.deepEqual([...env.cacheData.keys()],[old,PART+'1.bin']);
  online=true;assert.ok(await env.VoicePacks.load('nemo-a',true));
  assert.deepEqual(env.log.fetch.map(f=>f.url.slice(-5)),['1.bin','2.bin','2.bin']);
  assert.deepEqual([...env.cacheData.keys()],[PART+'1.bin',PART+'2.bin']);
  assert.equal(env.VoicePacks.status('nemo-a').state,'ready');
});

test('one damaged file is fetched again by itself; one that cannot be kept is not called offline-ready',async()=>{
  const cacheData=new Map([[PART+'1.bin',byteBuffer(4)],[PART+'2.bin',byteBuffer(3)]]);
  const env=environment({manifest:split,cacheData,fetch:async url=>new Response(partBytes(url))});
  assert.ok(await env.VoicePacks.load('nemo-a'));assert.deepEqual(env.log.fetch.map(f=>f.url),[PART+'2.bin']);
  const full=environment({manifest:split,cacheWriteError:true,cacheData:new Map([[PART+'1.bin',byteBuffer(4)],[PART+'old.bin',byteBuffer()]]),
    fetch:async url=>new Response(partBytes(url))});
  assert.ok(await full.VoicePacks.load('nemo-a'));
  assert.match(full.VoicePacks.status('nemo-a').text,/保存できなかった/);assert.equal(full.cacheData.has(PART+'old.bin'),true);
});

const heard=async(env,line)=>{env.Sound.say(line,{delay:0});await env.advance(0);await env.advance(0);await env.endAudio();};
test('of a voice too big for memory only some files stay, and the rest are read again without the network',async()=>{
  const env=environment({manifest:split,memory:4,fetch:async url=>new Response(partBytes(url))});
  const files=await env.VoicePacks.load('nemo-a'), held=()=>[...files].map(f=>!!f.data);
  assert.deepEqual(held(),[true,false]);assert.equal(env.log.fetch.length,2);
  await heard(env,'こんにちは');const reads=env.log.cacheReads;
  await heard(env,'一つ');assert.deepEqual(held(),[false,true]);assert.equal(env.log.cacheReads,reads+1);
  await heard(env,'いっしょにあそぼう');assert.deepEqual(held(),[true,false]);
  assert.deepEqual(env.log.decoded,[[1,2],[5,6],[3,4]]);
  assert.equal(env.log.fetch.length,2);assert.equal(env.realSpoken().length,0);
});

test('a file that could not be kept stays in memory whatever its size',async()=>{
  const env=environment({manifest:split,memory:4,cacheWriteError:true,fetch:async url=>new Response(partBytes(url))});
  const files=await env.VoicePacks.load('nemo-a');assert.ok(files.every(f=>f.data));
  await heard(env,'一つ');await heard(env,'こんにちは');
  assert.deepEqual(env.log.decoded,[[5,6],[1,2]]);assert.equal(env.log.fetch.length,2);
});

test('a file the device has dropped is fetched again; with no network the device voice reads',async()=>{
  let online=true;
  const env=environment({manifest:split,memory:4,fetch:async url=>{if(!online)throw new Error('offline');return new Response(partBytes(url));}});
  await env.VoicePacks.load('nemo-a');env.cacheData.delete(PART+'2.bin');
  await heard(env,'一つ');assert.deepEqual(env.log.decoded,[[5,6]]);assert.equal(env.log.fetch.length,3);
  await heard(env,'こんにちは');env.cacheData.clear();online=false;
  const files=await env.VoicePacks.load('nemo-a');files.forEach(f=>{f.data=null;});
  env.Sound.say('いっしょにあそぼう',{delay:0});await env.advance(0);await env.advance(0);
  assert.equal(env.realSpoken().length,1);await env.endSpeech();
});

test('with one file missing, the lines of the others are still heard and only its own go to the device',async()=>{
  let online=false;const cacheData=new Map([[PART+'1.bin',byteBuffer(4)]]);
  const env=environment({manifest:split,cacheData,fetch:async url=>{if(!online)throw new Error('offline');return new Response(partBytes(url));}});
  for(const line of ['こんにちは','いっしょにあそぼう'])await heard(env,line);
  assert.deepEqual(env.log.decoded,[[1,2],[3,4]]);assert.equal(env.realSpoken().length,0);
  assert.equal(env.Sound.hasVoice,true);assert.match(env.VoicePacks.status('nemo-a').text,/その文だけ端末の声/);
  env.Sound.say('一つ',{delay:0});await env.advance(0);          // at once, not after 1.8 seconds
  assert.equal(env.realSpoken().length,1);await env.endSpeech();
  assert.equal(env.log.fetch.length,1,'a failed file was asked for again by a line');
  online=true;env.fire('online');await flush();
  assert.equal(env.VoicePacks.status('nemo-a').state,'ready');
  await heard(env,'一つ');assert.deepEqual(env.log.decoded.at(-1),[5,6]);assert.equal(env.realSpoken().length,1);
  assert.deepEqual(env.log.fetch.map(f=>f.url.slice(-5)),['2.bin','2.bin']);
});

test('coming back to the app tries a failed voice again, and leaves a good one alone',async()=>{
  let online=false;const env=environment({manifest:split,fetch:async url=>{if(!online)throw new Error('offline');return new Response(partBytes(url));}});
  assert.equal(await env.VoicePacks.load('nemo-a'),null);online=true;
  env.fire('visibilitychange');await flush();await flush();await flush();assert.equal(env.VoicePacks.status('nemo-a').state,'ready');
  const n=env.log.fetch.length;env.fire('visibilitychange');env.fire('online');await flush();assert.equal(env.log.fetch.length,n);
});

test('on a slow line only the first sentence waits; what is here is read at once',async()=>{
  const held=deferred(), env=environment({manifest:split,cacheData:new Map([[PART+'1.bin',byteBuffer(4)]]),fetch:()=>held.promise});
  env.Sound.say('一つ',{delay:0});await env.advance(1799);assert.equal(env.realSpoken().length,0);
  await env.advance(1);assert.equal(env.realSpoken().length,1);await env.endSpeech();
  env.Sound.say('一つ',{delay:0});await env.advance(0);assert.equal(env.realSpoken().length,2);await env.endSpeech();
  await heard(env,'こんにちは');assert.deepEqual(env.log.decoded,[[1,2]]);
  held.resolve(new Response(partBytes(PART+'2.bin')));await flush();
  await heard(env,'一つ');assert.deepEqual(env.log.decoded.at(-1),[5,6]);assert.equal(env.realSpoken().length,2);
});

test('a recording said to lie across two files is refused, not half played',async()=>{
  const env=environment({manifest:{voices:[{...split.voices[0],clips:{'こんにちは':[3,2]}}]},fetch:async url=>new Response(partBytes(url))});
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);
  assert.equal(env.log.decoded.length,0);assert.equal(env.realSpoken().length,1);await env.endSpeech();
});

test('every shipped voice file stays far below the 100 MiB GitHub accepts',()=>{
  const dir=path.join(ROOT,'src/voices'), manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  const named=manifest.voices.flatMap(v=>v.files.map(part=>path.basename(part.file))).sort();
  assert.deepEqual(fs.readdirSync(dir).filter(f=>f.endsWith('.bin')).sort(),named,'src/voices has files the manifest does not name');
  for(const f of fs.readdirSync(dir)) assert.ok(fs.statSync(path.join(dir,f)).size<=60*1048576,f);
});

test('afterSpeech is immediate when narration is already idle or muted',async()=>{
  const env=environment();let ready=0;env.Sound.afterSpeech(()=>ready++);assert.equal(ready,1);
  env.Sound.voiceOn=false;env.Sound.say('こんにちは');env.Sound.afterSpeech(()=>ready++);assert.equal(ready,2);
});

test('afterSpeech waits for delayed speech and for a replacement line',async()=>{
  const env=environment();let ready=0;
  env.Sound.say('こんにちは',{delay:300});env.Sound.afterSpeech(()=>ready++);
  await env.advance(299);assert.equal(ready,0);
  env.Sound.say('一つ',{delay:100});await env.advance(100);assert.equal(ready,0);
  assert.equal(env.activeSources().length,1);await env.endAudio();assert.equal(ready,1);
  env.Sound.hush();await flush();assert.equal(ready,1);
});

test('afterSpeech survives cancel-and-replace in one stack and settles on plain cancel',async()=>{
  const held=deferred(),env=environment({fetch:()=>held.promise});let ready=0;
  env.Sound.say('こんにちは',{delay:0});await env.advance(0);env.Sound.afterSpeech(()=>ready++);
  env.Sound.hush();env.Sound.say('一つ',{delay:0});await env.advance(0);assert.equal(ready,0);
  env.Sound.hush();await flush();assert.equal(ready,1);
  held.resolve(new Response(byteBuffer()));await flush();assert.equal(ready,1);assert.equal(env.activeSources().length,0);
});

test('afterSpeech subscriptions can be canceled before silence',async()=>{
  const env=environment();let ready=0;
  env.Sound.say('こんにちは',{delay:0});const cancel=env.Sound.afterSpeech(()=>ready++);
  cancel();cancel();await env.advance(0);await env.endAudio();assert.equal(ready,0);
});

test('afterSpeech waits when the speech completion callback starts another line',async()=>{
  const env=environment();let ready=0;
  env.Sound.say('こんにちは',{delay:0,onend:()=>env.Sound.say('一つ',{delay:0})});env.Sound.afterSpeech(()=>ready++);
  await env.advance(0);await env.endAudio();assert.equal(ready,0);await env.advance(0);assert.equal(env.activeSources().length,1);
  await env.endAudio();assert.equal(ready,1);
});

test('one idle callback starting narration postpones the remaining idle callbacks',async()=>{
  const env=environment();let advanced=0;
  env.Sound.say('こんにちは',{delay:0});
  env.Sound.afterSpeech(()=>env.Sound.say('一つ',{delay:0}));
  env.Sound.afterSpeech(()=>advanced++);
  await env.advance(0);await env.endAudio();assert.equal(advanced,0);
  await env.advance(0);assert.equal(env.activeSources().length,1);await env.endAudio();assert.equal(advanced,1);
});

test('unsubscribing a later idle callback during dispatch prevents it from running',async()=>{
  const env=environment();let advanced=0,cancel;
  env.Sound.say('こんにちは',{delay:0});env.Sound.afterSpeech(()=>cancel());cancel=env.Sound.afterSpeech(()=>advanced++);
  await env.advance(0);await env.endAudio();assert.equal(advanced,0);
});

test('the device voice is handed readings it cannot get wrong',async()=>{
  const {yomi}=environment().readings;
  // each of these was heard wrong on Kyoko or Eddy before it was respelled
  for(const [line,said] of [
    ['木の実に、着いたね！','きのみに、着いたね！'],
    ['トンネルを、通ってみよう。','トンネルを、とおってみよう。'],
    ['全部塗れたね！','全部ぬれたね！'],
    ['宝箱を開けたよ！','宝箱をあけたよ！'],
    ['余っている分だけ、足そう。','余っている分だけ、たそう。'],
    ['ここは、二つの間だよ。','ここは、二つのあいだだよ。'],
    ['いくつ分の長さかな。','いくつぶんの長さかな。'],
    ['大きな三角が、できた！','大きなさんかくが、できた！'],
    ['線を、全部描いたよ。','線を、全部かいたよ。'],
    ['いぬとおはなを、ペアに','いぬとお花を、ペアに'],
    ['金のシール','きんのシール'],
    ['何匹、おうちに帰る？','なんびき、おうちに帰る？'],
    ['数の並びで、後に出てくる','数の並びで、あとに出てくる'],
    ['かずぴょんは、ごだと思うって。','かずぴょんわ、ごだと思うって。'],
    ['ます、はちこ。','ます、ハチこ。'],
    ['答えは、しちじはんだよ。','答えは、七時半だよ。'],
    ['7がつ10にち','しちがつとおか'],
    ['10このおかしを2にんでわけよう。','じゅっこのおかしをふたりでわけよう。'],
    ['じゅうには、ごより、大きいね。','じゅうにわ、ごより、大きいね。'],
    ['5 は 4 と 1','5わ4と1'],
    ['水筒の水は、コップ、なんばいぶんかな？','すいとうの水は、コップ、なんばいぶんかな？'],
  ]) assert.equal(yomi(line),said);
  // neighbours that only look like the words above
  for(const line of ['丸いところ','同じ数にするには、','おはなし','一番多いのは、どれ？','靴下に、一つずつ','最後に言った数字','かずぴょんの間違いを、さんこ','自分で、十分だよ','半分に分けよう','今日の問題数に','足りないね','足あとのマス','これはちがうよ','100こ'])
    assert.equal(yomi(line),line);
});

test('only the device voice is respelled; a recording is still found by its kanji line',async()=>{
  const env=environment();env.Sound.voiceId='device-ja';
  env.Sound.say('木の実に、着いたね！じゅっぽだよ。',{delay:0});await env.advance(0);
  assert.deepEqual(env.realSpoken().map(u=>u.text),['きのみに、着いたね！じゅっぽだよ。']);
});

test('counters change their sound with the number, past ten as well',async()=>{
  const {koKana,poKana,haiKana,hikiKana,honKana,tsuKana}=environment().readings;
  assert.deepEqual([1,3,6,8,10,11,16,20].map(poKana),['いっぽ','さんぽ','ろっぽ','はっぽ','じゅっぽ','じゅういっぽ','じゅうろっぽ','にじゅっぽ']);
  assert.deepEqual([6,10,12,18,20].map(koKana),['ろっこ','じゅっこ','じゅうにこ','じゅうはっこ','にじゅっこ']);
  assert.deepEqual([1,3,6,10].map(haiKana),['いっぱい','さんばい','ろっぱい','じゅっぱい']);
  assert.equal(hikiKana(13),'じゅうさんびき');assert.equal(honKana(10),'じゅっぽん');
  assert.equal(tsuKana(4),'よっつ');assert.equal(tsuKana(11),'じゅういっこ');
});

test('sums and a bare 0 are said as 算数 lessons say them, in every voice',()=>{
  const {mathYomi}=environment().readings;
  const said={
    '2 ＋ 3 ＝ 5。':'に、たす、さんは、ご。',
    '答えは、5−1だよ':null,
    '1〜5':'1から5',
    '８・９・０':null,
    '10こ':'じゅっこ','6ぽん':'ろっぽん','2にん':'ふたり','3こたえ':'3こたえ','12がつ1にち':'じゅうにがつついたち',
  };
  for(const [text,want] of Object.entries(said)) if(want) assert.equal(mathYomi(text).replace(/、/g,''),want.replace(/、/g,''),text);
  assert.ok(!/[−・0-9]/.test(mathYomi('5−1')),mathYomi('5−1'));
  assert.ok(/ひく/.test(mathYomi('答えは、5−1だよ')));
  assert.ok(/れい/.test(mathYomi('0は、ないこと'))&&!/ゼロ/.test(mathYomi('0は、ないこと')));
  assert.ok(!/プラス|イコール|マイナス/.test(mathYomi('＋と−と＝')));
});

test('0 is れい, 4・7・9 change only while counting up, and nothing of something is ゼロ',()=>{
  const {numKana,countUpKana,koKana,hikiKana}=environment().readings;
  assert.deepEqual([0,4,7,9].map(numKana),['れい','よん','なな','きゅう']);
  assert.deepEqual([1,2,3,4,5,6,7,8,9,10].map(countUpKana),['いち','に','さん','し','ご','ろく','しち','はち','く','じゅう']);
  assert.deepEqual([14,17,19].map(countUpKana),['じゅうよん','じゅうなな','じゅうきゅう']);
  assert.equal(koKana(0),'ゼロこ');assert.equal(hikiKana(0),'ゼロひき');
});

/* a line with a Pokémon's name in it is put together from recordings of its parts */
const parted=(...keys)=>({voices:[{...fixture.voices[0],clips:Object.fromEntries(keys.map((k,i)=>[k,[i%4*2,2]]))}]});
const planOf=(env,line)=>{const plan=env.VoicePacks.partsOf('natural:a',line);return plan&&[...plan].map(p=>p.clip||p);};
/* a thousand samples a second: quiet, then sound, then quiet */
const spoken=(quiet,loud,after)=>{const data=new Float32Array(quiet+loud+after);data.fill(.5,quiet,quiet+loud);
  return {duration:data.length/1000,sampleRate:1000,getChannelData:()=>data};};

test('a line with a name is found by its parts, in as few of them as will do',()=>{
  const env=environment({manifest:parted('ピカチュウを、','ピカチュウの、','ピカチュウが、','イーブイ','木の実まで、歩かせよう','木の実まで、','歩かせよう','ところだよ','今度は、','出てきたよ','りんご')});
  assert.deepEqual(planOf(env,'ピカチュウを、木の実まで、歩かせよう。'),['ピカチュウを、','木の実まで、歩かせよう']);
  assert.deepEqual(planOf(env,'ピカチュウのところだよ。'),['ピカチュウの、','ところだよ']);
  assert.deepEqual(planOf(env,'今度は、ピカチュウが出てきたよ！'),['今度は、','ピカチュウが、','出てきたよ']);
  assert.deepEqual(planOf(env,'イーブイ、出てきたよ。'),['イーブイ','出てきたよ']);
  assert.deepEqual(planOf(env,'りんご'),['りんご']);
  // any word that is not recorded leaves the whole line to the device's voice
  for(const line of ['ピカチュウを、机の上に、動かそう','ゼニガメのところだよ','ピカチュウを','りんご出てきたよ','ピカチュウのところだよ。りんご',''])
    assert.equal(env.VoicePacks.has('natural:a',line),false,line);
});

test('numbers put together in a line, and a month and its day, are found by their parts',()=>{
  const env=environment({manifest:parted('すうじ11と、','20のくらべ','2と、','5と、','10のおおいほう','くがつ、','じゅうごにちまで','次は、','ついたちからだよ','いつつ','と、')});
  assert.deepEqual(planOf(env,'すうじ11と20のくらべ。'),['すうじ11と、','20のくらべ']);
  assert.deepEqual(planOf(env,'2と5と10のおおいほう'),['2と、','5と、','10のおおいほう']);
  assert.deepEqual(planOf(env,'くがつじゅうごにちまで。'),['くがつ、','じゅうごにちまで']);
  assert.deepEqual(planOf(env,'次は、くがつついたちからだよ。'),['次は、','くがつ、','ついたちからだよ']);
  for(const line of ['すうじ12と20のくらべ','2と5と','くがつ','じゅうがつじゅうごにちまで'])
    assert.equal(env.VoicePacks.has('natural:a',line),false,line);
});

test('the parts of a line are played as one recording, without the silence between them',async()=>{
  const env=environment({manifest:parted('ピカチュウを、','木の実まで、歩かせよう','ピカチュウの、','ところだよ'),decode:()=>spoken(100,300,150)});let ended=0;
  env.Sound.say('ピカチュウを、木の実まで、歩かせよう。',{delay:0,onend:()=>ended++});await env.advance(0);
  assert.equal(env.activeSources().length,1);assert.equal(env.realSpoken().length,0);
  const line=env.activeSources()[0].buffer,data=[...line.getChannelData(0)];
  assert.ok(line.joined);
  const first=data.findIndex(x=>x),rest=data.slice(first+300).findIndex(x=>x);
  assert.equal(first,100,'the start is left as it was');assert.equal(rest,30+160+20,'a breath at the 、');
  assert.equal(data.filter(x=>x).length,600,'no sound is lost');
  await env.endAudio();assert.equal(ended,1);assert.equal(env.log.sources.length,1);
  env.Sound.say('ピカチュウのところだよ。',{delay:0});await env.advance(0);
  const close=[...env.activeSources()[0].buffer.getChannelData(0)],at=close.findIndex(x=>x);
  assert.equal(close.slice(at+300).findIndex(x=>x),50,'none where the line has no 、');await env.endAudio();
  const decoded=env.log.decoded.length;
  env.Sound.say('ピカチュウのところだよ。',{delay:0});await env.advance(0);assert.equal(env.log.decoded.length,decoded);
});

test('when a part cannot be decoded the whole line is left to the device voice',async()=>{
  const env=environment({manifest:parted('ピカチュウを、','歩かせよう'),decode:data=>{if(new Uint8Array(data)[0]===3)throw new Error('bad');return spoken(10,30,10);}});
  env.Sound.say('ピカチュウを、歩かせよう。',{delay:0});await env.advance(0);
  assert.equal(env.activeSources().length,0);assert.equal(env.realSpoken().length,1);assert.match(env.realSpoken()[0].text,/ピカチュウを、歩かせよう/);
});

(async()=>{
  let failed=0;
  for(const {name,fn} of tests){
    try{await fn();console.log('PASS '+name);}
    catch(error){failed++;console.error('FAIL '+name+'\n  '+error.stack.replace(/\n/g,'\n  '));}
  }
  console.log('\n'+(tests.length-failed)+'/'+tests.length+' voice tests passed');
  process.exitCode=failed?1:0;
})();
