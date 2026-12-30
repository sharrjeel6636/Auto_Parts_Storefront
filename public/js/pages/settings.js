// Shop name, passwords, staff accounts and safety copies.
import { h, api, toast, ask, seg, field } from '../ui.js';

export async function settingsPage({ user, shop, setShop }) {
  const owner = user.role === 'owner';

  const submit = (fields, label, action) => {
    const form = h('form', { class: 'stack', novalidate: true }, fields, h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'btn' }, label)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await action(form);
      } catch (err) {
        toast(err.message, 'bad');
      }
    });
    return form;
  };
  const card = (heading, ...children) => h('section', { class: 'card' }, h('h2', null, heading), ...children);
  const password = (auto) => h('input', { type: 'password', autocomplete: auto, maxlength: 200 });

  // shop name
  const shopName = h('input', { type: 'text', maxlength: 40, value: shop });
  const shopCard = card('Shop name', submit(field('Shown at the top of the panel', shopName), 'Save name', async () => {
    await api('PUT', '/api/settings', { shop_name: shopName.value });
    setShop(shopName.value.trim());
    toast('Shop name saved.');
  }));

  // my password
  const current = password('current-password');
  const next = password('new-password');
  const passwordCard = card('Change my password', submit([field('Current password', current), field('New password', next, { hint: 'At least 8 letters or numbers' })], 'Change password', async (form) => {
    await api('POST', '/api/password', { current: current.value, next: next.value });
    form.reset();
    toast('Password changed.');
  }));

  // the public website
  const shopInput = (extra) => h('input', { type: 'text', ...extra });
  const site = {
    open: h('input', { type: 'checkbox' }), cod: h('input', { type: 'checkbox' }),
    whatsapp: shopInput({ type: 'tel', maxlength: 25, placeholder: '0300 1234567' }), phone: shopInput({ maxlength: 40, placeholder: 'Optional' }),
    address: shopInput({ maxlength: 200, placeholder: 'Optional' }), hours: shopInput({ maxlength: 100, placeholder: 'e.g. Monday to Saturday, 10 am to 8 pm' }),
    delivery: shopInput({ type: 'number', min: 0, step: 1, inputmode: 'numeric', placeholder: 'Empty: told on the phone' }),
  };
  function fillSite(s) {
    site.open.checked = s.open;
    site.cod.checked = s.cod;
    site.whatsapp.value = s.whatsapp ? `0${s.whatsapp.slice(2)}` : '';
    for (const key of ['phone', 'address', 'hours']) site[key].value = s[key];
    site.delivery.value = s.delivery ?? '';
  }
  const siteCard = card('Website for customers',
    h('p', { class: 'muted small' }, 'Address: ', h('a', { href: '/shop', target: '_blank' }, `${location.host}/shop`), '. While it is closed, only people logged in here can see it.'),
    submit([
      h('label', { class: 'check' }, site.open, h('strong', null, 'Website is open for everyone')),
      field('WhatsApp number', site.whatsapp), field('Phone shown on the website', site.phone), field('Shop address', site.address), field('Opening hours', site.hours),
      h('label', { class: 'check' }, site.cod, 'Customers can order with Cash on Delivery'),
      field('Delivery charges (Rs.)', site.delivery)], 'Save website', async () => {
      const body = Object.fromEntries(Object.entries(site).map(([key, el]) => [key, el.type === 'checkbox' ? el.checked : el.value]));
      fillSite(await api('PUT', '/api/settings/shop', body));
      toast(body.open ? 'Saved. The website is open.' : 'Saved. The website is closed.');
    }));

  // accounts
  const staffList = h('div', { class: 'lines' });
  async function drawStaff() {
    const { users } = await api('GET', '/api/users');
    const first = Math.min(...users.filter((u) => u.role === 'owner').map((u) => u.id));
    staffList.replaceChildren(...users.map((u) => h('div', { class: 'line account' },
      h('span', { class: 'grow' }, h('strong', null, u.name), h('div', { class: 'small muted' }, `User name: ${u.username} · ${u.id === first ? 'First owner' : u.role === 'owner' ? 'Owner' : 'Staff'}${u.active ? '' : ' · Turned off'}`)),
      u.id === first || u.id === user.id ? null : h('div', { class: 'cell-actions' },
        h('button', { type: 'button', class: 'btn quiet small', onclick: () => change(u) }, u.role === 'owner' ? 'Make staff' : 'Make owner'),
        h('button', { type: 'button', class: 'btn quiet small', onclick: () => reset(u) }, 'New password'),
        h('button', { type: 'button', class: 'btn quiet small', onclick: () => toggle(u) }, u.active ? 'Turn off' : 'Turn on')))));
  }
  async function change(u) {
    const role = u.role === 'owner' ? 'staff' : 'owner';
    const yes = await ask({
      heading: role === 'owner' ? `Make ${u.name} an owner?` : `Make ${u.name} staff?`,
      message: role === 'owner' ? 'An owner sees buying prices and profit, can hide items, change settings and add accounts. Your own first owner account stays protected.' : 'Staff cannot see buying prices or profit, or change settings.',
      buttons: [{ label: role === 'owner' ? 'Make owner' : 'Make staff', value: true }, { label: 'Cancel', value: false, kind: 'quiet' }],
    });
    if (!yes) return;
    try {
      await api('PATCH', `/api/users/${u.id}`, { role });
      toast('Saved.');
      await drawStaff();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }
  async function toggle(u) {
    try {
      await api('PATCH', `/api/users/${u.id}`, { active: !u.active });
      await drawStaff();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }
  async function reset(u) {
    const input = password('new-password');
    const yes = await ask({ heading: `New password for ${u.name}`, message: field('New password', input, { hint: 'At least 8 letters or numbers' }), buttons: [{ label: 'Save', value: true }, { label: 'Cancel', value: false, kind: 'quiet' }] });
    if (!yes) return;
    try {
      await api('PATCH', `/api/users/${u.id}`, { password: input.value });
      toast('Password saved.');
    } catch (err) {
      toast(err.message, 'bad');
    }
  }
  const person = h('input', { type: 'text', maxlength: 40, autocomplete: 'off' });
  const username = h('input', { type: 'text', maxlength: 30, autocomplete: 'off' });
  const secret = password('new-password');
  let role = 'staff';
  const staffCard = card('Accounts',
    h('p', { class: 'muted small' }, 'Staff can add items, make bills, handle orders and change stock. They cannot see buying prices or profit, hide or rename things, or download data. An owner can do everything.'),
    staffList,
    submit([seg('Kind of account', [['staff', 'Staff'], ['owner', 'Owner']], role, (v) => { role = v; }), h('div', { class: 'row' }, field('Name', person), field('User name', username), field('Password', secret))], 'Add account', async (form) => {
      await api('POST', '/api/users', { name: person.value, username: username.value, password: secret.value, role });
      form.reset();
      role = 'staff';
      form.querySelector('input[value=staff]').checked = true;
      toast('Account added.');
      await drawStaff();
    }));

  // safety copies
  const photoNote = h('p', { class: 'small muted' });
  const backupCard = card('Safety copies',
    h('p', null, 'Your data is kept in the online database. The free database plan can only go back a few hours after a mistake.'),
    h('p', null, h('strong', null, 'Every week: '), 'download a backup file and keep it in Google Drive or on a USB drive. Photos are not inside the file.'),
    h('div', { class: 'actions' },
      h('a', { class: 'btn outline', href: '/api/export/backup' }, 'Download backup file'),
      h('a', { class: 'btn outline', href: '/api/export/items.csv' }, 'Download items for Excel')),
    photoNote);

  if (owner) {
    await drawStaff();
    fillSite(await api('GET', '/api/settings/shop'));
    const photos = await api('GET', '/api/storage');
    const mb = (bytes) => Math.round(bytes / 1048576);
    photoNote.textContent = photos.kind === 'storage'
      ? 'Photos are kept in file storage.'
      : `Photos are kept in the database: ${mb(photos.used)} MB of ${mb(photos.limit)} MB used.`;
  }

  return {
    el: h('div', { class: 'stack' },
      h('div', { class: 'head' }, h('h1', null, 'Settings')),
      h('div', { class: 'two' },
        h('div', { class: 'col' }, owner ? [shopCard, siteCard] : null, passwordCard),
        owner ? h('div', { class: 'col' }, staffCard, backupCard) : null)),
  };
}
