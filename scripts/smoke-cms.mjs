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
const french = await fetch(`${base}/api/destinations?locale=fr&where[slug][equals]=kyoto`).then(
  (r) => r.json(),
);
assert.equal(french.docs[0].country, 'Japon');
const source = await fetch(`${base}/api/destinations?locale=en&limit=1`).then((r) => r.json());
const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...fields } = source.docs[0];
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
