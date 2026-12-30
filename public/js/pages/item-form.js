// Add a new item, or edit one.
import { h, api, toast, ask, seg, field, money, number, title, carText, stockBadge, unitText } from '../ui.js';
import { combo } from '../combo.js';
import { lists, loadLists, addEntry, byId } from '../lists-store.js';
import { stockForm, moveList } from './stock-parts.js';

const MAX_PHOTOS = 6;
const emptyCar = () => ({ company_id: null, model_id: null, year_from: '', year_to: '' });
const OPPOSITE = { left: 'right', right: 'left' }; // a centre or no-side part has no other side
const SIDE_QUERY = ['part_id', 'side', 'position', 'unit', 'quality', 'brand_id', 'country_id', 'colour', 'part_number'];
const year = (value) => (Number(value) >= 1950 && Number(value) <= 2100 ? Number(value) : 0);

function stateFrom(item, { copy, flip } = {}) {
  const s = {
    cars: item && !item.universal && item.fitments.length
      ? item.fitments.map((f) => ({ company_id: f.company_id, model_id: f.model_id, year_from: f.year_from || '', year_to: f.year_to || '' }))
      : [emptyCar()],
    universal: !!item?.universal,
    category_id: item?.category_id ?? null,
    part_id: item?.part_id ?? null,
    side: item?.side ?? '',
    position: item?.position ?? '',
    unit: item?.unit ?? 'piece',
    brand_id: item?.brand_id ?? null,
    country_id: item?.country_id ?? null,
    quality: item?.quality ?? 'replacement',
    part_number: copy ? '' : item?.part_number ?? '',
    colour: item?.colour ?? '',
    buy_price: item?.buy_price ?? '',
    sell_price: item?.sell_price ?? '',
    wholesale_price: item?.wholesale_price ?? '',
    qty: '',
    min_qty: item?.min_qty || '',
    shelf: item?.shelf ?? '',
    notes: copy ? '' : item?.notes ?? '',
  };
  if (flip && OPPOSITE[s.side]) s.side = OPPOSITE[s.side];
  return s;
}

/** Makes a photo small before uploading: at most 1200 px, about 150 KB. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = h('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no photo'))), 'image/jpeg', 0.82));
}

export async function itemForm({ user, arg, params, go, reload }) {
  await loadLists();
  const id = arg ? Number(arg) : null;
  const copyId = Number(params.get('copy')) || null;
  const flip = params.get('flip') === '1';

  let existing = null;
  let history = [];
  let source = null;
  if (id) {
    ({ item: existing, moves: history } = await api('GET', `/api/items/${id}`));
    source = existing;
  } else if (copyId) {
    ({ item: source } = await api('GET', `/api/items/${copyId}`));
  }

  let state = stateFrom(source, { copy: !id && !!copyId, flip });
  if (!source) {
    // From “Missing parts”: the car, the part and the side are already known.
    const model = byId('models', Number(params.get('model')));
    const part = byId('partNames', Number(params.get('part')));
    const from = year(params.get('year')) || '';
    if (model) state.cars = [{ company_id: model.company_id, model_id: model.id, year_from: from, year_to: from }];
    if (part) Object.assign(state, { part_id: part.id, category_id: part.category_id });
    if (['left', 'right', 'center'].includes(params.get('side'))) state.side = params.get('side');
  }
  let newPhotos = []; // [{ blob, url }]
  let removed = new Set();
  let dirty = false;
  let saving = false;
  const page = h('div', { class: 'stack' });
  let recheck = () => {}; // updates the list of missing things while the user fixes them
  const touch = () => { dirty = true; updatePreview(); recheck(); lookUp(); };
  let previewBox = h('div');

  // ---------- "already added": shown while the form is being filled ----------
  const sameBox = h('div', { class: 'same-box', role: 'status', hidden: true });
  let asked = null; // the last question sent, so typing a price does not ask again
  let askTurn = 0;
  let askTimer = 0;

  function sameQuery() {
    const cars = state.universal ? [] : state.cars.filter((c) => c.model_id);
    if (!state.part_id || (!state.universal && !cars.length)) return '';
    const query = new URLSearchParams(SIDE_QUERY.map((key) => [key, state[key] ?? '']));
    if (state.universal) query.set('universal', '1');
    for (const c of cars) query.append('car', `${c.model_id}:${year(c.year_from)}:${year(c.year_to)}`);
    if (id) query.set('except', id);
    return query.toString();
  }

  function lookUp() {
    const query = sameQuery();
    if (query === asked) return;
    asked = query;
    const mine = ++askTurn;
    clearTimeout(askTimer);
    if (!query) { drawSame([]); return; }
    askTimer = setTimeout(async () => {
      let found = [];
      try {
        found = (await api('GET', `/api/items/similar?${query}`)).items;
      } catch {
        asked = null; // only a hint: saving still checks, and the next change asks again
      }
      if (mine === askTurn) drawSame(found);
    }, 250);
  }

  function drawSame(found) {
    sameBox.hidden = !found.length;
    if (!found.length) { sameBox.replaceChildren(); return; }
    const name = title({ part: byId('partNames', state.part_id)?.name, side: state.side, position: state.position });
    const samePlace = found.some((i) => i.side === state.side && (!i.position || !state.position || i.position === state.position));
    let tone = 'good';
    // When editing, the list holds the other items, not the one on screen.
    let message = id ? `No other ${name} is in your list for this car. This is not a double.` : `${name} is not added yet. You can add it.`;
    if (found.some((i) => i.same)) {
      tone = 'bad';
      message = id ? `Another item with the same details is already added. Check that this is not a double.`
        : `${name} is already added. Do not add it again: open it and change its stock.`;
    } else if (samePlace) {
      tone = 'warn';
      message = id ? `Another ${name} is also in your list, with a different brand or quality.`
        : `${name} is already added with another brand or quality. Save only if this one is really different.`;
    } else if (!state.side && found.some((i) => i.side)) {
      tone = 'warn';
      message = 'Choose the side. Look at the list below so you do not add the same side twice.';
    }
    const row = (i) => h('li', { class: i.same ? 'hit' : '' },
      h('div', { class: 'grow' },
        h('strong', null, title(i)),
        h('div', { class: 'small muted' }, [`${number(i.qty)} in stock`, carText(i, 2), i.brand, i.country, i.quality !== 'replacement' && i.quality, i.sku].filter(Boolean).join(' · '))),
      h('button', { type: 'button', class: 'btn quiet small', onclick: () => go(`item/${i.id}`) }, 'Open'));
    sameBox.className = `same-box ${tone}`;
    sameBox.replaceChildren(
      h('strong', null, message),
      h('p', { class: 'small' }, `${id ? 'Other items with this part name' : 'Already in your list'} ${state.universal ? 'as a universal part' : 'for this car'}:`),
      h('ul', null, found.map(row)));
  }

  // ---------- preview ----------
  function updatePreview() {
    const part = state.part_id && byId('partNames', state.part_id)?.name;
    const car = state.cars.find((c) => c.model_id);
    const fit = state.universal ? { universal: true } : {
      fitments: car ? [{ company: byId('companies', car.company_id)?.name, model: byId('models', car.model_id)?.name, year_from: Number(car.year_from) || Number(car.year_to) || 0, year_to: Number(car.year_to) || Number(car.year_from) || 0 }] : [],
    };
    const kept = existing?.photos.filter((p) => !removed.has(p.id)) || [];
    const src = kept[0] ? `/photos/${kept[0].file}` : newPhotos[0]?.url;
    const made = [byId('brands', state.brand_id)?.name, byId('countries', state.country_id)?.name].filter(Boolean);
    previewBox.replaceChildren(
      h('div', { class: 'preview-photo' }, src ? h('img', { src, alt: '' }) : 'No photo yet'),
      h('h3', null, part ? title({ part, side: state.side, position: state.position }) : 'Part name'),
      h('p', { class: 'muted small' }, carText(fit) || 'Car'),
      h('p', { class: 'muted small' }, made.length === 2 ? `${made[0]}, made in ${made[1]}` : made[0] || 'Brand'),
      h('p', { class: 'price' }, state.sell_price === '' ? 'Rs. -' : money(state.sell_price)),
      h('p', { class: 'muted small' }, `Sold as: ${unitText[state.unit]}`));
  }

  const wide = (el) => { el.classList.add('wide'); return el; };
  const fourAcross = (el) => { el.classList.add('four'); return el; };

  // ---------- the form ----------
  function build() {
    const numberInput = (key, placeholder) => h('input', {
      type: 'number', min: 0, step: 1, inputmode: 'numeric', placeholder, value: state[key],
      oninput: (e) => { state[key] = e.target.value; touch(); }, onwheel: (e) => e.target.blur(),
    });
    const textInput = (key, placeholder, max) => h('input', {
      type: 'text', maxlength: max, placeholder, value: state[key], oninput: (e) => { state[key] = e.target.value; touch(); },
    });

    // 1. cars
    const carRows = h('div', { class: 'stack' });
    const carCombos = [];
    const universal = h('input', { type: 'checkbox', checked: state.universal, onchange: (e) => { state.universal = e.target.checked; drawCars(); touch(); } });
    const moreCar = h('button', {
      type: 'button', class: 'btn quiet',
      onclick: () => {
        const last = state.cars[state.cars.length - 1];
        state.cars.push({ ...emptyCar(), company_id: last?.company_id ?? null });
        drawCars();
        carCombos[carCombos.length - 1].model.input.focus();
      },
    }, '+ This part also fits another car');

    function carRow(car, index) {
      const company = combo({
        label: 'Car company', required: true, value: car.company_id, placeholder: 'e.g. Toyota',
        items: () => lists.companies,
        onAdd: (name) => addEntry('companies', name),
        onChange: (value) => {
          car.company_id = value;
          if (car.model_id && byId('models', car.model_id)?.company_id !== value) { car.model_id = null; model.set(null, { silent: true }); }
          touch();
        },
      });
      const model = combo({
        label: 'Model', required: true, value: car.model_id, placeholder: 'e.g. Corolla',
        items: () => lists.models.filter((m) => !car.company_id || m.company_id === car.company_id)
          .map((m) => (car.company_id ? m : { ...m, note: byId('companies', m.company_id)?.name })),
        onAdd: (name) => {
          if (!car.company_id) throw new Error('Choose or add the car company first, then add the model.');
          return addEntry('models', name, { parent_id: car.company_id });
        },
        onChange: (value) => {
          car.model_id = value;
          const companyId = value && byId('models', value)?.company_id;
          if (companyId && companyId !== car.company_id) { car.company_id = companyId; company.set(companyId, { silent: true }); }
          touch();
        },
      });
      const year = (key, label) => field(label, h('input', {
        type: 'number', min: 1950, max: 2100, inputmode: 'numeric', placeholder: key === 'year_from' ? '2014' : '2017', value: car[key],
        oninput: (e) => { car[key] = e.target.value; touch(); }, onwheel: (e) => e.target.blur(),
      }), { extraClass: 'year' });
      carCombos[index] = { company, model };
      return h('div', { class: 'car-row' }, company.root, model.root, year('year_from', 'From year'), year('year_to', 'To year'),
        state.cars.length > 1 ? h('button', { type: 'button', class: 'btn quiet small remove', onclick: () => { state.cars.splice(index, 1); drawCars(); touch(); } }, 'Remove') : null);
    }

    function drawCars() {
      carCombos.length = 0;
      carRows.replaceChildren(...(state.universal ? [] : state.cars.map(carRow)));
      moreCar.hidden = state.universal;
    }
    drawCars();

    // 2. part
    const category = combo({
      label: 'Category', required: true, value: state.category_id, placeholder: 'e.g. Body',
      items: () => lists.categories,
      onAdd: (name) => addEntry('categories', name),
      onChange: (value) => {
        state.category_id = value;
        if (state.part_id && byId('partNames', state.part_id)?.category_id !== value) { state.part_id = null; part.set(null, { silent: true }); }
        touch();
      },
    });
    const part = combo({
      label: 'Part name', required: true, value: state.part_id, placeholder: 'e.g. Headlight',
      items: () => lists.partNames.filter((p) => !state.category_id || p.category_id === state.category_id)
        .map((p) => (state.category_id ? p : { ...p, note: byId('categories', p.category_id)?.name })),
      onAdd: (name) => {
        if (!state.category_id) throw new Error('Choose or add the category first, then add the part name.');
        return addEntry('partNames', name, { parent_id: state.category_id });
      },
      onChange: (value) => {
        state.part_id = value;
        const categoryId = value && byId('partNames', value)?.category_id;
        if (categoryId && categoryId !== state.category_id) { state.category_id = categoryId; category.set(categoryId, { silent: true }); }
        touch();
      },
    });
    const choose = (key) => (value) => { state[key] = value; touch(); };

    // 3. brand
    const brand = combo({ label: 'Brand', value: state.brand_id, placeholder: 'e.g. Depo', items: () => lists.brands, onAdd: (n) => addEntry('brands', n), onChange: choose('brand_id') });
    const country = combo({ label: 'Made in', value: state.country_id, placeholder: 'e.g. Taiwan', items: () => lists.countries, onAdd: (n) => addEntry('countries', n), onChange: choose('country_id') });

    // 5. photos
    const photoList = h('div', { class: 'photos' });
    function drawPhotos() {
      const kept = existing?.photos.filter((p) => !removed.has(p.id)) || [];
      const tile = (src, onRemove) => h('div', { class: 'photo' }, h('img', { src, alt: 'Item photo' }),
        h('button', { type: 'button', 'aria-label': 'Remove this photo', onclick: onRemove }, '×'));
      photoList.replaceChildren(
        ...kept.map((p) => tile(`/photos/${p.file}`, () => { removed.add(p.id); drawPhotos(); touch(); })),
        ...newPhotos.map((p) => tile(p.url, () => { URL.revokeObjectURL(p.url); newPhotos.splice(newPhotos.indexOf(p), 1); drawPhotos(); touch(); })));
    }
    drawPhotos();
    async function addFiles(files) {
      for (const file of files) {
        if ((existing?.photos.length || 0) - removed.size + newPhotos.length >= MAX_PHOTOS) { toast(`${MAX_PHOTOS} photos at most for one item.`, 'bad'); break; }
        try {
          const blob = await shrink(file);
          newPhotos.push({ blob, url: URL.createObjectURL(blob) });
        } catch {
          toast('That file could not be read as a photo.', 'bad');
        }
      }
      drawPhotos();
      touch();
    }
    const picker = (label, extra) => {
      const input = h('input', { type: 'file', accept: 'image/*', hidden: true, ...extra, onchange: async (e) => { await addFiles([...e.target.files]); e.target.value = ''; } });
      return [input, h('button', { type: 'button', class: 'btn outline', onclick: () => input.click() }, label)];
    };

    // buttons
    const error = h('div', { class: 'error-box', role: 'alert', hidden: true });
    const buttons = id
      ? [['done', 'Save changes', ''], ['cancel', 'Back to all items', 'quiet']]
      : [['next', 'Save and add next', ''], ['done', 'Save', 'outline'], ['side', 'Save and copy for other side', 'outline'], ['cancel', 'Cancel', 'quiet']];
    const buttonEls = buttons.map(([mode, label, kind]) => h('button', {
      type: 'button', class: `btn ${kind}`, 'data-mode': mode,
      onclick: () => (mode === 'cancel' ? go('items') : save(mode, { error, buttonEls, category, part, carCombos })),
    }, label));
    recheck = () => {
      if (!error.hidden && error.dataset.form) showProblems(error, problems({ category, part, carCombos }));
    };
    const sideButton = buttonEls.find((b) => b.dataset.mode === 'side');
    const showSideButton = () => { if (sideButton) sideButton.hidden = !OPPOSITE[state.side]; };
    showSideButton();

    const step = (n, text) => h('div', { class: 'step' }, h('i', null, n), h('h2', null, text));
    const form = h('form', { class: 'col', novalidate: true, onsubmit: (e) => e.preventDefault() },
      h('section', { class: 'card' }, step(1, 'Which car?'), carRows,
        h('div', { class: 'row' }, moreCar, h('label', { class: 'check' }, universal, 'Universal part (fits all cars)')),
        h('p', { class: 'hint' }, 'Leave the years empty if the part fits every year of that model.')),
      h('section', { class: 'card' }, step(2, 'Which part?'),
        h('div', { class: 'row' }, wide(category.root), wide(part.root)),
        sameBox,
        h('div', { class: 'row' },
          wide(fourAcross(seg('Side', [['left', 'Left'], ['right', 'Right'], ['center', 'Center'], ['', 'No side']], state.side, (v) => { state.side = v; showSideButton(); touch(); }, 'As seen from the driver’s seat'))),
          wide(seg('Position', [['front', 'Front'], ['rear', 'Rear'], ['', 'None']], state.position, choose('position'), 'For bumpers, shocks, lights'))),
        seg('Sold as', [['piece', 'Piece'], ['pair', 'Pair'], ['set', 'Set']], state.unit, choose('unit'))),
      h('section', { class: 'card' }, step(3, 'Brand and quality'),
        h('div', { class: 'row' }, wide(brand.root), wide(country.root)),
        seg('Quality', [['genuine', 'Genuine'], ['replacement', 'Replacement'], ['used', 'Used']], state.quality, choose('quality')),
        h('div', { class: 'row' }, field('Part number', textInput('part_number', 'Optional', 60)), field('Colour', textInput('colour', 'Optional', 40)))),
      h('section', { class: 'card' }, step(4, 'Price and stock'),
        h('div', { class: 'row' },
          user.role === 'owner' ? field('Buying price (Rs.)', numberInput('buy_price', 'e.g. 5000'), { hint: 'Only the owner can see this' }) : null,
          field('Selling price (Rs.)', numberInput('sell_price', 'e.g. 6500'), { required: true }),
          field('Wholesale price (Rs.)', numberInput('wholesale_price', 'Optional'), { hint: 'For mechanics' })),
        h('div', { class: 'row' },
          id ? h('div', { class: 'field' }, h('span', { class: 'label' }, 'In stock'), h('p', { class: 'price', id: 'qty-now' }, number(existing.qty)), h('span', { class: 'hint' }, 'Change it in “Stock” on this page'))
            : field('Quantity in stock', numberInput('qty', 'e.g. 12'), { required: true }),
          field('Warn me when only', numberInput('min_qty', 'e.g. 3'), { hint: 'are left' }),
          field('Shelf number', textInput('shelf', 'e.g. B-12', 40)))),
      h('section', { class: 'card' }, step(5, 'Photo and notes'), photoList,
        h('div', { class: 'actions' }, picker('Take photo', { capture: 'environment' }), picker('Choose photo', { multiple: true })),
        field('Notes', h('textarea', { maxlength: 1000, placeholder: 'Optional', value: state.notes, oninput: (e) => { state.notes = e.target.value; touch(); } }))),
      h('div', { class: 'save-bar' }, error, h('div', { class: 'actions' }, buttonEls)));

    previewBox = h('div', { class: 'stack' });
    const side = h('aside', { class: 'col' });
    const stock = id ? stockCard() : null;
    if (stock) side.append(stock);
    side.append(h('section', { class: 'card' }, h('h2', null, 'How it will look'), previewBox));
    if (!id) {
      side.append(h('section', { class: 'card small' }, h('h2', null, 'Easy tips'),
        h('p', null, 'Not in a list? Type the name and press “Add”, or use “+ Add new”.'),
        h('p', null, 'Left, right and center are separate items.'),
        h('p', null, '“Save and add next” keeps the car, category and brand.')));
    }
    updatePreview();
    asked = null; // after “Save and add next” the list has one more item
    lookUp();

    const actions = !id ? null : h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn outline only-small', onclick: () => stock.scrollIntoView({ behavior: 'smooth' }) }, 'Change stock'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => go(`add?copy=${id}`) }, 'Copy this item'),
      OPPOSITE[existing.side] ? h('button', { type: 'button', class: 'btn quiet', onclick: () => go(`add?copy=${id}&flip=1`) }, 'Copy for the other side') : null,
      user.role === 'owner' ? h('button', { type: 'button', class: 'btn danger', onclick: toggleHidden }, existing.hidden ? 'Show in list again' : 'Hide item') : null);

    const head = h('div', { class: 'head' },
      h('div', null, h('h1', null, id ? title(existing) : 'Add a new item'), h('p', { class: 'muted' }, id ? `${existing.sku}${existing.hidden ? ' · Hidden' : ''}` : 'Fill five short steps, then save')),
      actions);
    const flipped = !id && flip ? h('p', { class: 'notice' }, `Now adding the ${state.side === 'left' ? 'Left' : 'Right'} side. Check the price, enter the quantity and add its photo.`) : '';
    page.replaceChildren(head, flipped, h('div', { class: 'form-layout' }, form, side));
    return { part, carCombos };
  }

  function stockCard() {
    const list = h('div', null, moveList(history));
    return h('section', { class: 'card' }, h('h2', null, 'Stock'),
      h('p', { id: 'stock-badge' }, stockBadge(existing)),
      stockForm(id, async () => {
        const fresh = await api('GET', `/api/items/${id}`);
        existing.qty = fresh.item.qty;
        history = fresh.moves;
        list.replaceChildren(moveList(history));
        page.querySelector('#stock-badge').replaceChildren(stockBadge(existing));
        page.querySelector('#qty-now').textContent = number(existing.qty);
      }),
      h('h3', null, 'History'), list);
  }

  async function toggleHidden() {
    try {
      await api('POST', `/api/items/${id}/hidden`, { hidden: !existing.hidden });
      toast(existing.hidden ? 'Item is back in the list.' : 'Item hidden.');
      dirty = false;
      reload();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }

  // ---------- saving ----------
  function problems({ category, part, carCombos }, mark) {
    const found = [];
    if (!state.universal) {
      const rows = state.cars.map((c, i) => ({ ...c, i })).filter((c) => c.model_id || c.company_id || c.year_from || c.year_to);
      const missing = rows.length ? rows.filter((c) => !c.model_id) : [{ i: 0 }];
      for (const c of mark ? missing : []) {
        if (!carCombos[c.i]?.model.get()) carCombos[c.i]?.model.markInvalid();
        if (!c.company_id) carCombos[c.i]?.company.markInvalid();
      }
      if (missing.length) found.push('Choose the car company and model, or tick “Universal part”.');
      if (rows.some((c) => c.year_from && c.year_to && Number(c.year_from) > Number(c.year_to))) found.push('Years: “From” must not be after “To”.');
    }
    if (!state.part_id) {
      found.push('Choose or add the part name.');
      if (mark) part.markInvalid();
      if (mark && !state.category_id) category.markInvalid();
    }
    if (state.sell_price === '') found.push('Enter the selling price.');
    if (!id && state.qty === '') found.push('Enter the quantity (0 if you have none).');
    return found;
  }

  function showProblems(error, found) {
    error.replaceChildren(...found.map((t) => h('div', null, t)));
    error.hidden = !found.length;
  }

  function payload() {
    const { cars, category_id: _c, ...rest } = state;
    return {
      ...rest,
      fitments: state.universal ? [] : cars.filter((c) => c.model_id).map(({ model_id, year_from, year_to }) => ({ model_id, year_from, year_to })),
    };
  }

  /** Saves a new or edited item. If it would make a double, asks first. */
  async function saveItem(data) {
    const send = async (body) => (await api(id ? 'PUT' : 'POST', id ? `/api/items/${id}` : '/api/items', body)).item;
    try {
      return await send(data);
    } catch (err) {
      const same = err.data?.duplicate;
      if (err.status !== 409 || !same) throw err;
      const answer = await ask({
        heading: 'This item is already in your list',
        message: `${same.sku}: ${title(same)}, ${number(same.qty)} in stock, ${money(same.sell_price)}.`,
        buttons: [{ label: 'Open that item', value: 'open' }, { label: id ? 'Save anyway' : 'Save as a new item', value: 'force', kind: 'outline' }, { label: 'Go back', value: null, kind: 'quiet' }],
      });
      if (answer === 'open') { dirty = false; go(`item/${same.id}`); return null; }
      if (answer === 'force') return send({ ...data, force: true });
      return null;
    }
  }

  async function savePhotos(itemId) {
    try {
      for (const photoId of removed) await api('DELETE', `/api/items/${itemId}/photos/${photoId}`);
      for (const photo of newPhotos) await api('POST', `/api/items/${itemId}/photos`, photo.blob);
    } catch (err) {
      toast(`The item is saved, but a photo was not: ${err.message}`, 'bad');
    }
    for (const photo of newPhotos) URL.revokeObjectURL(photo.url);
    newPhotos = [];
    removed = new Set();
  }

  async function save(mode, parts) {
    const { error, buttonEls } = parts;
    if (saving) return;
    error.hidden = true;
    const found = problems(parts, true);
    error.dataset.form = found.length ? '1' : '';
    if (found.length) return showProblems(error, found);
    saving = true;
    buttonEls.forEach((b) => { b.disabled = true; });
    try {
      const item = await saveItem(payload());
      if (!item) return;
      await savePhotos(item.id);
      dirty = false;
      if (id) { toast('Changes saved.'); reload(); return; }
      toast(`Saved ${item.sku}: ${title(item)}.`);
      if (mode === 'done') go('items');
      else if (mode === 'side') go(`add?copy=${item.id}&flip=1`);
      else {
        // Keep what the next item usually shares.
        const keep = { cars: state.cars.map((c) => ({ ...c })), universal: state.universal, category_id: state.category_id, brand_id: state.brand_id, country_id: state.country_id, quality: state.quality, unit: state.unit };
        state = { ...stateFrom(null), ...keep };
        const built = build();
        window.scrollTo(0, 0);
        built.part.input.focus();
      }
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      saving = false;
      buttonEls.forEach((b) => { b.disabled = false; });
    }
  }

  build();
  return { el: page, dirty: () => dirty };
}
