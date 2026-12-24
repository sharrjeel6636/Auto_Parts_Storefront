import * as migration_20261224_081650_initial from './20261224_081650_initial';

export const migrations = [
  {
    up: migration_20261224_081650_initial.up,
    down: migration_20261224_081650_initial.down,
    name: '20261224_081650_initial'
  },
];
