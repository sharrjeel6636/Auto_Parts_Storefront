// Shop name, passwords, staff accounts and safety copies.
import { h, api, toast, ask, field } from '../ui.js';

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

  // staff
  const staffList = h('div', { class: 'lines' });
  async function drawStaff() {
    const { users } = await api('GET', '/api/users');
    const staff = users.filter((u) => u.role === 'staff');
    staffList.replaceChildren(...(staff.length ? staff.map((u) => h('div', { class: 'line' },
      h('span', { class: 'grow' }, h('strong', null, u.name), h('div', { class: 'small muted' }, `User name: ${u.username}${u.active ? '' : ' · Turned off'}`)),
      h('button', { type: 'button', class: 'btn quiet small', onclick: () => reset(u) }, 'New password'),
      h('button', { type: 'button', class: 'btn quiet small', onclick: () => toggle(u) }, u.active ? 'Turn off' : 'Turn on')))
      : [h('p', { class: 'muted' }, 'No staff accounts yet.')]));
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
  const staffCard = card('Staff accounts',
    h('p', { class: 'muted small' }, 'Staff can add items, add names to lists and change stock. They cannot see buying prices, hide or rename things, or download data.'),
    staffList,
    submit(h('div', { class: 'row' }, field('Name', person), field('User name', username), field('Password', secret)), 'Add staff account', async (form) => {
      await api('POST', '/api/users', { name: person.value, username: username.value, password: secret.value });
      form.reset();
      toast('Staff account added.');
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
        h('div', { class: 'col' }, owner ? shopCard : null, passwordCard),
        owner ? h('div', { class: 'col' }, backupCard, staffCard) : null)),
  };
}
