import 'dotenv/config';
import { z } from 'zod';
import { createPostgresRepository } from './db/postgres-repository';

const email = z.email().trim().toLowerCase().parse(process.env.STAFF_EMAIL);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
const repository = createPostgresRepository(process.env.DATABASE_URL);
try {
  if (!(await repository.grantAgent(email))) throw new Error('Register the staff account first.');
  console.log('Staff role granted. Existing sessions will see the role on their next request.');
} finally {
  await repository.close();
}
