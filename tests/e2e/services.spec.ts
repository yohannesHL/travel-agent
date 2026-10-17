import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';

async function signup(page: Page) {
  await expect(page).toHaveURL(/\/checkout\//);
  await page.getByRole('button', { name: 'Continue to sign in', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Sign in to continue', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Your selection' })).toBeVisible();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your name').fill('Flight Traveller');
  await expect(page.getByLabel('Email address')).toHaveValue(/@example.test$/);
  await page.getByLabel('Password', { exact: true }).fill('booking-customer-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(/\/checkout\//);
}
test('flights search, required passports, confirmation, history and cancellation', async ({
  page,
}) => {
  await page.goto('/services/flights');
  await page.getByLabel('From (airport code)').fill('ADD');
  await page.getByLabel('Destination', { exact: true }).fill('NBO');
  await page.getByLabel('Departure date', { exact: true }).fill('2099-04-01');
  await page.getByLabel('Return date', { exact: true }).fill('2099-04-10');
  await page.getByLabel('Travellers', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Find flights', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose your flight' })).toBeVisible();
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Complete your booking' })).toBeVisible();
  await page.getByLabel('Contact name', { exact: true }).fill('Flight Traveller');
  await page
    .getByLabel('Email address', { exact: true })
    .fill(`booking-${randomUUID()}@example.test`);
  await page.getByLabel('Phone number (with country code)').fill('+251911123456');
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  for (let i = 0; i < 2; i++) {
    const passenger = page.getByRole('group', { name: `Passenger ${i + 1}`, exact: true });
    await passenger.getByLabel('Given names', { exact: true }).fill(i ? 'Second' : 'First');
    await passenger.getByLabel('Surname', { exact: true }).fill('Traveller');
    if (i === 0) {
      await passenger
        .getByRole('button', { name: 'Open calendar for Date of birth', exact: true })
        .click();
      const calendar = page.getByRole('dialog', { name: 'Date of birth', exact: true });
      await calendar.getByRole('combobox', { name: 'Year', exact: true }).selectOption('1990');
      await calendar.getByRole('combobox', { name: 'Month', exact: true }).selectOption('0');
      await calendar.getByRole('button', { name: /, 1 January 1990/ }).click();
      await calendar.getByRole('button', { name: 'Apply dates', exact: true }).click();
      await expect(passenger.getByLabel('Date of birth', { exact: true })).toHaveValue(
        '1990-01-01',
      );
    } else {
      await passenger.getByLabel('Date of birth', { exact: true }).fill('1990-01-01');
    }
    await passenger.getByLabel('Passport number', { exact: true }).fill(`EP123456${i}`);
    await passenger.getByLabel('Passport expiry date', { exact: true }).fill('2099-06-01');
  }
  await page.screenshot({
    path: `test-results/checkout-${test.info().project.name}.png`,
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Review your booking', exact: true }),
  ).toBeVisible();
  await signup(page);
  await page.getByRole('button', { name: 'Confirm booking', exact: true }).click();
  await expect(page).toHaveURL(/\/bookings\/[a-f0-9-]+$/);
  await expect(page.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
  await expect(page.getByText('EP1234560')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
  await page.screenshot({
    path: `test-results/booking-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Cancel booking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Booking cancelled', exact: true })).toBeVisible();
  await page.getByLabel('Language', { exact: true }).selectOption('fr');
  await expect(
    page.getByRole('heading', { name: 'Réservation annulée', exact: true }),
  ).toBeVisible();
  await page.goto('/bookings');
  await expect(page.getByRole('link', { name: 'Voir la réservation', exact: true })).toBeVisible();
  await expect(page.getByText(/demo|démo|demonstration|démonstration|devis|quote/i)).toHaveCount(0);
});
test('hotels book immediately and old request routes redirect', async ({ page }) => {
  await page.goto('/services/hotels');
  await page.getByLabel('Destination', { exact: true }).fill('Addis Ababa');
  await page.getByLabel('Check-in date', { exact: true }).fill('2099-05-01');
  await page.getByLabel('Check-out date', { exact: true }).fill('2099-05-03');
  await page.getByRole('button', { name: 'Search availability', exact: true }).click();
  await expect(
    page
      .locator('article')
      .filter({ has: page.getByRole('link', { name: 'Select', exact: true }) })
      .getByRole('img', { name: 'A bright hotel room with a spacious double bed' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await page.getByRole('link', { name: '← Back', exact: true }).click();
  await expect(page.getByLabel('Destination', { exact: true })).toHaveValue('Addis Ababa');
  await expect(page.getByLabel('Check-in date', { exact: true })).toHaveValue('2099-05-01');
  await expect(page.getByLabel('Check-out date', { exact: true })).toHaveValue('2099-05-03');
  await page.getByRole('button', { name: 'Search availability', exact: true }).click();
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await expect(page.getByLabel('Passport number', { exact: true })).toHaveCount(0);
  await page.getByLabel('Contact name', { exact: true }).fill('Flight Traveller');
  await page
    .getByLabel('Email address', { exact: true })
    .fill(`booking-${randomUUID()}@example.test`);
  await page.getByLabel('Phone number (with country code)').fill('+251911123456');
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await signup(page);
  await page.getByRole('button', { name: 'Confirm booking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
  await page.goto(`/requests/${randomUUID()}`);
  await expect(page).toHaveURL('/bookings');
  await expect(page.getByRole('heading', { name: 'My bookings', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

for (const service of ['cars', 'tours', 'visa'] as const) {
  test(`${service}: guest search, sign in, review, edit and confirm`, async ({ page }) => {
    await page.goto(`/services/${service}`);
    if (service === 'cars') {
      await page.getByRole('button', { name: 'Airport transfers', exact: false }).click();
      await expect(page.getByLabel('Pick-up location', { exact: true })).toHaveValue(
        'Addis Ababa Bole Airport',
      );
      await page.getByLabel('Pick-up date', { exact: true }).fill('2099-05-01');
      await page.getByLabel('Drop-off date', { exact: true }).fill('2099-05-03');
    } else if (service === 'tours') {
      await page.getByLabel('Destination', { exact: true }).fill('Bali');
      await page.getByLabel('Duration (days)', { exact: true }).fill('7');
      await page.getByLabel('Departure date', { exact: true }).fill('2099-05-01');
    } else {
      await page.getByRole('button', { name: 'Document review', exact: false }).click();
      await expect(page.getByLabel('Assistance needed', { exact: true })).toHaveValue(
        'documentReview',
      );
      await page.getByLabel('Nationality', { exact: true }).fill('Ethiopia');
      await page.getByLabel('Country of residence', { exact: true }).fill('Ethiopia');
      await page.getByLabel('Destination', { exact: true }).fill('Kenya');
      await page.getByLabel('Departure date', { exact: true }).fill('2099-05-01');
      await page
        .getByLabel('Purpose of travel / document request', { exact: true })
        .fill('Tourism');
    }
    await page.getByRole('button', { name: 'Search availability', exact: true }).click();
    await page.getByRole('link', { name: 'Select', exact: true }).first().click();
    await page.getByLabel('Contact name', { exact: true }).fill('Flight Traveller');
    await page
      .getByLabel('Email address', { exact: true })
      .fill(`booking-${randomUUID()}@example.test`);
    await page.getByLabel('Phone number (with country code)').fill('+251911123456');
    await page.getByRole('button', { name: 'Review booking', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review your booking' })).toBeVisible();
    await page.getByRole('button', { name: 'Edit details', exact: true }).click();
    await expect(page.getByLabel('Phone number (with country code)')).toHaveValue('+251911123456');
    await page.getByRole('button', { name: 'Review booking', exact: true }).click();
    await signup(page);
    await page.getByRole('button', { name: 'Confirm booking', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Booking confirmed', exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}
test('service discovery is visible, bilingual and fills the hotel search', async ({ page }) => {
  await page.goto('/services/hotels');
  const nav = page.getByRole('navigation', { name: 'Services' });
  for (const name of ['Flights', 'Hotels', 'Tours', 'Car hire', 'Visa & documents', 'Insurance'])
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible();
  await expect(page.getByText('More travel', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /Bole Business Hotel/ }).click();
  await expect(page.getByLabel('Destination', { exact: true })).toHaveValue('Addis Ababa');
  await expect(page.getByLabel('Hotel preference', { exact: true })).toHaveValue('premium');
  await page.screenshot({
    path: `test-results/hotels-discovery-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByLabel('Language', { exact: true }).selectOption('fr');
  await expect(page.getByRole('heading', { name: 'Trouvez un hôtel', exact: true })).toBeVisible();
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Visa et documents', exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.goto('/services');
  await expect(page.getByText(/licensed|agréé|partnerships|partenariats/i)).toHaveCount(0);
});
