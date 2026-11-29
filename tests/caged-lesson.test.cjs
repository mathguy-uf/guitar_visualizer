const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = file => fs.readFileSync(require.resolve(file), 'utf8');

// Independent chord fingerings and traditional pentatonic positions, low E first.
// Fret zero is the reference fret of the movable open-chord shape.
const examples = {
    C: { root: 0, grip: [null,3,2,0,1,0], box: [[0,3],[0,3],[0,2],[0,2],[1,3],[0,3]] },
    A: { root: 9, grip: [null,0,2,2,2,0], box: [[0,2],[0,2],[-1,2],[-1,2],[0,2],[0,2]] },
    G: { root: 7, grip: [3,2,0,0,0,3], box: [[0,3],[0,2],[0,2],[0,2],[0,3],[0,3]] },
    E: { root: 4, grip: [0,2,2,1,0,0], box: [[0,2],[-1,2],[-1,2],[-1,1],[0,2],[0,2]] },
    D: { root: 2, grip: [null,null,0,2,3,2], box: [[0,2],[0,2],[0,2],[-1,2],[0,3],[0,2]] }
};

function lesson() {
    const elements = new Map();
    elements.set('cagedBassFret', {
        value: 7,
        addEventListener(type, handler) { this[type] = handler; }
    });
    const buttons = [];
    for (const [key, values] of Object.entries({ shape: Object.keys(examples), layer: ['chord','scale','together'] })) {
        const group = [];
        for (const value of values) {
            group.push({
                dataset: { [key]: value },
                parentElement: { querySelectorAll: () => group },
                addEventListener(type, handler) { this[type] = handler; },
                setAttribute(key, value) { this[key] = value; }
            });
        }
        buttons.push(...group);
    }
    elements.set('cagedLesson', { querySelectorAll: () => buttons });
    const document = { getElementById(id) {
        if (!elements.has(id)) elements.set(id, {});
        return elements.get(id);
    } };
    const app = read('../script.js');
    const constants = app.slice(0, app.indexOf('const keySelect'));
    vm.runInNewContext(constants + read('../js/caged-lesson.js'), { document });
    return { elements, buttons };
}

test('each CAGED view labels the conventional box and rings exactly the held notes', () => {
    const { elements, buttons } = lesson();
    const select = (key, value) => buttons.find(b => b.dataset[key] === value).click();
    assert.equal(elements.get('cagedCaption').textContent, 'C shape · Chord + pentatonic');
    const pitchClasses = [4,9,2,7,11,4];
    const degree = { 0: 'r', 2: '2', 4: '3', 7: '5', 9: '6' };
    for (const [shape, { root, grip, box }] of Object.entries(examples)) {
        select('shape', shape);
        for (const layer of ['chord','scale','together']) {
            select('layer', layer);
            const description = elements.get('cagedDiagram').innerHTML.match(/<desc[^>]*>(.*?)<\/desc>/s)[1];
            const expected = box.map((frets, i) => {
                const labels = [];
                if (grip[i] === null && layer !== 'scale') labels.push('mute for chord');
                for (const fret of frets) {
                    const held = grip[i] === fret;
                    if (!held && layer === 'chord') continue;
                    const interval = degree[(pitchClasses[i] + fret - root + 12) % 12];
                    const offset = fret - grip.find(f => f !== null);
                    labels.push(`${interval === 'r' ? 'root' : interval} at fret ${7 + offset}${held && layer !== 'scale' ? ', in grip' : ''}`);
                }
                return ['low E','A','D','G','B','high e'][i] + ' string: ' + labels.join('; ');
            });
            assert.equal(description, 'High e on top. ' + expected.join('. ') + '.', shape + ' ' + layer);
            const svg = elements.get('cagedDiagram').innerHTML;
            const gripSize = grip.filter(f => f !== null).length;
            assert.equal((svg.match(/class="caged-degree"/g) || []).length, layer === 'chord' ? gripSize : 12);
            assert.equal((svg.match(/class="paper-grip"/g) || []).length, layer === 'scale' ? 0 : gripSize);
        }
    }
});

test('the paper diagram keeps the six strings in TAB order and the box on the neck', () => {
    const { elements, buttons } = lesson();
    const slider = elements.get('cagedBassFret');
    for (const button of buttons.filter(b => b.dataset.shape)) {
        button.click();
        for (const anchor of [slider.min, slider.max]) {
            slider.value = anchor;
            slider.input();
            const svg = elements.get('cagedDiagram').innerHTML;
            const yFor = string => Number(svg.match(new RegExp('class="paper-label" x="10" y="(\\d+)">' + string + '</text>'))[1]);
            assert.ok(yFor('e') < yFor('B') && yFor('D') < yFor('E'));
            assert.equal((svg.match(/class="paper-string"/g) || []).length, 9);
            const frets = [...svg.matchAll(/at fret (\d+)/g)].map(match => Number(match[1]));
            assert.ok(frets.every(f => f >= 1 && f <= 21));
            assert.ok(frets.includes(Number(anchor)));
            const overview = elements.get('cagedOverview').innerHTML;
            assert.equal((overview.match(/class="paper-fret"/g) || []).length, 22);
            assert.equal((overview.match(/class="paper-inlay"/g) || []).length, 10);
        }
    }
});
