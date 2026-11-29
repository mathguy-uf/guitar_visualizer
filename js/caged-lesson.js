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

    const bassFret = document.getElementById('cagedBassFret');
    const positionDots = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21]);
    // The printable paper narrows each successive fret to 96.3% of the previous one.
    function drawNeck(first, last, left, right, top, gap, overview = false) {
        const span = last - first + 1;
        const boundary = fret => left + (right - left) *
            (1 - .963 ** (fret - first + 1)) / (1 - .963 ** span);
        const middle = fret => (boundary(fret - 1) + boundary(fret)) / 2;
        const bottom = top + gap * 5;
        const lines = [];
        for (let fret = first - 1; fret <= last; fret++) {
            const x = boundary(fret);
            lines.push(`<path class="paper-fret" stroke-width="${fret === 0 ? 4 : 1}" d="M${x} ${top}V${bottom}"/>`);
            if (fret < first) continue;
            if (positionDots.has(fret)) {
                for (const row of (fret === 12 ? [1.5, 3.5] : [2.5])) {
                    lines.push(`<circle class="paper-inlay" cx="${middle(fret)}" cy="${top + row * gap}" r="${gap * .14}"/>`);
                }
            }
            if (!overview || positionDots.has(fret)) {
                lines.push(`<text class="paper-number" x="${middle(fret)}" y="${bottom + (overview ? 14 : 24)}">${fret}</text>`);
            }
        }
        for (let row = 0; row < 6; row++) {
            const y = top + row * gap;
            const separation = gap * (.045 + .02 * (row - 3));
            const strokes = row < 3 ? [y] : [y - separation, y + separation];
            for (const line of strokes) lines.push(`<path class="paper-string" d="M${left} ${line}H${right}"/>`);
        }
        return { lines: lines.join(''), middle, boundary };
    }

    function diagram(notes, grip, anchor, first, last) {
        const top = 18, gap = 32;
        const neck = drawNeck(first, last, 38, 391, top, gap);
        const drawing = [neck.lines];
        const description = [];
        for (const [i, string] of strings.entries()) {
            const y = top + (5 - i) * gap;
            const muted = grip[i] === null && layer !== 'scale';
            drawing.push(`<text class="paper-label" x="10" y="${y}">${string.label}</text>`);
            if (muted) drawing.push(`<text class="paper-mute" x="26" y="${y}">×</text>`);
            const labels = notes.filter(n => n.column === i && (layer !== 'chord' || n.held)).map(n => {
                const fret = anchor + n.offset;
                const ring = layer !== 'scale' && n.held;
                drawing.push(`<g transform="translate(${neck.middle(fret)} ${y})">
                    ${ring ? '<circle class="paper-grip" r="15"/>' : ''}
                    <circle class="${n.degree === 'r' ? 'paper-root' : 'paper-note'}" r="11.8"/>
                    <text class="caged-degree">${n.degree}</text></g>`);
                return `${n.degree === 'r' ? 'root' : n.degree} at fret ${fret}${ring ? ', in grip' : ''}`;
            });
            if (muted) labels.unshift('mute for chord');
            description.push(['low E','A','D','G','B','high e'][i] + ' string: ' + labels.join('; '));
        }
        return `<svg viewBox="0 0 400 215" role="img" aria-labelledby="cagedSvgTitle" aria-describedby="cagedSvgDesc">
            <title id="cagedSvgTitle">${shape} shape, ${layer} view</title>
            <desc id="cagedSvgDesc">High e on top. ${description.join('. ')}.</desc>
            ${drawing.join('')}</svg>`;
    }

    function render() {
        const { grip, tip, fill } = shapes[shape];
        const notes = position(grip);
        const offsets = notes.map(n => n.offset);
        const low = Math.min(...offsets), high = Math.max(...offsets);
        const anchor = Math.max(1 - low, Math.min(21 - high, Number(bassFret.value)));
        bassFret.min = 1 - low;
        bassFret.max = 21 - high;
        bassFret.value = anchor;
        document.getElementById('cagedFretValue').textContent = anchor;
        const first = anchor + low, last = anchor + high;
        const labels = { chord: 'Chord grip', scale: 'Major pentatonic', together: 'Chord + pentatonic' };
        document.getElementById('cagedCaption').textContent = shape + ' shape · ' + labels[layer];
        document.getElementById('cagedDiagram').innerHTML = diagram(notes, grip, anchor, first, last);
        const overview = drawNeck(1, 21, 4, 541, 4, 12.1, true);
        const x = overview.boundary(first - 1);
        document.getElementById('cagedOverview').innerHTML = `<svg viewBox="0 0 545 85">
            <rect class="paper-window" x="${x}" y="2" width="${overview.boundary(last) - x}" height="65"/>
            ${overview.lines}</svg>`;
        const legend = ['r = root'];
        if (layer !== 'scale') {
            legend.push('ring = chord grip');
            if (grip.includes(null)) legend.push('× = mute for chord');
        }
        document.getElementById('cagedLegend').textContent = legend.join(' · ');
        document.getElementById('cagedGrip').textContent = tip;
        document.getElementById('cagedFill').textContent = fill;
    }
    bassFret.addEventListener('input', render);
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
