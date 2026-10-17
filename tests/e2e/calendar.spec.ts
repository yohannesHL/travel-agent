import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2030-06-10T12:00:00Z'));
});

test('hotel calendar selects a valid stay, applies both dates, and cancels edits', async ({
  page,
}, info) => {
  await page.goto('/services/hotels?checkIn=2030-07-10&checkOut=2030-07-13');
  const trigger = page.getByRole('button', {
    name: 'Open calendar for Check-in date',
    exact: true,
  });
  await trigger.click();
  const calendar = page.getByRole('dialog', { name: 'Choose your dates' });
  await expect(calendar).toBeVisible();
  await expect(calendar.getByRole('grid')).toHaveCount(info.project.name === 'mobile' ? 1 : 2);
  await calendar.getByRole('button', { name: /Friday, 12 July 2030/ }).click();
  await expect(calendar.getByRole('button', { name: /Friday, 12 July 2030/ })).toBeDisabled();
  await expect(calendar.getByRole('button', { name: 'Apply dates', exact: true })).toBeDisabled();
  // After choosing check-in, keyboard focus moves to the first valid check-out.
  const next = calendar.getByRole('button', { name: /Saturday, 13 July 2030/ });
  await expect(next).toBeFocused();
  await next.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(calendar.getByText('2 nights', { exact: true })).toBeVisible();
  await page.screenshot({ path: `test-results/calendar-${info.project.name}.png` });
  const bounds = await calendar.boundingBox();
  const viewport = page.viewportSize();
  if (!bounds || !viewport) throw new Error('Calendar or viewport is missing');
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height + 1);
  await calendar.getByRole('button', { name: 'Apply dates', exact: true }).click();
  await expect(page.getByLabel('Check-in date', { exact: true })).toHaveValue('2030-07-12');
  await expect(page.getByLabel('Check-out date', { exact: true })).toHaveValue('2030-07-14');
  await expect(trigger).toBeFocused();

  await page.getByRole('button', { name: 'Open calendar for Check-out date', exact: true }).click();
  await calendar.getByRole('button', { name: /Wednesday, 17 July 2030/ }).click();
  await page.keyboard.press('Escape');
  await expect(calendar).not.toBeVisible();
  await expect(page.getByLabel('Check-out date', { exact: true })).toHaveValue('2030-07-14');
  // Direct typing remains available, and an invalid earlier check-out is cleared.
  await page.getByLabel('Check-in date', { exact: true }).fill('2030-07-20');
  await expect(page.getByLabel('Check-out date', { exact: true })).toHaveValue('');
  await page.getByRole('button', { name: 'Open calendar for Check-out date', exact: true }).click();
  await expect(calendar.getByRole('grid', { name: 'July 2030' })).toBeVisible();
  await page.keyboard.press('Escape');
  await trigger.click();
  await calendar.getByRole('button', { name: /Wednesday, 31 July 2030/ }).click();
  await expect(calendar.getByRole('grid', { name: 'August 2030' })).toBeVisible();
  await calendar.getByRole('button', { name: /Friday, 2 August 2030/ }).click();
  await expect(calendar.getByText('2 nights', { exact: true })).toBeVisible();
  await calendar.getByRole('button', { name: 'Apply dates', exact: true }).click();
  await expect(page.getByLabel('Check-in date', { exact: true })).toHaveValue('2030-07-31');
  await expect(page.getByLabel('Check-out date', { exact: true })).toHaveValue('2030-08-02');
});

test('return and car dates allow the same day, while one-way flights use a single date', async ({
  page,
}) => {
  for (const service of ['flights', 'cars']) {
    const start = service === 'flights' ? 'Departure date' : 'Pick-up date';
    const end = service === 'flights' ? 'Return date' : 'Drop-off date';
    await page.goto(`/services/${service}`);
    await page.getByRole('button', { name: `Open calendar for ${start}`, exact: true }).click();
    const calendar = page.getByRole('dialog');
    await expect(calendar.getByRole('button', { name: /Sunday, 9 June 2030/ })).toBeDisabled();
    await calendar.getByRole('button', { name: /Monday, 10 June 2030/ }).click();
    await calendar.getByRole('button', { name: /Monday, 10 June 2030/ }).click();
    await calendar.getByRole('button', { name: 'Apply dates', exact: true }).click();
    await expect(page.getByLabel(start, { exact: true })).toHaveValue('2030-06-10');
    await expect(page.getByLabel(end, { exact: true })).toHaveValue('2030-06-10');
  }
  await page.goto('/services/flights');
  await page.getByLabel('Journey type', { exact: true }).selectOption('oneWay');
  await page.getByLabel('Departure date', { exact: true }).press('Alt+ArrowDown');
  const single = page.getByRole('dialog', { name: 'Departure date', exact: true });
  await expect(single.getByRole('grid')).toHaveCount(1);
  await single.getByRole('button', { name: /Tuesday, 11 June 2030/ }).click();
  await single.getByRole('button', { name: 'Apply dates', exact: true }).click();
  await expect(page.getByLabel('Departure date', { exact: true })).toHaveValue('2030-06-11');
  await expect(page.getByLabel('Return date', { exact: true })).toHaveCount(0);
});

test('single dates support month/year navigation and French calendar labels', async ({ page }) => {
  await page.goto('/services/visa');
  await page.getByLabel('Language', { exact: true }).selectOption('fr');
  await page
    .getByRole('button', { name: 'Ouvrir le calendrier pour Date de départ', exact: true })
    .click();
  const calendar = page.getByRole('dialog');
  await calendar.getByRole('combobox', { name: 'Année', exact: true }).selectOption('2031');
  await calendar.getByRole('combobox', { name: 'Mois', exact: true }).selectOption('0');
  await calendar.getByRole('button', { name: /vendredi 10 janvier 2031/i }).click();
  await calendar.getByRole('button', { name: 'Appliquer', exact: true }).click();
  await expect(page.getByLabel('Date de départ', { exact: true })).toHaveValue('2031-01-10');
});
