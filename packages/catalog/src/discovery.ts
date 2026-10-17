import type { Locale, ServiceKind } from '@travel/contracts';

type Text = Record<Locale, string>;
const text = (en: string, fr: string): Text => ({ en, fr });
const image = (id: string, en: string, fr: string) => ({
  url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=85`,
  alt: text(en, fr),
});
export const travelImages = {
  flight: image(
    'photo-1436491865332-7a61a109cc05',
    'Aircraft wing above the clouds',
    'Aile d’avion au-dessus des nuages',
  ),
  hotel: image(
    'photo-1611892440504-42a792e24d32',
    'A bright hotel room with a spacious double bed',
    'Chambre lumineuse avec un grand lit double',
  ),
  resort: image(
    'photo-1571896349842-33c89424de2d',
    'Resort swimming pool surrounded by palm trees',
    'Piscine entourée de palmiers',
  ),
  stay: image(
    'photo-1566073771259-6a8506099945',
    'Hotel terraces beside a swimming pool',
    'Terrasses d’hôtel au bord d’une piscine',
  ),
  car: image(
    'photo-1503376780353-7e6692767b70',
    'A silver sports car on the road',
    'Voiture de sport argentée sur la route',
  ),
  road: image(
    'photo-1449965408869-eaa3f722e40d',
    'View from the driver’s seat',
    'Vue depuis le siège du conducteur',
  ),
  passport: image(
    'photo-1488646953014-85cb44e25828',
    'Travel essentials arranged for a journey',
    'Accessoires préparés pour un voyage',
  ),
  bali: image(
    'photo-1537996194471-e657df975ab4',
    'A Balinese temple surrounded by greenery',
    'Temple balinais entouré de verdure',
  ),
  italy: image(
    'photo-1516483638261-f4dbaf036963',
    'Colourful village on the Italian coast',
    'Village coloré sur la côte italienne',
  ),
  london: image(
    'photo-1513635269975-59663e0ac1ad',
    'London skyline along the Thames',
    'Londres au bord de la Tamise',
  ),
  dubai: image('photo-1512453979798-5ea266f8880c', 'Dubai skyline', 'Panorama de Dubaï'),
  nature: image(
    'photo-1476610182048-b716b8518aae',
    'Waterfall in a green Icelandic landscape',
    'Cascade dans un paysage verdoyant d’Islande',
  ),
};
type Suggestion = {
  id: string;
  title: Text;
  caption: Text;
  image: typeof travelImages.hotel;
  values: Record<string, string>;
};
export const serviceDiscovery: Record<
  ServiceKind,
  {
    title: Text;
    image: typeof travelImages.hotel;
    heading: Text;
    suggestions: Suggestion[];
  }
> = {
  flights: {
    title: text('Where are you flying?', 'Où souhaitez-vous partir ?'),
    image: travelImages.flight,
    heading: text('Popular routes from Addis Ababa', 'Destinations au départ d’Addis-Abeba'),
    suggestions: [
      {
        id: 'london',
        title: text('London', 'Londres'),
        caption: text('ADD → LHR', 'ADD → LHR'),
        image: travelImages.london,
        values: { origin: 'ADD', destination: 'LHR' },
      },
      {
        id: 'dubai',
        title: text('Dubai', 'Dubaï'),
        caption: text('ADD → DXB', 'ADD → DXB'),
        image: travelImages.dubai,
        values: { origin: 'ADD', destination: 'DXB' },
      },
      {
        id: 'bali',
        title: text('Bali', 'Bali'),
        caption: text('ADD → DPS', 'ADD → DPS'),
        image: travelImages.bali,
        values: { origin: 'ADD', destination: 'DPS' },
      },
      {
        id: 'rome',
        title: text('Rome', 'Rome'),
        caption: text('ADD → FCO', 'ADD → FCO'),
        image: travelImages.italy,
        values: { origin: 'ADD', destination: 'FCO' },
      },
    ],
  },
  hotels: {
    title: text('Find a hotel', 'Trouvez un hôtel'),
    image: travelImages.stay,
    heading: text('Find your kind of stay', 'Un séjour à votre image'),
    suggestions: [
      {
        id: 'city',
        title: text('City stays', 'Séjours en ville'),
        caption: text('Addis Ababa · central hotels', 'Addis-Abeba · hôtels du centre'),
        image: travelImages.hotel,
        values: { destination: 'Addis Ababa', preference: 'premium' },
      },
      {
        id: 'resort',
        title: text('Poolside escapes', 'Au bord de la piscine'),
        caption: text('Dubai · resort stays', 'Dubaï · hôtels avec piscine'),
        image: travelImages.resort,
        values: { destination: 'Dubai', preference: 'luxury' },
      },
      {
        id: 'weekend',
        title: text('A weekend away', 'Une escapade le week-end'),
        caption: text('London · city breaks', 'Londres · courts séjours'),
        image: travelImages.london,
        values: { destination: 'London', preference: 'standard' },
      },
      {
        id: 'coast',
        title: text('By the coast', 'Au bord de la mer'),
        caption: text('Bali · beach hotels', 'Bali · hôtels de plage'),
        image: travelImages.bali,
        values: { destination: 'Bali', preference: 'premium' },
      },
    ],
  },
  tours: {
    title: text('Find your next tour', 'Trouvez votre prochain circuit'),
    image: travelImages.bali,
    heading: text('Featured tours', 'Circuits à découvrir'),
    suggestions: [],
  },
  cars: {
    title: text('A car for your journey', 'Une voiture pour votre voyage'),
    image: travelImages.road,
    heading: text('Choose how you travel', 'Voyagez à votre rythme'),
    suggestions: [
      {
        id: 'airport',
        title: text('Airport transfers', 'Transferts aéroport'),
        caption: text('From arrivals to your hotel', 'De l’aéroport à votre hôtel'),
        image: travelImages.flight,
        values: {
          pickup: 'Addis Ababa Bole Airport',
          dropoff: 'Addis Ababa city centre',
          driver: 'withDriver',
        },
      },
      {
        id: 'driver',
        title: text('With a driver', 'Avec chauffeur'),
        caption: text('City visits and day trips', 'Visites et excursions'),
        image: travelImages.road,
        values: { pickup: 'Addis Ababa', dropoff: 'Addis Ababa', driver: 'withDriver' },
      },
      {
        id: 'self',
        title: text('Self-drive', 'Sans chauffeur'),
        caption: text('Set your own schedule', 'Choisissez vos horaires'),
        image: travelImages.car,
        values: { pickup: 'Addis Ababa', dropoff: 'Addis Ababa', driver: 'selfDrive' },
      },
    ],
  },
  visa: {
    title: text('Visa & document services', 'Visa et documents'),
    image: travelImages.passport,
    heading: text('Choose your service', 'Choisissez votre accompagnement'),
    suggestions: [
      {
        id: 'application',
        title: text('Visa applications', 'Demandes de visa'),
        caption: text(
          'Application preparation and appointment support',
          'Préparation du dossier et du rendez-vous',
        ),
        image: travelImages.dubai,
        values: { assistance: 'visaApplication' },
      },
      {
        id: 'review',
        title: text('Document review', 'Vérification des documents'),
        caption: text(
          'Check your documents before submission',
          'Vérifiez votre dossier avant le dépôt',
        ),
        image: travelImages.passport,
        values: { assistance: 'documentReview' },
      },
      {
        id: 'documents',
        title: text('Document assistance', 'Aide documentaire'),
        caption: text('Help preparing your travel paperwork', 'Préparez vos documents de voyage'),
        image: travelImages.london,
        values: { assistance: 'documentAssistance' },
      },
    ],
  },
};
