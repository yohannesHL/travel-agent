import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const staffUrl = `http://127.0.0.1:${process.env.E2E_STAFF_PORT ?? '5197'}`;
const apiUrl = `http://127.0.0.1:${process.env.E2E_API_PORT ?? '4027'}`;

test('guest flight search is public and sign-up only occurs at checkout', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Destination', { exact: true }).fill('NBO');
  await page.getByLabel('Swap departure and destination').click();
  await expect(page.getByLabel('From (airport code)')).toHaveValue('NBO');
  await expect(page.getByLabel('Destination', { exact: true })).toHaveValue('ADD');
  await page.getByLabel('Journey type').selectOption('oneWay');
  await expect(page.getByLabel('Return date', { exact: true })).toHaveCount(0);
  await page.getByLabel('Departure date', { exact: true }).fill('2099-04-01');
  await page.getByRole('button', { name: 'Find flights', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose your flight' })).toBeVisible();
  await expect(page.getByLabel('From (airport code)')).toHaveValue('NBO');
  await expect(page.getByLabel('Destination', { exact: true })).toHaveValue('ADD');
  await expect(page.getByLabel('Return date', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /staff/i })).toHaveCount(0);
  await page.getByLabel('Language', { exact: true }).selectOption('fr');
  await expect(page.getByRole('heading', { name: 'Choisissez votre vol' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: `test-results/flights-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByLabel('Langue', { exact: true }).selectOption('en');
  const selected = await page
    .getByRole('link', { name: 'Select', exact: true })
    .first()
    .getAttribute('href');
  await page.getByRole('link', { name: 'Select', exact: true }).first().click();
  await expect(page).toHaveURL(selected ?? '');
  await page.getByLabel('Contact name', { exact: true }).fill('Abay Traveller');
  await page.getByLabel('Email address').fill(`agency-${randomUUID()}@example.test`);
  await page.getByLabel('Phone number (with country code)').fill('+251911123456');
  await page.getByLabel('Given names', { exact: true }).fill('Abay');
  await page.getByLabel('Surname', { exact: true }).fill('Traveller');
  await page.getByLabel('Date of birth', { exact: true }).fill('1990-01-01');
  await page.getByLabel('Passport number', { exact: true }).fill('EP1234567');
  await page.getByLabel('Passport expiry date', { exact: true }).fill('2099-06-01');
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your name').fill('Abay Traveller');
  await page.getByLabel('Email address').fill(`agency-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('agency-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(selected ?? '');
  await page.getByRole('button', { name: 'Edit details', exact: true }).click();
  await expect(page.getByLabel('Passport number', { exact: true })).toHaveValue('EP1234567');
  await expect(page.getByLabel('Phone number (with country code)')).toHaveValue('+251911123456');
  await page.goto(staffUrl);
  await expect(page.getByRole('alert')).toHaveText('An agency staff account is required.');
  const denied = await page.request.get(`${apiUrl}/v1/staff/reservations`);
  expect(denied.status()).toBe(403);
});

test('staff has its own sign-in and operations app without a customer menu entry', async ({
  page,
}) => {
  await page.goto(staffUrl);
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create account' })).toHaveCount(0);
  await page.getByLabel('Email address').fill('e2e-agent@example.test');
  await page.getByLabel('Password', { exact: true }).fill('e2e-agent-test-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: 'Search bookings' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search bookings' }).fill('no-such-booking-reference');
  await expect(page.getByText('No bookings match your search.')).toBeVisible();
  await page.screenshot({
    path: `test-results/staff-${test.info().project.name}.png`,
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/staff');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: /staff/i })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Travel with confidence/ })).toBeVisible();
  await page.goto(staffUrl);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
});
