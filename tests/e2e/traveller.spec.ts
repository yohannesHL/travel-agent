import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('traveller can register, plan and save an itinerary', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Good journeys/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bali, at your own pace' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: `test-results/landing-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your name').fill('Curious Traveller');
  await page.getByLabel('Email address').fill(`traveller-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('a-long-e2e-test-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Good things on the horizon.' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Tours', exact: true }).click();
  await page
    .getByRole('link')
    .filter({ has: page.getByRole('heading', { name: 'Bali, at your own pace' }) })
    .click();
  await page.getByRole('button', { name: 'Create my itinerary' }).click();
  await expect(page.getByRole('heading', { name: 'Bali, at your own pace' })).toBeVisible();
  await page
    .getByLabel('Notes for your journey')
    .fill('Vegetarian meals. Leave one afternoon free.');
  await page.getByRole('button', { name: 'Save notes' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await page.reload();
  await expect(page.getByLabel('Notes for your journey')).toHaveValue(
    'Vegetarian meals. Leave one afternoon free.',
  );
  await expect(page.getByRole('link', { name: 'Search availability', exact: true })).toBeVisible();
  await page.getByLabel('Language', { exact: true }).selectOption('fr');
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Mes réservations', exact: true }),
  ).toBeVisible();
  expect(await page.locator('html').getAttribute('lang')).toBe('fr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.reload();
  await expect(page.getByLabel('Langue')).toHaveValue('fr');
});

test('catalogue search has an honest empty state', async ({ page }) => {
  await page.goto('/explore');
  await page.getByLabel('Where to?').fill('no-such-destination');
  await page.getByRole('button', { name: 'Explore journeys' }).click();
  await expect(page.getByText('No journeys match your search. Try another place.')).toBeVisible();
});

test('guest can plan and save an itinerary before signing in', async ({ page }) => {
  await page.goto('/destinations/bali');
  await page.getByRole('button', { name: 'Create my itinerary' }).click();
  await expect(page).toHaveURL(/\/trips\/[a-f0-9-]+$/);
  const tripUrl = page.url();
  await page.getByLabel('Notes for your journey').fill('Guest plan saved before purchase.');
  await page.getByRole('button', { name: 'Save notes' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  await page.reload();
  await expect(page.getByLabel('Notes for your journey')).toHaveValue(
    'Guest plan saved before purchase.',
  );
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Your name').fill('Guest Planner');
  await page.getByLabel('Email address').fill(`planner-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('guest-planner-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL('/trips');
  await page.goto(tripUrl);
  await expect(page.getByLabel('Notes for your journey')).toHaveValue(
    'Guest plan saved before purchase.',
  );
});
