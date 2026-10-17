import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';

async function signup(page: Page, service: string) {
  await page.goto(`/services/${service}`);
  await page.locator('main').getByRole('link', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your name').fill('Flight Traveller');
  await page.getByLabel('Email address').fill(`booking-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('booking-customer-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/services/${service}$`));
}
test('flights search, required passports, confirmation, history and cancellation', async ({
  page,
}) => {
  await signup(page, 'flights');
  await page.getByLabel('From (airport code)').fill('ADD');
  await page.getByLabel('Destination', { exact: true }).fill('NBO');
  await page.getByLabel('Departure date', { exact: true }).fill('2099-04-01');
  await page.getByLabel('Return date', { exact: true }).fill('2099-04-10');
  await page.getByLabel('Travellers', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Find flights', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose your flight' })).toBeVisible();
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Complete your booking' })).toBeVisible();
  await page.getByLabel('Phone number (with country code)').fill('+251911123456');
  await page.getByRole('button', { name: 'Confirm booking', exact: true }).click();
  await expect(page).toHaveURL(/\/checkout\//);
  for (let i = 0; i < 2; i++) {
    const passenger = page.getByRole('group', { name: `Passenger ${i + 1}`, exact: true });
    await passenger.getByLabel('Given names', { exact: true }).fill(i ? 'Second' : 'First');
    await passenger.getByLabel('Surname', { exact: true }).fill('Traveller');
    await passenger.getByLabel('Date of birth', { exact: true }).fill('1990-01-01');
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
  await signup(page, 'hotels');
  await page.getByLabel('Destination', { exact: true }).fill('Addis Ababa');
  await page.getByLabel('Check-in date', { exact: true }).fill('2099-05-01');
  await page.getByLabel('Check-out date', { exact: true }).fill('2099-05-03');
  await page.getByRole('button', { name: 'Search availability', exact: true }).click();
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await expect(page.getByLabel('Passport number', { exact: true })).toHaveCount(0);
  await page.getByLabel('Phone number (with country code)').fill('+251911123456');
  await page.getByRole('button', { name: 'Confirm booking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
  await page.goto(`/requests/${randomUUID()}`);
  await expect(page).toHaveURL('/bookings');
  await expect(page.getByRole('heading', { name: 'My bookings', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
