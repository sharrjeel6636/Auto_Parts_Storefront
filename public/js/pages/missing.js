// Which parts are not added yet, car by car.
import { h, api, field, number } from '../ui.js';

export async function missingPage({ params, go }) {
  const model = Number(params.get('model')) || null;
  const head = (heading, text, extra) => h('div', { class: 'head' }, h('div', null, h('h1', null, heading), h('p', { class: 'muted' }, text)), extra);

  if (!model) {
    const { total, cars } = await api('GET', '/api/missing');
    const rows = h('div', { class: 'lines' });
    const draw = (q) => {
      const shown = cars.filter((c) => `${c.company} ${c.model}`.toLowerCase().includes(q.trim().toLowerCase()));
      rows.replaceChildren(...(shown.length ? shown.map((c) => h('a', { class: 'line', href: `#/missing?model=${c.id}` },
        h('span', { class: 'grow' }, h('strong', null, `${c.company} ${c.model}`), h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${total ? (c.added / total) * 100 : 0}%` }))),
        h('span', { class: 'end' }, `${number(c.added)} of ${number(total)}`, h('div', { class: 'small muted' }, `${number(total - c.added)} not added`)))) : [h('p', { class: 'muted' }, 'No car matches.')]));
    };
    draw('');
    return {
      el: h('div', { class: 'stack' }, head('Missing parts', 'Choose a car to see which parts are not added yet'),
        h('section', { class: 'card' }, h('input', { type: 'search', 'aria-label': 'Find a car', placeholder: 'Find a car: e.g. Corolla', oninput: (e) => draw(e.target.value) }), rows)),
    };
  }

  const year = params.get('year') || '';
  const { car, parts } = await api('GET', `/api/missing?model=${model}&year=${encodeURIComponent(year)}`);
  const open = parts.filter((p) => !p.sides.length || p.lacks);
  let all = params.get('all') === '1';
  const SIDE = { left: 'Left', right: 'Right', center: 'Center', '': 'Added' };
  const addLink = (p, side) => `#/add?${new URLSearchParams({ model, part: p.id, ...(year && { year }), ...(side && { side }) })}`;
  const list = h('div', { class: 'stack' });
  function draw() {
    const shown = all ? parts : open;
    const groups = Map.groupBy ? Map.groupBy(shown, (p) => p.category) : shown.reduce((m, p) => m.set(p.category, [...(m.get(p.category) || []), p]), new Map());
    list.replaceChildren(...(shown.length ? [...groups].map(([category, rows]) => h('section', { class: 'card' }, h('h2', null, category), h('div', { class: 'lines' }, rows.map((p) => h('div', { class: 'line' },
      h('span', { class: 'grow' }, h('strong', null, p.name), h('div', { class: 'badges' },
        p.sides.map((s) => h('span', { class: `badge ${s.qty ? 'good' : 'warn'}` }, `${SIDE[s.side]}${s.qty ? '' : ', out of stock'}`)),
        !p.sides.length ? h('span', { class: 'badge bad' }, 'Not added') : p.lacks ? h('span', { class: 'badge bad' }, `${SIDE[p.lacks]} not added`) : null)),
      h('a', { class: 'btn outline small', href: addLink(p, p.lacks) }, '+ Add')))))) : [h('p', { class: 'card' }, 'Every part name in your list is added for this car.')]));
  }
  draw();
  const yearInput = h('input', { type: 'number', min: 1950, max: 2100, inputmode: 'numeric', placeholder: 'All years', value: year, onchange: (e) => go(`missing?model=${model}${e.target.value ? `&year=${e.target.value}` : ''}`) });
  return {
    el: h('div', { class: 'stack' },
      head(`${car.company} ${car.model}${year ? ` ${year}` : ''}`, `${number(open.length)} of ${number(parts.length)} parts need attention`, h('a', { class: 'btn quiet', href: '#/missing' }, 'All cars')),
      h('section', { class: 'card' }, h('div', { class: 'row' }, field('Year', yearInput, { hint: 'Write a year to check only that shape' }),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: all, onchange: (e) => { all = e.target.checked; draw(); } }), 'Also show parts that are complete'))),
      list,
      h('p', { class: 'small muted' }, 'The list uses the part names in “Lists”. Add more names there and they show up here.')),
  };
}
