const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(saved='0') {
 let focused, stored=saved, resolveResume;
 class Element {
  constructor(){this.children=[];this.listeners={};this.dataset={};this.hidden=false;this.textContent='';}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,fn){this.listeners[k]=fn;}
  focus(){focused=this;}
  querySelector(q){const s=q.match(/data-string="(\d+)"/)[1],f=q.match(/data-fret="(\d+)"/)[1];return this.children.find(b=>b.dataset.string===s&&b.dataset.fret===f);}
 }
 const els=new Proxy({},{get:(o,k)=>o[k]??=new Element()}),plucks=[],gates=[];
 const ctx={currentTime:10,destination:{},resume:async()=>{},createGain(){const g={connect(){},disconnect(){this.disconnected=true;}};gates.push(g);return g;}};
 const scope={document:{getElementById:id=>els[id],createElement:()=>new Element(),querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){},GuitarGame:{pause(){}}},localStorage:{getItem:()=>stored,setItem:(_,v)=>stored=v},GuitarAudio:{ensureContext:()=>ctx,pluck(...args){plucks.push(args);}}};
 vm.createContext(scope);vm.runInContext(fs.readFileSync('js/interval-game.js','utf8'),scope);
 return {els,ctx,plucks,gates,api:scope.GuitarIntervals,click:id=>els[id].listeners.click(),tap(s,f){const b=els.intervalBoard.children.find(b=>b.dataset.string===String(s)&&b.dataset.fret===String(f));assert.ok(b&&!b.disabled);b.listeners.click();},saved:()=>stored,focused:()=>focused};
}
test('six-step lesson gates progression, supports retry, completes, and restarts',()=>{
 const f=fixture();f.click('intervalNext');assert.equal(f.saved(),'0');
 f.tap(6,2);assert.match(f.els.intervalFeedback.textContent,/Try again/);assert.ok(f.focused());
 for(const s of f.api.steps){f.tap(s.target.string,s.target.fret);assert.equal(f.els.intervalNext.hidden,false);assert.equal(f.els.intervalFeedback.textContent,s.tryIt);f.click('intervalNext');}
 assert.equal(f.saved(),'6');assert.equal(f.els.intervalBoard.hidden,true);assert.match(f.els.intervalCue.textContent,/does not specify major or minor/);
 f.click('intervalRestart');assert.equal(f.saved(),'0');assert.equal(f.els.intervalBoard.hidden,false);
});
test('restored step and reveal keep progress separate from a correct answer',()=>{
 const f=fixture('2.9');assert.match(f.els.intervalProgress.textContent,/Step 3/);
 f.click('intervalHint');assert.equal(f.els.intervalNext.hidden,true);
 const answer=f.els.intervalBoard.children.find(b=>b.dataset.string==='5'&&b.dataset.fret==='7');assert.match(answer['aria-label'],/5$/);
});
test('Hear plays the actual triad pitches and a second request mutes the old output',async()=>{
 const f=fixture('4');await f.click('intervalHear');
 assert.deepEqual(f.plucks.slice(0,3).map(args=>args[2]),[60,67,64]);
 assert.deepEqual(f.plucks.slice(3).map(args=>args[2]),[60,67,64]);
 assert.ok(f.plucks.every(args=>args[4]===f.gates[0]));
 await f.click('intervalHear');assert.equal(f.gates[0].disconnected,true);
 f.click('intervalRestart');assert.equal(f.gates[1].disconnected,true);
});
test('leaving the lesson during audio resume prevents late playback',async()=>{
 const f=fixture();let resolve;f.ctx.resume=()=>new Promise(r=>resolve=r);
 const starting=f.click('intervalHear');f.els.intervalLesson.hidden=true;resolve();await starting;
 assert.equal(f.plucks.length,0);
});
