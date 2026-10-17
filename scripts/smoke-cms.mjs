import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Run only against a seeded development/test CMS. Creates and removes one private draft.
const base = process.env.CMS_URL ?? 'http://localhost:3001';
const email = process.env.CMS_ADMIN_EMAIL;
const password = process.env.CMS_ADMIN_PASSWORD;
if (!email || !password) throw new Error('CMS_ADMIN_EMAIL and CMS_ADMIN_PASSWORD are required.');
assert.equal(
  (await fetch(`${base}/admin/login`)).status,
  200,
  'The CMS sign-in screen must render.',
);
const login = await fetch(`${base}/api/staff/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
assert.equal(login.status, 200);
const { token, user } = await login.json();
assert.equal(user.role, 'admin');
const source = await fetch(`${base}/api/destinations?locale=en&limit=1`).then((r) => r.json());
assert.ok(source.docs.length, 'The CMS must contain a published tour.');
const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...fields } = source.docs[0];
const french = await fetch(`${base}/api/destinations/${_id}?locale=fr`).then((r) => r.json());
assert.ok(french.name && french.country, 'French catalogue fields must be readable.');
fields.price = { amount: 230050, currency: 'ETB' };
fields.tags = fields.tags.map(({ label }) => ({ label }));
fields.highlights = fields.highlights.map(({ label }) => ({ label }));
const slug = `draft-${randomUUID()}`;
const headers = { 'Content-Type': 'application/json', Authorization: `JWT ${token}` };
let createdId;
try {
  const draft = await fetch(`${base}/api/destinations?draft=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...fields, slug, _status: 'draft' }),
  });
  assert.equal(draft.status, 201, draft.status === 201 ? undefined : await draft.text());
  const saved = (await draft.json()).doc;
  createdId = saved.id;
  assert.equal(saved.price.currency, 'ETB');
  assert.equal(saved.price.amount, 230050);
  const anonymous = await fetch(
    `${base}/api/destinations?where[slug][equals]=${slug}&draft=true`,
  ).then((r) => r.json());
  assert.equal(anonymous.totalDocs, 0, 'Unpublished content must not be public.');
  assert.equal((await fetch(`${base}/api/destinations/${createdId}?draft=true`)).status, 404);
  assert.equal((await fetch(`${base}/api/staff`)).status, 403);
  assert.equal(
    (
      await fetch(`${base}/api/destinations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
    ).status,
    403,
  );
  console.log(
    'CMS smoke checks passed: ETB pricing, localization, staff authentication, draft isolation, anonymous write denial.',
  );
} finally {
  if (createdId)
    await fetch(`${base}/api/destinations/${createdId}`, { method: 'DELETE', headers });
}

const catalogue = await fetch(`${base}/api/service-listings?locale=en&limit=100`).then((r) =>
  r.json(),
);
for (const service of ['hotels', 'tours', 'cars', 'visa']) {
  assert.ok(
    catalogue.docs.some((item) => item.service === service),
    `${service} must have seeded listings`,
  );
}
const {
  id: _listingId,
  createdAt: _listingCreated,
  updatedAt: _listingUpdated,
  ...listing
} = catalogue.docs[0];
listing.searchTerms = listing.searchTerms.map(({ label }) => ({ label }));
delete listing.slug;
listing.title = `Private catalogue draft ${randomUUID()}`;
listing._status = 'draft';
let listingId;
let photoId;
try {
  const upload = new FormData();
  upload.set('_payload', JSON.stringify({ alt: 'Catalogue upload test' }));
  upload.set(
    'file',
    new Blob(
      [
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAwAAAAICAIAAABChommAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQYlWNYkedMEDGMKgIA9t6BYS6BbMoAAAAASUVORK5CYII=',
          'base64',
        ),
      ],
      { type: 'image/png' },
    ),
    `catalog-test-${randomUUID()}.png`,
  );
  assert.equal((await fetch(`${base}/api/media`, { method: 'POST', body: upload })).status, 403);
  const uploaded = await fetch(`${base}/api/media`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    body: upload,
  });
  assert.equal(uploaded.status, 201, uploaded.status === 201 ? undefined : await uploaded.text());
  const photo = (await uploaded.json()).doc;
  photoId = photo.id;
  assert.equal((await fetch(new URL(photo.url, base))).status, 200);
  listing.photo = photoId;
  listing.image = null;
  listing.imageAlt = null;
  assert.equal(
    (
      await fetch(`${base}/api/service-listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(listing),
      })
    ).status,
    403,
  );
  const draft = await fetch(`${base}/api/service-listings?draft=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify(listing),
  });
  assert.equal(draft.status, 201, draft.status === 201 ? undefined : await draft.text());
  const savedListing = (await draft.json()).doc;
  listingId = savedListing.id;
  assert.equal(savedListing.slug, listing.title.toLowerCase().replaceAll(' ', '-'));
  listing.slug = savedListing.slug;
  assert.equal((await fetch(`${base}/api/service-listings/${listingId}?draft=true`)).status, 404);
  const published = await fetch(`${base}/api/service-listings/${listingId}?locale=en`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      ...listing,
      _status: 'published',
      title: 'Published catalogue listing',
      unitPrice: { amount: 1234500, currency: 'ETB' },
    }),
  });
  assert.equal(
    published.status,
    200,
    published.status === 200 ? undefined : await published.text(),
  );
  const publicListing = await fetch(
    `${base}/api/service-listings/${listingId}?locale=all&depth=1`,
  ).then((r) => r.json());
  assert.equal(publicListing.title.en, 'Published catalogue listing');
  assert.equal(publicListing.unitPrice.amount, 1234500);
  assert.equal(publicListing.photo.id, photoId);
  assert.equal(publicListing.photo.alt.en, 'Catalogue upload test');
  if (listing.service === 'tours') {
    const clearPrice = await fetch(`${base}/api/service-listings/${listingId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ available: false, unitPrice: { amount: null, currency: 'ETB' } }),
    });
    assert.equal(
      clearPrice.status,
      200,
      'An unavailable tour may remain published without a price.',
    );
    const enableWithoutPrice = await fetch(`${base}/api/service-listings/${listingId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ available: true }),
    });
    assert.equal(enableWithoutPrice.status, 400, 'A tour cannot accept bookings without a price.');
    const priceAndEnable = await fetch(`${base}/api/service-listings/${listingId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ available: true, unitPrice: { amount: 1234500, currency: 'ETB' } }),
    });
    assert.equal(priceAndEnable.status, 200);
  }
  const noPhoto = await fetch(`${base}/api/service-listings/${listingId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ photo: null, image: null, _status: 'published' }),
  });
  assert.equal(noPhoto.status, 400, 'A published listing must keep a photo.');
  assert.equal(
    (
      await fetch(`${base}/api/service-listings/${listingId}?locale=fr`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          title: 'Service publié',
          description: 'Description du service',
          location: 'Addis-Abeba',
          imageAlt: 'Hébergement',
          _status: 'published',
        }),
      })
    ).status,
    200,
  );
  assert.equal(
    (await fetch(`${base}/api/service-listings/${listingId}?locale=fr`).then((r) => r.json()))
      .title,
    'Service publié',
  );
  assert.equal(
    (
      await fetch(`${base}/api/service-listings/${listingId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ available: false }),
      })
    ).status,
    200,
  );
  const available = await fetch(
    `${base}/api/service-listings?where[slug][equals]=${listing.slug}&where[available][equals]=true`,
  ).then((r) => r.json());
  assert.equal(available.totalDocs, 0);
  console.log(
    'CMS service listings passed: four categories, uploads, generated references, publishing, localized prices/content, draft isolation, availability and anonymous write denial.',
  );
} finally {
  if (listingId)
    await fetch(`${base}/api/service-listings/${listingId}`, { method: 'DELETE', headers });
  if (photoId) await fetch(`${base}/api/media/${photoId}`, { method: 'DELETE', headers });
}
