// The lists (categories, cars, brands ...) kept in memory while a page is open.
import { api } from './ui.js';

export const lists = { categories: [], partNames: [], companies: [], models: [], brands: [], countries: [] };

export async function loadLists() {
  Object.assign(lists, await api('GET', '/api/lists'));
}

/** Adds an entry (or finds the same name) and returns its id. */
export async function addEntry(type, name, extra = {}) {
  const { entry } = await api('POST', `/api/lists/${type}`, { name, ...extra });
  const at = lists[type].findIndex((e) => e.id === entry.id);
  if (at >= 0) lists[type][at] = entry;
  else {
    lists[type].push(entry);
    lists[type].sort((a, b) => a.name.localeCompare(b.name));
  }
  return entry.id;
}

export const byId = (type, id) => lists[type].find((e) => e.id === id);
