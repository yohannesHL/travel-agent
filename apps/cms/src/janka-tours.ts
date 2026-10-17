/** Editorial source snapshot, read from the rendered official site on 2026-10-17.
 * Prices, inclusions, capacity and unpublished itinerary days are intentionally not invented.
 */
export const jankaTours = [
  {
    slug: 'bahir-dar',
    source: 'https://jankaexpress.com/tour-packages/Tour/2',
    image:
      'https://res.cloudinary.com/dlgfl65y2/image/upload/v1785315830/packages/oqlgch3jkxec50z9sb9i.jpg',
    durationDays: 6,
    region: 'africa' as const,
    searchTerms: ['Bahir Dar', 'Bahar Dar', 'Lake Tana', 'Ethiopia', 'Éthiopie', 'BJR'],
    en: {
      name: 'Bahir Dar',
      country: 'Ethiopia',
      location: 'Bahir Dar',
      summary: 'Six days in Bahir Dar, with Lake Tana and its monasteries.',
      description:
        'A six-day journey to Bahir Dar. Day 1 starts in Addis Ababa, at Bole. Day 2 explores Lake Tana and its monasteries.',
      imageAlt: 'Bahir Dar tour from Janka Express',
      tags: ['Ethiopia', 'Tour'],
      highlights: ['Day 1: Departure from Addis Ababa, Bole', 'Day 2: Lake Tana and monasteries'],
    },
    fr: {
      name: 'Bahir Dar',
      country: 'Éthiopie',
      location: 'Bahir Dar',
      summary: 'Six jours à Bahir Dar, avec le lac Tana et ses monastères.',
      description:
        'Un circuit de six jours à Bahir Dar. Le premier jour commence à Addis-Abeba, à Bole. Le deuxième jour est consacré au lac Tana et à ses monastères.',
      imageAlt: 'Circuit à Bahir Dar de Janka Express',
      tags: ['Éthiopie', 'Circuit'],
      highlights: ['Jour 1 : Départ d’Addis-Abeba, Bole', 'Jour 2 : Lac Tana et monastères'],
    },
  },
  {
    slug: 'dubai',
    source: 'https://jankaexpress.com/tour-packages/Memoriable/1',
    image:
      'https://res.cloudinary.com/dlgfl65y2/image/upload/v1785100836/packages/mffpviy62yyapop1bxuv.jpg',
    durationDays: 5,
    region: 'asia' as const,
    searchTerms: ['Dubai', 'Dubaï', 'United Arab Emirates', 'UAE', 'DXB'],
    en: {
      name: 'Dubai',
      country: 'United Arab Emirates',
      location: 'Dubai',
      summary: 'Five days in Dubai, starting from Addis Ababa.',
      description:
        'A five-day Dubai package from Janka Express. The first day starts in Addis Ababa.',
      imageAlt: 'Dubai tour from Janka Express',
      tags: ['Dubai', 'City'],
      highlights: ['Day 1: Departure from Addis Ababa'],
    },
    fr: {
      name: 'Dubaï',
      country: 'Émirats arabes unis',
      location: 'Dubaï',
      summary: 'Cinq jours à Dubaï, au départ d’Addis-Abeba.',
      description:
        'Un séjour de cinq jours à Dubaï proposé par Janka Express. Le premier jour commence à Addis-Abeba.',
      imageAlt: 'Séjour à Dubaï de Janka Express',
      tags: ['Dubaï', 'Ville'],
      highlights: ['Jour 1 : Départ d’Addis-Abeba'],
    },
  },
  {
    slug: 'travel-ethiopia',
    source: 'https://jankaexpress.com/tour-packages/Vaccation/3',
    image:
      'https://res.cloudinary.com/fxrftdpz/image/upload/v1785566850/packages/mtsapdu9bcnnpnbjf1qg.jpg',
    durationDays: 5,
    region: 'africa' as const,
    searchTerms: ['Ethiopia', 'Éthiopie', 'Addis Ababa', 'Addis-Abeba', 'ADD'],
    en: {
      name: 'Travel Ethiopia',
      country: 'Ethiopia',
      location: 'Ethiopia',
      summary: 'Five days in Ethiopia, starting at Addis Ababa’s Bole Airport.',
      description:
        'A five-day Ethiopia package from Janka Express. Day 1 starts in Addis Ababa, at Bole Airport.',
      imageAlt: 'Travel Ethiopia package from Janka Express',
      tags: ['Ethiopia', 'Holiday'],
      highlights: ['Day 1: Addis Ababa, Bole Airport'],
    },
    fr: {
      name: 'Voyage en Éthiopie',
      country: 'Éthiopie',
      location: 'Éthiopie',
      summary: 'Cinq jours en Éthiopie, au départ de l’aéroport de Bole à Addis-Abeba.',
      description:
        'Un séjour de cinq jours en Éthiopie proposé par Janka Express. Le premier jour commence à Addis-Abeba, à l’aéroport de Bole.',
      imageAlt: 'Séjour en Éthiopie de Janka Express',
      tags: ['Éthiopie', 'Vacances'],
      highlights: ['Jour 1 : Addis-Abeba, aéroport de Bole'],
    },
  },
] as const;
