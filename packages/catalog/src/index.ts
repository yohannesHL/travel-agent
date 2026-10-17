import type { Destination, Locale } from '@travel/contracts';

export { serviceDiscovery, travelImages } from './discovery';

const photos = {
  bali: 'photo-1537996194471-e657df975ab4',
  japan: 'photo-1493976040374-85c8e12f0c0e',
  italy: 'photo-1516483638261-f4dbaf036963',
  morocco: 'photo-1489749798305-4fea3ae63d43',
  portugal: 'photo-1555881400-74d7acaacd8b',
  iceland: 'photo-1476610182048-b716b8518aae',
};
const image = (key: keyof typeof photos) =>
  `https://images.unsplash.com/${photos[key]}?auto=format&fit=crop&w=1400&q=85`;

const en: Destination[] = [
  {
    slug: 'bali',
    name: 'Bali, at your own pace',
    country: 'Indonesia',
    region: 'asia',
    summary: 'Quiet temples, emerald terraces, and a little time for yourself.',
    description:
      'Find a slower rhythm between Ubud and the coast. Walk through rice terraces, spend a morning with local makers, and leave your afternoons open for whatever comes next.',
    image: image('bali'),
    imageAlt: 'A traditional Balinese gateway surrounded by greenery',
    durationDays: 7,
    price: { amount: 129000, currency: 'GBP' },
    tags: ['Slow travel', 'Nature'],
    highlights: [
      'Walk the rice terraces',
      'Discover the temples of Ubud',
      'A day by the Indian Ocean',
    ],
  },
  {
    slug: 'kyoto',
    name: 'The quieter side of Japan',
    country: 'Japan',
    region: 'asia',
    summary: 'Lantern-lit lanes and gardens worth getting lost in.',
    description:
      'A thoughtful introduction to Kyoto and its surroundings. Meet the city early, explore its food markets, and take the train into the hills for a change of perspective.',
    image: image('japan'),
    imageAlt: 'Traditional Japanese architecture overlooking a historic street',
    durationDays: 10,
    price: { amount: 245000, currency: 'GBP' },
    tags: ['Culture', 'Food'],
    highlights: [
      'Early morning in Arashiyama',
      'Taste your way through Nishiki',
      'Tea and a garden walk',
    ],
  },
  {
    slug: 'italian-riviera',
    name: 'Days along the Riviera',
    country: 'Italy',
    region: 'europe',
    summary: 'Salt in the air. Something delicious around every corner.',
    description:
      'Base yourself on the Ligurian coast and explore colourful villages by train and on foot. Make room for long lunches, coastal paths, and unhurried evenings by the water.',
    image: image('italy'),
    imageAlt: 'Colourful Italian coastal village above the Mediterranean',
    durationDays: 6,
    price: { amount: 115000, currency: 'GBP' },
    tags: ['Coast', 'Food'],
    highlights: [
      'Walk between coastal villages',
      'A Ligurian cooking afternoon',
      'Sunset at the harbour',
    ],
  },
  {
    slug: 'marrakech',
    name: 'Beyond the medina',
    country: 'Morocco',
    region: 'africa',
    summary: 'Courtyard mornings and the wide-open Atlas Mountains.',
    description:
      'Discover the craft and colour of Marrakech before heading into the mountains. Stay in a small riad, visit artisans, and enjoy generous meals that bring people together.',
    image: image('morocco'),
    imageAlt: 'Warm terracotta buildings in Morocco',
    durationDays: 5,
    price: { amount: 89000, currency: 'GBP' },
    tags: ['Culture', 'Adventure'],
    highlights: [
      'Explore the medina with a local',
      'An Atlas Mountains day trip',
      'Cook a seasonal Moroccan meal',
    ],
  },
  {
    slug: 'lisbon',
    name: 'A long weekend in Lisbon',
    country: 'Portugal',
    region: 'europe',
    summary: 'Hillside neighbourhoods, ocean air, and one more pastel de nata.',
    description:
      'Discover Lisbon through its neighbourhoods, from the narrow streets of Alfama to riverside cafés. Leave a day for the Atlantic coast and another for doing very little.',
    image: image('portugal'),
    imageAlt: 'Lisbon rooftops and colourful streets',
    durationDays: 4,
    price: { amount: 69000, currency: 'GBP' },
    tags: ['City break', 'Food'],
    highlights: [
      'Walk the lanes of Alfama',
      'Take the train to the coast',
      'An evening of Portuguese food',
    ],
  },
  {
    slug: 'iceland',
    name: 'A little closer to the wild',
    country: 'Iceland',
    region: 'europe',
    summary: 'Waterfalls, black-sand beaches, and roads less hurried.',
    description:
      'Follow the south coast at a comfortable pace. Stop for waterfalls, coastal walks and a warm soak, with time in each day to take the unexpected turn.',
    image: image('iceland'),
    imageAlt: 'A waterfall cascading through a green Icelandic landscape',
    durationDays: 8,
    price: { amount: 189000, currency: 'GBP' },
    tags: ['Nature', 'Adventure'],
    highlights: [
      'Follow the south-coast waterfalls',
      'Walk a black-sand beach',
      'Soak in a geothermal pool',
    ],
  },
];
const french = [
  {
    name: 'Bali, à votre rythme',
    country: 'Indonésie',
    summary: 'Temples paisibles, rizières émeraude et du temps pour vous.',
    description:
      'Trouvez un rythme plus doux entre Ubud et la côte. Promenez-vous dans les rizières, rencontrez les artisans et gardez vos après-midi libres.',
    tags: ['Voyage lent', 'Nature'],
    highlights: [
      'Marcher dans les rizières',
      'Découvrir les temples d’Ubud',
      'Une journée au bord de l’océan Indien',
    ],
    imageAlt: 'Une porte balinaise traditionnelle au milieu de la verdure',
  },
  {
    name: 'Le Japon en toute sérénité',
    country: 'Japon',
    summary: 'Ruelles éclairées de lanternes et jardins où flâner.',
    description:
      'Découvrez Kyoto et ses environs en douceur. Explorez les marchés et prenez le train vers les collines pour changer de perspective.',
    tags: ['Culture', 'Gastronomie'],
    highlights: [
      'Arashiyama au petit matin',
      'Déguster les spécialités de Nishiki',
      'Un thé et une promenade au jardin',
    ],
    imageAlt: 'Architecture japonaise traditionnelle sur une rue historique',
  },
  {
    name: 'Quelques jours sur la Riviera',
    country: 'Italie',
    summary: 'L’air marin et de belles saveurs à chaque coin de rue.',
    description:
      'Explorez les villages colorés de la côte ligure à pied et en train. Prenez le temps de déjeuner et de profiter de soirées au bord de l’eau.',
    tags: ['Côte', 'Gastronomie'],
    highlights: [
      'Marcher entre les villages côtiers',
      'Un atelier de cuisine ligure',
      'Coucher de soleil au port',
    ],
    imageAlt: 'Village italien coloré au-dessus de la Méditerranée',
  },
  {
    name: 'Au-delà de la médina',
    country: 'Maroc',
    summary: 'Matinées dans un riad et grands espaces de l’Atlas.',
    description:
      'Découvrez les couleurs de Marrakech avant de partir en montagne. Rencontrez les artisans et partagez des repas généreux.',
    tags: ['Culture', 'Aventure'],
    highlights: [
      'Explorer la médina avec un guide local',
      'Une journée dans l’Atlas',
      'Cuisiner un repas marocain de saison',
    ],
    imageAlt: 'Bâtiments aux couleurs chaudes au Maroc',
  },
  {
    name: 'Une escapade à Lisbonne',
    country: 'Portugal',
    summary: 'Quartiers perchés, air marin et un dernier pastel de nata.',
    description:
      'Découvrez les quartiers de Lisbonne, des ruelles d’Alfama aux cafés du fleuve. Gardez une journée pour la côte atlantique.',
    tags: ['Escapade urbaine', 'Gastronomie'],
    highlights: [
      'Flâner dans les ruelles d’Alfama',
      'Prendre le train vers la côte',
      'Une soirée de cuisine portugaise',
    ],
    imageAlt: 'Toits et rues colorées de Lisbonne',
  },
  {
    name: 'Au plus près de la nature',
    country: 'Islande',
    summary: 'Cascades, plages de sable noir et routes tranquilles.',
    description:
      'Parcourez la côte sud à votre rythme. Faites une pause près des cascades, marchez sur la côte et profitez d’un bain chaud.',
    tags: ['Nature', 'Aventure'],
    highlights: ['Les cascades de la côte sud', 'Une plage de sable noir', 'Un bain géothermal'],
    imageAlt: 'Une cascade dans un paysage islandais verdoyant',
  },
];

export function getDemoDestinations(locale: Locale = 'en'): Destination[] {
  return structuredClone(
    en.map((item, index) => (locale === 'fr' ? { ...item, ...french[index] } : item)),
  );
}
