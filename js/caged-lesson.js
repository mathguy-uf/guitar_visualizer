/* The open chord forms provide a reference frame. Only relative frets and
   degrees appear in the lesson, so the grip and its box move as a unit. */
(() => {
    'use strict';
    const lesson = document.getElementById('cagedLesson');
    const strings = [...OPEN_STRINGS].reverse();
    const { intervals, degrees } = SCALES.majorPentatonic;
    const shapes = {
        C: {
            grip: [null, 3, 2, 0, 1, 0],
            tip: 'Start on the A-string root. Pick G, B and high e together for a smaller grip that still contains all three chord tones.',
            fill: 'On the B string, play r–2–r. Drop to 5 on the G string, then finish on the B-string root.'
        },
        A: {
            grip: [null, 0, 2, 2, 2, 0],
            tip: 'Find r on the A string. Two frets higher, the D, G and B strings form a straight line. Pick those three together to hear 5–r–3.',
            fill: 'On high e, play 5–6–5. Finish on 3 on the B string, then pick the middle three strings of the grip.'
        },
        G: {
            grip: [3, 2, 0, 0, 0, 3],
            tip: 'The two outside strings share the root fret. For an easier movable grip, play just D, G and B at the same fret for 5–r–3.',
            fill: 'Pick r–6 on high e, then 3 on B and r on G. Let the final root ring before you play the three-string grip.'
        },
        E: {
            grip: [0, 2, 2, 1, 0, 0],
            tip: 'Line up the low E and high e roots. Pick G, B and high e for 3–5–r inside the familiar barre chord.',
            fill: 'Pick the low E root with your thumb. Answer with r–2–r on high e, then 6–5 on the B string.'
        },
        D: {
            grip: [null, null, 0, 2, 3, 2],
            tip: 'Start on the D-string root. The triangle on G, B and high e gives you 5–r–3, with its root on B.',
            fill: 'Play 3–2 on high e, then land on r on the B string. Pick the whole triangle to hear the lick resolve.'
        }
    };
    let shape = 'C';
    let layer = 'together';

    function position(grip) {
        const bass = grip.findIndex(fret => fret !== null);
        const root = strings[bass].midi + grip[bass];
        // Each canonical box begins at the open-form low E and ascends two
        // consecutive pentatonic pitches per string. Negative offsets are
        // frets behind the movable open-form reference (e.g. the E shape).
        let midi = strings[0].midi;
        const notes = [];
        for (const [column, string] of strings.entries()) {
            for (let count = 0; count < 2; count++) {
                const fret = midi - string.midi;
                const degree = degrees[intervals.indexOf((midi - root + 24) % 12)];
                notes.push({
                    column, offset: fret - grip[bass],
                    degree: degree === '1' ? 'r' : degree,
                    held: grip[column] === fret
                });
                do { midi++; } while (!intervals.includes((midi - root + 24) % 12));
            }
        }
        return notes;
    }

    function diagram(notes, grip) {
        const first = Math.min(...notes.map(n => n.offset));
        const last = Math.max(...notes.map(n => n.offset));
        const x = i => 55 + 48 * i;
        const top = 49, row = 42, bottom = top + row * (last - first + 1);
        const drawing = [];
        const description = [];
        for (let fret = first; fret <= last + 1; fret++) {
            const y = top + (fret - first) * row;
            drawing.push(`<path class="caged-wire" d="M42 ${y}H309"/>`);
            if (fret <= last) drawing.push(`<text x="18" y="${y + row / 2}">${fret > 0 ? '+' : ''}${fret}</text>`);
        }
        for (const [i, string] of strings.entries()) {
            const muted = grip[i] === null && layer !== 'scale';
            drawing.push(`<text x="${x(i)}" y="16">${string.label}</text>
                <path class="caged-wire" stroke-width="${3 - i * .4}" d="M${x(i)} ${top}V${bottom}"/>`);
            if (muted) drawing.push(`<text x="${x(i)}" y="36">×</text>`);
            const positions = notes.filter(n => n.column === i && (layer !== 'chord' || n.held));
            const stringName = ['low E', 'A', 'D', 'G', 'B', 'high e'][i];
            const labels = positions.map(n => {
                const y = top + (n.offset - first + .5) * row;
                const ring = layer !== 'scale' && n.held;
                drawing.push(`<g transform="translate(${x(i)} ${y})">
                    ${ring ? '<circle r="17" stroke="var(--text)" stroke-width="2" fill="var(--panel)"/>' : ''}
                    <circle r="13" fill="${n.degree === 'r' ? 'var(--root)' : 'var(--scale)'}"/>
                    <text class="caged-degree">${n.degree}</text></g>`);
                return `${n.degree === 'r' ? 'root' : n.degree} at offset ${n.offset}${ring ? ', in grip' : ''}`;
            });
            if (muted) labels.unshift('mute for chord');
            description.push(stringName + ' string: ' + labels.join('; '));
        }
        return `<svg viewBox="0 0 325 ${bottom + 12}" role="img" aria-labelledby="cagedSvgTitle cagedSvgDesc">
            <title id="cagedSvgTitle">${shape} shape, ${layer} view</title>
            <desc id="cagedSvgDesc">Frets relative to the bass root. ${description.join('. ')}.</desc>
            ${drawing.join('')}</svg>`;
    }

    function render() {
        const { grip, tip, fill } = shapes[shape];
        const labels = { chord: 'Chord grip', scale: 'Major pentatonic', together: 'Chord + pentatonic' };
        document.getElementById('cagedCaption').textContent = shape + ' shape · ' + labels[layer];
        document.getElementById('cagedDiagram').innerHTML = diagram(position(grip), grip);
        const legend = ['r = root', '0 = bass-root fret'];
        if (layer !== 'scale') {
            legend.push('ring = chord grip');
            if (grip.includes(null)) legend.push('× = mute for chord');
        }
        document.getElementById('cagedLegend').textContent = legend.join(' · ');
        document.getElementById('cagedGrip').textContent = tip;
        document.getElementById('cagedFill').textContent = fill;
    }
    for (const button of lesson.querySelectorAll('[data-shape], [data-layer]')) {
        button.addEventListener('click', () => {
            if (button.dataset.shape) shape = button.dataset.shape;
            else layer = button.dataset.layer;
            for (const sibling of button.parentElement.querySelectorAll('button')) {
                sibling.setAttribute('aria-pressed', String(sibling === button));
            }
            render();
        });
    }
    render();
})();
