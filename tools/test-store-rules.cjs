'use strict';
/* The rules of the saved record, over random lives of a child: a record goes out and comes back
   the same, reading a copy never takes anything back, twice is once, and it does not matter
   which way round. No browser; about two seconds.
     node tools/test-store-rules.cjs [pairs of records, 60] */
const fs=require('fs'),vm=require('vm'),path=require('path');
const SRC=path.join(__dirname,'../src/js')+'/';
const source=['02-store.js','06-miss.js'].map(n=>fs.readFileSync(SRC+n,'utf8')).join('\n')+'\nglobalThis.testStore = Store;';
const script=new vm.Script(source,{filename:'store.js'});
class Quota extends Error{}
function disk(limit=Infinity){const m=new Map();const size=()=>[...m].reduce((n,[k,v])=>n+k.length+v.length,0);
 return {m,limit,size,fail:false,getItem:k=>m.has(k)?m.get(k):null,removeItem:k=>{m.delete(k)},setItem(k,v){v=String(v);if(this.fail)throw new Quota('q');const old=m.has(k)?m.get(k).length+k.length:0;if(size()-old+k.length+v.length>this.limit)throw new Quota('quota');const was=m.get(k);m.set(k,v);if(this.on)this.on(k,was,v,this);}};}
function open(d,clock={now:Date.parse('2026-12-30T01:00:00Z')}){
 const timers=new Map();let n=0;const L={};
 class D extends Date{constructor(...a){if(a.length)super(...a);else super(clock.now);}static now(){return clock.now;}}
 const doc={hidden:false};let reloads=0;const w={};
 const view=Object.create(d);w.view=view;
 const ctx={localStorage:{getItem:k=>d.getItem(k),removeItem:k=>d.removeItem(k),setItem:(k,v)=>{d.setItem(k,v);if(d.windows)for(const o of d.windows)if(o!==w)o.events.push({type:'storage',key:k});}},Date:D,
  setTimeout(f){timers.set(++n,f);return n;},clearTimeout(i){timers.delete(i);},addEventListener(t,f){(L[t]=L[t]||[]).push(f);},document:doc,location:{origin:'https://t.invalid',reload(){w.reloads++;w.dead=true;}},
  clamp:(v,a,b)=>v<a?a:v>b?b:v,Games:{list:[]},console};
 vm.createContext(ctx);script.runInContext(ctx);
 Object.assign(w,{S:ctx.testStore,events:[],reloads:0,dead:false,doc,clock,
  tick(){for(const [i,f] of [...timers]){timers.delete(i);f();}},
  fire(t,e={}){for(const f of L[t]||[])f(Object.assign({type:t},e));},
  drain(){const e=w.events.splice(0);e.forEach(x=>w.fire('storage',x));},
  hide(h){doc.hidden=h;w.fire('visibilitychange');}});
 if(d.windows)d.windows.push(w);
 return w;}
function rng(seed){let a=seed>>>0;const r=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 r.i=(a,b)=>a+Math.floor(r()*(b-a+1));r.p=x=>x[Math.floor(r()*x.length)];return r;}
const G=['count','ten','bond','tasu','hiku','clock'];
function act(S,r,clock){
 const g=r.p(G),l=r.i(0,2),k=g+':'+l;
 switch(r.i(0,27)){
 case 0:case 1:case 2:{const t=8,ri=r.i(0,8);S.recordLevel(g,l,r.i(0,3),ri,t);break;}
 case 3:case 4:case 5:S.noteFact(g+':'+l+':'+r.i(1,9),r()<.7,'3と'+r.i(1,9),k,r()<.5?r.i(0,30000):null,r()<.3?r.p(['up','down','part','whole','taught','far']):null);break;
 case 6:S.noteOutcome(g,l,r()<.7);break;
 case 7:S.addSticker(k+(r()<.3?':g':''));break;
 case 8:S.addPending(k);break;
 case 9:{const d=S.pendingDue();if(d.length)r()<.5?S.confirmSticker(d[0]):S.failCheck(d[0]);break;}
 case 10:S.recordPractice(r.i(0,8),8);S.completePracticeToday();break;
 case 11:S.recordMilestone(g,l,r.p(['viewed','together','supported','revised','independent']),'ラベル');break;
 case 12:S.markIntroduced(g,l);if(r()<.3)S.recordSwift(g,l);break;
 case 13:S.recordMission({day:S.todayKey(),id:'m'+r.i(0,5),gameId:g,text:'t',prompt:'p'});if(r()<.5)S.completeMission(S.todayKey());if(r()<.3)S.reviewMission(S.todayKey());break;
 case 14:{const o=S.ownedStickerKeys();if(o.length)S.putWorldSticker(r.p(o),r.i(0,100),r.i(0,100));break;}
 case 15:{const o=S.ownedStickerKeys();if(o.length){S.setBuddy(r.p(o));S.addBond(r.p(o),r.i(1,8));}break;}
 case 16:S.earnBerry();if(r()<.3)S.useBerry();break;
 case 17:S.finishSeason(r.p(['aki','fuyu']));S.giveEventSticker(r.p(['xmas','newyear']),2026,S.dayNumber());break;
 case 18:S.labRun(r.p(['hakaru','hako']),r.i(0,2),r.i(0,5));S.addLabSticker('lab:hako:'+r.i(0,2));break;
 case 19:{const s=S.school(),i=r.i(0,39);const p=s.lessons[i];const day=S.dayNumber();s.reached=true;s.lessons[i]={n:(p?p.n:0)+1,b:Math.max(p?p.b:0,r.i(0,5)),d:day,last:[r.i(0,5),0,0],out:p?p.out:0,knew:p?p.knew:0};if(!s.lessons[i].out){if(p&&p.pend&&r()<.4)s.lessons[i].out=day;else s.lessons[i].pend=p&&p.pend||[day,0,0];}s.helps[i]=(s.helps[i]||0)+1;const u=r.i(0,9),q=s.units[u];s.units[u]={n:(q?q.n:0)+1,b:Math.max(q?q.b:0,r.i(0,5)),d:day};S.saveSchool();break;}
 case 20:S.addGrowthMark('fact:'+g+':'+r.i(1,30),'fact','ラベル');S.setGrowthMonth(S.todayKey().slice(0,7),[r.i(0,50),r.i(0,20)]);S.setGrowthNews();break;
 case 21:S.addHanamaru(r.i(0,2),'とい'+r.i(0,50));break;
 case 22:S.earnSugoroku();if(r()<.5)S.useSugoroku();S.setSugoroku({play:'goal',size:r.p([20,30,50,100]),slow:true,watch:r()<.5});break;
 case 23:S.setSugorokuBoard(r.i(-1,2),{size:20,jump:[r.i(2,19)],back:[r.i(2,19)],pokes:{[r.i(2,19)]:'count:0'}});break;
 case 24:{const o=Array(8).fill(0).map(()=>r.p(['independent','revised','supported']));S.recordReview('r2:'+r.i(0,19),o,'lesson');break;}
 case 25:S.unlockRoundTwo();S.selectRound(r.i(1,2));break;
 case 26:{S.recordDiagnostic([{gameId:g,levelIndex:0,clean:true}],{gameId:g,levelIndex:l});S.markG1GameOpen(g);const j=S.startIslandJob('boat',r()<.3);S.addIslandJobPiece('boat');S.finishIslandJob('boat');break;}
 case 27:{const t=S.data.transferRecords;const a=r.i(0,5);t[r.i(0,5)]={day:S.dayNumber(),independent:a,revised:5-a,supported:0};S.setPref('transferRecords',t);break;}
 }
 if(clock&&r()<.04)clock.now+=r.i(1,40)*3600e3;
}
const KEY='kazu-no-bouken.v1';

const N=+process.argv[2]||60;const bad={};const note=(k,s)=>(bad[k]=bad[k]||[]).push(s);
const data=S=>JSON.parse(S.exportText()).data;const T0=Date.parse('2026-10-01T01:00:00Z');
const sortd=x=>x&&typeof x==='object'?Array.isArray(x)?x.map(sortd):Object.fromEntries(Object.keys(x).sort().map(k=>[k,sortd(x[k])])):x;const J=x=>JSON.stringify(sortd(x));
const build=(seed,n)=>{const r=rng(seed),clock={now:T0+r.i(0,30)*864e5},w=open(disk(),clock);for(let i=0;i<n;i++)act(w.S,r,clock);w.S.flush();return[data(w.S),clock.now];};
for(let s=1;s<=N;s++){const [a,ta]=build(s,200),[b,tb]=build(s+1e5,200),now=Math.max(ta,tb);
 const file=x=>JSON.stringify({app:'kazu-no-bouken',v:1,data:x});
 const at=(x,y,mode)=>{const d=disk();if(x)d.setItem(KEY,JSON.stringify(x));const w=open(d,{now});if(y&&!w.S.importText(file(y),mode).ok)note('refused',s);return data(w.S);};
 if(J(at(null,a,'replace'))!==J(a))note('replace is not the same record',s);
 const fresh=at(null,a);for(const k of ['stars','plays','stickers','facts','school','labs','growth','eventDays','bond','roundTwo','pending'])if(J(fresh[k])!==J(a[k]))note('a new device: '+k,s);
 const ab=at(a,b),ba=at(b,a);
 for(const k of ['stars','plays','seen','daily','labs','bond','seasons','eventDays','pending','reviewRecords'])if(J(ab[k])!==J(ba[k]))note('order matters: '+k,s);
 for(const src of [a,b]){for(const [x,y] of [[src,ab],[src.roundTwo,ab.roundTwo]]){if(!x)continue;if(!y){note('second lap lost',s);continue;}
   for(const f of ['stars','plays','seen','daily','swift','intro'])for(const k in x[f])if(!(y[f][k]>=x[f][k]))note('less than before: '+f,s);
   for(const k of x.stickers){if(!y.stickers.includes(k))note('sticker lost',s);if(!x.pending[k]&&y.pending[k])note('back in its ball',s);}
   for(const k in x.facts)if(!(y.facts[k]&&y.facts[k][0]>=x.facts[k][0]))note('fact lost',s);}
  for(const i in src.school.lessons){const p=src.school.lessons[i],q=ab.school.lessons[i];if(!q||q.n<p.n||q.b<p.b)note('school lesson less',s);else if(p.out&&!q.out)note('classmate out of the seat',s);}
  for(const f of ['labs','bond','seasons'])for(const k in src[f])if(!(ab[f][k]>=src[f][k]))note('less than before: '+f,s);
  for(const m of src.growth.marks)if(!ab.growth.marks.some(x=>x.id===m.id))note('growth mark lost',s);}
 const twice=at(ab,b);for(const k of ['stars','plays','seen','daily','stickers','labs','bond','berries'])if(J(twice[k])!==J(ab[k]))note('twice is not once: '+k,s);
}
/* what could not be read is set aside, and the first one stays */
{const d=disk();d.setItem(KEY,'{"stars":{"count:0":3},');open(d);d.setItem(KEY,'{"another');const w=open(d);const t=w.S.asides().map(x=>x.text);if(!t.includes('{"stars":{"count:0":3},')||!t.includes('{"another'))note('the first unreadable record was written over',0);}
/* the reminder: at 30 days, not at 29 */
{const clock={now:T0},w=open(disk(),clock);for(let i=0;i<12;i++){w.S.recordLevel('count',0,1,4,8);clock.now+=864e5;}w.S.noteBackup();clock.now+=29*864e5;if(w.S.backupDue())note('reminded at 29 days',0);clock.now+=864e5;if(!w.S.backupDue())note('not reminded at 30 days',0);}
for(const k in bad)console.log('FAIL',k,bad[k].length);console.log(Object.keys(bad).length?'':'PASS store properties, '+N+' pairs of records');process.exitCode=Object.keys(bad).length?1:0;
