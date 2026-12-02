const {test}=require('node:test'),assert=require('node:assert/strict');
const I=require('../js/interval-game.js');
test('each prompt has its claimed ascending interval in standard tuning',()=>{
 for(const s of I.steps) assert.equal(I.pitch(s.target)-I.pitch(s.root),s.interval,s.title);
});
test('power chords transfer the same root-fifth shape without introducing a third',()=>{
 for(const s of I.steps.slice(1,3)){
  assert.equal(I.pitch(s.target)-I.pitch(s.root),7);
  assert.equal(s.target.fret-s.root.fret,2);
 }
});
test('C triads keep their root and fifth while the third changes one fret',()=>{
 const [major,minor]=I.steps.slice(4);
 assert.deepEqual(major.fixed,minor.fixed);
 assert.equal(major.target.fret-minor.target.fret,1);
 assert.deepEqual([...major.fixed,major.target].map(I.pitch).sort((a,b)=>a-b),[60,64,67]);
 assert.deepEqual([...minor.fixed,minor.target].map(I.pitch).sort((a,b)=>a-b),[60,63,67]);
 for(const s of [major,minor])assert.ok(Math.max(...s.fixed.map(n=>n.fret),s.target.fret)-Math.min(...s.fixed.map(n=>n.fret),s.target.fret)<=2);
});
test('answers require the requested physical TAB position, with all choices visible',()=>{
 for(const s of I.steps){assert.ok(s.target.fret>=2&&s.target.fret<=7);assert.ok(I.correct(s,s.target.string,s.target.fret));assert.equal(I.correct(s,s.target.string,s.target.fret+1),false);}
});

test('absolute concert pitches match named roots and target notes',()=>{
 assert.deepEqual(I.steps.map(s=>I.pitch(s.root)),[43,43,45,60,60,60]);
 assert.deepEqual(I.steps.map(s=>I.pitch(s.target)),[43,50,52,67,64,63]);
});
test('saved progress is bounded to a valid whole lesson step',()=>{
 for(const [value,expected] of [[null,0],['2.9',2],['-1',0],['999',6],['Infinity',0],['bad',0]])assert.equal(I.savedStep(value),expected);
});
