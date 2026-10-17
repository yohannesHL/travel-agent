import { type ServiceListing, serviceListingSchema } from '@travel/contracts';
import { travelImages } from './discovery';
import { legacyServiceListings } from './legacy-listings';

const text = (en: string, fr: string) => ({ en, fr });
// Agency catalogue examples inspired by the supplied Janka profile; not contracted supplier rates.
export function sampleServiceListings(): ServiceListing[] {
  const updates: Record<string, Partial<ServiceListing>> = {
    'hotels-city': {
      title: text('Bole Business Hotel · Deluxe King', 'Bole Business Hotel · Chambre Deluxe King'),
      description: text(
        'A king room for two in Addis Ababa’s Bole district. Breakfast, Wi-Fi and workspace included. Airport transfers can be booked separately. Check-in from 14:00; check-out by 12:00.',
        'Chambre king pour deux dans le quartier de Bole à Addis-Abeba. Petit-déjeuner, Wi-Fi et espace de travail inclus. Transfert aéroport en supplément. Arrivée dès 14 h ; départ avant 12 h.',
      ),
      capacity: 2,
      searchTerms: ['Addis Ababa', 'Addis-Abeba', 'Bole', 'ADD'],
    },
    'hotels-resort': {
      title: text('Dubai Marina Suites · One Bedroom', 'Dubai Marina Suites · Une chambre'),
      description: text(
        'A one-bedroom serviced apartment for up to three guests. Kitchenette, Wi-Fi, pool and weekly housekeeping included. Meals, transfers and local tourism charges are separate.',
        'Appartement avec une chambre pour trois personnes. Kitchenette, Wi-Fi, piscine et ménage hebdomadaire inclus. Repas, transferts et taxes touristiques en supplément.',
      ),
      image: travelImages.resort,
      capacity: 3,
      searchTerms: ['Dubai', 'Dubaï', 'DXB', 'Marina'],
    },
    'hotels-weekend': {
      title: text(
        'London City Rooms · Classic Double',
        'London City Rooms · Chambre double classique',
      ),
      description: text(
        'A double room for two with en-suite bathroom, Wi-Fi and daily housekeeping. A convenient base for business meetings or a city break. Breakfast and airport transfers are available separately.',
        'Chambre double pour deux avec salle de bains privée, Wi-Fi et ménage quotidien. Un pied-à-terre pour les affaires ou un séjour urbain. Petit-déjeuner et transferts en supplément.',
      ),
      image: travelImages.hotel,
      capacity: 2,
      searchTerms: ['London', 'Londres', 'LHR'],
    },
    'hotels-coast': {
      title: text(
        'Bali Garden Retreat · Poolside Room',
        'Bali Garden Retreat · Chambre côté piscine',
      ),
      description: text(
        'A poolside double room for two with breakfast, Wi-Fi and garden access. Ideal for a relaxed stay between cultural visits and beach days. Flights and airport transfers are separate.',
        'Chambre double côté piscine pour deux, avec petit-déjeuner, Wi-Fi et accès au jardin. Pour alterner visites culturelles et détente à la plage. Vols et transferts en supplément.',
      ),
      image: travelImages.stay,
      capacity: 2,
      searchTerms: ['Bali', 'Denpasar', 'DPS', 'Indonesia', 'Indonésie'],
    },
    'cars-airport': {
      title: text('Airport transfers · Bole sedan', 'Transferts aéroport · Berline à Bole'),
      description: text(
        'A private sedan transfer between Bole airport and your Addis Ababa hotel. Driver, fuel and airport parking included; up to three passengers and two standard suitcases. Price covers one vehicle and one transfer.',
        'Transfert privé en berline entre l’aéroport de Bole et votre hôtel à Addis-Abeba. Chauffeur, carburant et parking inclus ; trois passagers et deux valises standard. Tarif par véhicule et par trajet.',
      ),
      priceUnit: 'booking',
      unitPrice: { amount: 250000, currency: 'ETB' },
      capacity: 3,
    },
    'cars-driver': {
      title: text(
        'Addis city hire · Sedan with driver',
        'Location à Addis · Berline avec chauffeur',
      ),
      description: text(
        'A comfortable sedan for meetings or city sightseeing, with a professional driver. Up to eight hours and 100 km within Addis Ababa per day; fuel included. Extra hours, parking and out-of-city travel are separate.',
        'Berline avec chauffeur pour réunions ou visites. Jusqu’à huit heures et 100 km par jour dans Addis-Abeba ; carburant inclus. Heures supplémentaires, parking et trajets hors ville en supplément.',
      ),
      unitPrice: { amount: 650000, currency: 'ETB' },
      capacity: 3,
    },
    'cars-self': {
      title: text(
        'Executive self-drive · Premium coupe',
        'Location sans chauffeur · Coupé premium',
      ),
      description: text(
        'A premium automatic coupe for two travellers. Daily rental includes 150 km; fuel, security deposit and additional mileage are separate. A valid driving licence and rental-provider approval are required.',
        'Coupé automatique premium pour deux voyageurs. Location journalière avec 150 km inclus ; carburant, caution et kilomètres supplémentaires en supplément. Permis valide et accord du loueur requis.',
      ),
      unitPrice: { amount: 1200000, currency: 'ETB' },
      capacity: 2,
    },
    'visa-application': {
      title: text('Tourist & business visa support', 'Accompagnement visa tourisme et affaires'),
      description: text(
        'One traveller’s application preparation: destination checklist, form completion and appointment guidance. Embassy fees, translations and courier charges are separate. The service covers application support, not a visa decision.',
        'Préparation du dossier d’un voyageur : liste des pièces, formulaire et orientation pour le rendez-vous. Frais consulaires, traductions et envois en supplément. Accompagnement du dossier, sans décision sur le visa.',
      ),
      unitPrice: { amount: 650000, currency: 'ETB' },
      capacity: 1,
    },
    'visa-review': {
      title: text('Document review', 'Vérification des documents'),
      description: text(
        'A pre-submission review for one traveller: names, dates, form completeness and supporting-document checklist. Includes a written correction list and one follow-up review. Translation and embassy fees are separate.',
        'Vérification avant dépôt pour un voyageur : noms, dates, formulaire et pièces justificatives. Liste des corrections et une seconde vérification incluses. Traductions et frais consulaires en supplément.',
      ),
      unitPrice: { amount: 250000, currency: 'ETB' },
      capacity: 1,
    },
    'visa-documents': {
      title: text(
        'Embassy appointment & form assistance',
        'Aide aux rendez-vous consulaires et formulaires',
      ),
      description: text(
        'Help organising one traveller’s paperwork, completing application forms and using the embassy’s appointment system. Includes a preparation checklist. Appointment availability and government fees are outside the service fee.',
        'Aide au classement des pièces, aux formulaires et à l’utilisation du système de rendez-vous consulaire pour un voyageur. Liste de préparation incluse. Disponibilité des rendez-vous et frais officiels hors forfait.',
      ),
      unitPrice: { amount: 350000, currency: 'ETB' },
      capacity: 1,
    },
  };
  const listings = legacyServiceListings().map((listing) => ({
    ...listing,
    ...updates[listing.id],
  }));
  for (const listing of listings) {
    if (listing.service !== 'tours') continue;
    const routes: Record<string, [string, string]> = {
      'tours-bali': [
        'Ubud temples, rice terraces and a coastal stay',
        'temples d’Ubud, rizières et séjour sur la côte',
      ],
      'tours-kyoto': [
        'Kyoto temples, neighbourhood walks and a tea experience',
        'temples de Kyoto, promenades de quartier et découverte du thé',
      ],
      'tours-italian-riviera': [
        'coastal villages, local markets and time by the sea',
        'villages côtiers, marchés locaux et détente en bord de mer',
      ],
      'tours-marrakech': [
        'the medina, gardens and an Atlas foothills excursion',
        'la médina, les jardins et une excursion au pied de l’Atlas',
      ],
      'tours-lisbon': [
        'historic neighbourhoods, Belém and a day in Sintra',
        'quartiers historiques, Belém et une journée à Sintra',
      ],
      'tours-iceland': [
        'Reykjavík, the Golden Circle and the south coast',
        'Reykjavík, le Cercle d’Or et la côte sud',
      ],
    };
    const route = routes[listing.id];
    if (!route) continue;
    listing.description = text(
      `${listing.durationDays} days / ${listing.durationDays - 1} nights exploring ${route[0]}. Twin-share accommodation, breakfast, arrival transfer and scheduled guided visits included. International flights, visas, travel insurance and personal expenses are separate. Price per traveller.`,
      `${listing.durationDays} jours / ${listing.durationDays - 1} nuits pour découvrir ${route[1]}. Hébergement en chambre partagée à deux, petit-déjeuner, transfert à l’arrivée et visites guidées prévues inclus. Vols internationaux, visas, assurance et dépenses personnelles en supplément. Tarif par voyageur.`,
    );
    listing.capacity = 12;
  }
  const visa = listings.find((listing) => listing.id === 'visa-application');
  const car = listings.find((listing) => listing.id === 'cars-driver');
  if (visa)
    listings.push(
      {
        ...visa,
        id: 'visa-student',
        title: text('Student visa preparation', 'Préparation du visa étudiant'),
        description: text(
          'Personal assistance organising admission, funding and accommodation documents, completing forms and preparing for an appointment. One application review and one follow-up included. Embassy, translation and tuition fees are separate.',
          'Aide à l’organisation des documents d’admission, de financement et de logement, aux formulaires et à la préparation du rendez-vous. Vérification et suivi inclus. Frais consulaires, traductions et scolarité en supplément.',
        ),
        unitPrice: { amount: 850000, currency: 'ETB' },
        sortOrder: 3,
      },
      {
        ...visa,
        id: 'visa-medical',
        title: text('Medical travel documentation', 'Documents pour voyage médical'),
        description: text(
          'Assistance organising appointment confirmations, travel forms and supporting paperwork for one traveller seeking treatment abroad. Includes one checklist review and travel-document follow-up. Medical care, translations and government fees are separate.',
          'Aide à l’organisation des confirmations de rendez-vous, formulaires et pièces de voyage pour une personne se rendant à l’étranger pour des soins. Vérification et suivi documentaire inclus. Soins, traductions et frais officiels en supplément.',
        ),
        assistance: 'documentAssistance',
        unitPrice: { amount: 750000, currency: 'ETB' },
        sortOrder: 4,
      },
    );
  if (car)
    listings.push({
      ...car,
      id: 'cars-group',
      title: text(
        'Group transport · Minivan with driver',
        'Transport de groupe · Minibus avec chauffeur',
      ),
      description: text(
        'A private minivan for up to eight passengers, suitable for conference transfers and family outings in Addis Ababa. Driver, fuel and up to eight hours or 100 km included. Overnight and out-of-city travel are separate.',
        'Minibus privé pour huit passagers, adapté aux conférences et sorties familiales à Addis-Abeba. Chauffeur, carburant et huit heures ou 100 km inclus. Nuitées et déplacements hors ville en supplément.',
      ),
      capacity: 8,
      unitPrice: { amount: 1050000, currency: 'ETB' },
      sortOrder: 3,
    });
  return listings.map((listing) => serviceListingSchema.parse(listing));
}
