import * as migration_20261014_140221_initial from './20261014_140221_initial';
import * as migration_20261014_203518_etb_currency from './20261014_203518_etb_currency';

export const migrations = [
  {
    up: migration_20261014_140221_initial.up,
    down: migration_20261014_140221_initial.down,
    name: '20261014_140221_initial',
  },
  {
    up: migration_20261014_203518_etb_currency.up,
    down: migration_20261014_203518_etb_currency.down,
    name: '20261014_203518_etb_currency'
  },
];
