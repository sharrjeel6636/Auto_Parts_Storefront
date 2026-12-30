// First-time setup and login.
import { h, api, field } from '../ui.js';

function gate(heading, intro, fields, label, action) {
  const error = h('div', { class: 'error-box', role: 'alert', hidden: true });
  const button = h('button', { type: 'submit', class: 'btn' }, label);
  const form = h('form', { novalidate: true }, h('h1', null, heading), h('p', { class: 'muted' }, intro), fields, error, button);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    button.disabled = true;
    try {
      await action();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
      button.disabled = false;
    }
  });
  return h('div', { class: 'gate' }, form);
}

const text = (auto, max) => h('input', { type: 'text', autocomplete: auto, maxlength: max, autocapitalize: 'none' });
const secret = (auto) => h('input', { type: 'password', autocomplete: auto, maxlength: 200 });

export function loginPage({ shop, done }) {
  const username = text('username', 30);
  const password = secret('current-password');
  return gate(shop, 'Admin panel. Only for the shop owner and staff.',
    [field('User name', username), field('Password', password)], 'Log in', async () => {
      await api('POST', '/api/login', { username: username.value, password: password.value });
      await done();
    });
}

export function setupPage({ needsCode, codeReady, done }) {
  const shop = text('organization', 40);
  const person = text('name', 40);
  const username = text('username', 30);
  const password = secret('new-password');
  const again = secret('new-password');
  const code = secret('off');
  return gate('Welcome', 'This is the first start. Create the owner account.',
    [
      field('Shop name', shop),
      field('Your name', person),
      field('User name', username, { hint: 'You will type this to log in' }),
      field('Password', password, { hint: 'At least 8 letters or numbers. Write it down somewhere safe.' }),
      field('Password again', again),
      needsCode ? field('Setup code', code, { hint: codeReady ? 'From Vercel: Project Settings, General, Project ID. Or your own SETUP_CODE.' : 'Not ready yet: add SETUP_CODE in Vercel (Settings, Environment Variables), then redeploy.' }) : null,
    ], 'Create account', async () => {
      if (password.value !== again.value) throw new Error('The two passwords are not the same.');
      await api('POST', '/api/setup', { shop_name: shop.value, name: person.value, username: username.value, password: password.value, code: code.value });
      await done();
    });
}
