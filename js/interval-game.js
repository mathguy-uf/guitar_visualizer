/* A short, untimed learning sequence. Data and pitch checks also run in Node. */
(function(root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else { root.GuitarIntervals = api; api.mount(); }
})(globalThis, () => {
    'use strict';
    const tuning = [64,59,55,50,45,40];
    const pitch = n => tuning[n.string-1]+n.fret;
    const note = n => ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][((n%12)+12)%12];
    const g={string:6,fret:3,degree:'R'}, a={string:6,fret:5,degree:'R'}, c={string:3,fret:5,degree:'R'}, fifth={string:1,fret:3,degree:'5'};
    const steps = [
        {title:'Meet the root',cue:'G names this chord. Tap R on the low E string, fret 3.',fixed:[],target:g,root:g,interval:0,tryIt:'On your guitar: play low E, fret 3. That G is your starting point.'},
        {title:'Give the root a fifth',cue:'Keep G. Find D on the A string. A perfect fifth is seven semitones above the root.',fixed:[g],target:{string:5,fret:5,degree:'5'},root:g,interval:7,tryIt:'Play low E fret 3 and A fret 5 together: G5. These two notes make a power chord. Mute the other strings.'},
        {title:'Move the idea',cue:'The root is now A, low E fret 5. Find its fifth on the A string. Can you use the same shape?',fixed:[a],target:{string:5,fret:7,degree:'5'},root:a,interval:7,tryIt:'Play low E fret 5 and A fret 7: A5. The same movable shape gives another root and fifth.'},
        {title:'Same interval, thinner strings',cue:'Now use C on the G string, fret 5. Find its fifth, G, on high e. The B string stays quiet for now.',fixed:[c],target:fifth,root:c,interval:7,tryIt:'Pick G string fret 5 and high e fret 3 separately, then together. C and G are still root and fifth.'},
        {title:'Add a major third',cue:'Keep C and G. Find E on the B string. E is four semitones above C: the major third.',fixed:[c,fifth],target:{string:2,fret:5,degree:'3'},root:c,interval:4,tryIt:'Pick G string fret 5, B string fret 5, and high e fret 3 together. C–E–G makes a C major triad.'},
        {title:'Change just the third',cue:'Keep the root and fifth. Move E down one fret to E♭ on the B string. That makes a minor third above C.',fixed:[c,fifth],target:{string:2,fret:4,degree:'♭3'},root:c,interval:3,tryIt:'Keep G string fret 5 and high e fret 3 held. Alternate B string frets 5 and 4. C major becomes C minor. Only the third moves.'}
    ];
    function savedStep(value) { const n=Number(value); return Number.isFinite(n)?Math.max(0,Math.min(steps.length,Math.trunc(n))):0; }
    function correct(step,string,fret) {return string===step.target.string && fret===step.target.fret;}
    function mount() {
        const $=id=>document.getElementById(id);
        if(!$('intervalLesson')) return;
        let index=0, solved=false, hinted=false, gate=null, audioGeneration=0;
        function stopAudio(){audioGeneration++;gate?.disconnect();gate=null;}
        document.querySelectorAll("[data-learn-view],[data-section],.brand").forEach(b=>b.addEventListener("click",stopAudio));
        window.addEventListener("pagehide",stopAudio);
        document.addEventListener("visibilitychange",()=>{if(document.hidden)stopAudio();});
        try {index=savedStep(localStorage.getItem('guitar-interval-step'));} catch {}
        function save(){try{localStorage.setItem('guitar-interval-step',String(index));}catch{}}
        function draw() {
            const done=index===steps.length, s=steps[Math.min(index,steps.length-1)];
            $('intervalProgress').textContent=done?'First lesson complete':`Step ${index+1} of ${steps.length} · Take your time`;
            $('intervalHeading').textContent=done?'Root + fifth stays. The third changes.':s.title;
            $('intervalCue').textContent=done?'A power chord uses R–5 (often with another root an octave higher). With no third, a power chord does not specify major or minor. A major triad is R–3–5; a minor triad is R–♭3–5. Try the two C triads on your guitar, then repeat when ready.':s.cue;
            $('intervalNext').hidden=done||!solved;
            $('intervalHear').hidden=done; $('intervalHint').hidden=done||solved;
            $('intervalBoard').hidden=done; $('intervalFeedback').textContent=solved?s.tryIt:'';
            if(done)return;
            $('intervalBoard').replaceChildren();
            const cell=(text,cls)=>{const e=document.createElement('span');e.textContent=text;e.className=cls||'';return e;};
            $('intervalBoard').append(cell('String'));
            for(let f=2;f<=7;f++)$('intervalBoard').append(cell(String(f),'interval-fret'));
            for(let string=1;string<=6;string++){
                $('intervalBoard').append(cell(['e','B','G','D','A','E'][string-1]+' '+string,'interval-string'));
                for(let fret=2;fret<=7;fret++){
                    const b=document.createElement('button');b.type='button';
                    const held=s.fixed.find(n=>n.string===string&&n.fret===fret);
                    const target=correct(s,string,fret);
                    b.textContent=held?.degree||((solved||hinted||index===0)&&target?s.target.degree:'·');
                    b.className=held?'interval-held':target&&(solved||hinted||index===0)?'interval-reveal':'';
                    b.disabled=solved||string!==s.target.string||!!held;
                    b.setAttribute('aria-label',`String ${string}, fret ${fret}${held?', '+held.degree:target&&(solved||hinted||index===0)?', '+s.target.degree:''}`);
                    b.dataset.string=String(string);b.dataset.fret=String(fret);
                    if(held)b.title=note(pitch(held));
                    b.addEventListener('click',()=>{
                        if(target){solved=true;draw();$('intervalNext').focus();}
                        else {hinted=true;draw();$('intervalFeedback').textContent=`That note is ${note(tuning[string-1]+fret)}. Look for ${note(pitch(s.target))} at fret ${s.target.fret} on this string. Try again.`;$('intervalBoard').querySelector(`button[data-string="${string}"][data-fret="${fret}"]`)?.focus();}
                    });
                    $('intervalBoard').append(b);
                }
            }
        }
        $('intervalHint').addEventListener('click',()=>{hinted=true;draw();$('intervalFeedback').textContent='The marked degree shows the note. Tap it, then try the shape on your guitar.';});
        $('intervalNext').addEventListener('click',()=>{if(!solved)return;stopAudio();index++;solved=false;hinted=false;save();draw();$('intervalHeading').focus();});
        $('intervalRestart').addEventListener('click',()=>{stopAudio();index=0;solved=false;hinted=false;save();draw();});
        $('intervalHear').addEventListener('click',async()=>{
            stopAudio(); const generation=audioGeneration;
            try{
                const ctx=GuitarAudio.ensureContext(); const resumed=ctx.resume();
                window.GuitarGame?.pause(''); if(typeof stopTuner==='function')stopTuner(); if(typeof stopMetronome==='function')stopMetronome();
                await resumed;
                if(generation!==audioGeneration||$("intervalLesson").hidden)return;
                gate=ctx.createGain();gate.connect(ctx.destination);
                const s=steps[index],notes=[...s.fixed,s.target];
                const start=ctx.currentTime+.03;
                notes.forEach((n,i)=>GuitarAudio.pluck(ctx,start+i*.6,pitch(n),.5,gate));
                notes.forEach(n=>GuitarAudio.pluck(ctx,start+notes.length*.6+.3,pitch(n),.9,gate));
            }catch{$('intervalFeedback').textContent='Sound is unavailable. You can still tap the notes and try them on your guitar.';}
        });
        draw();
    }
    return {steps,pitch,correct,savedStep,mount};
});
