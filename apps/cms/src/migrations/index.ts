import * as migration_20261014_140221_initial from './20261014_140221_initial';
import * as migration_20261014_203518_etb_currency from './20261014_203518_etb_currency';
import * as migration_20261017_024045_service_listings from './20261017_024045_service_listings';
import * as migration_20261017_035031_backoffice_photos from './20261017_035031_backoffice_photos';

export const migrations = [
  {
    up: migration_20261014_140221_initial.up,
    down: migration_20261014_140221_initial.down,
    name: '20261014_140221_initial',
  },
  {
    up: migration_20261014_203518_etb_currency.up,
    down: migration_20261014_203518_etb_currency.down,
    name: '20261014_203518_etb_currency',
  },
  {
    up: migration_20261017_024045_service_listings.up,
    down: migration_20261017_024045_service_listings.down,
    name: '20261017_024045_service_listings',
  },
  {
    up: migration_20261017_035031_backoffice_photos.up,
    down: migration_20261017_035031_backoffice_photos.down,
    name: '20261017_035031_backoffice_photos'
  },
];
