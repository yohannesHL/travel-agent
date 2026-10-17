import { z } from 'zod';
export const currencySchema = z.enum(['GBP', 'EUR', 'USD', 'ETB']);
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: currencySchema,
});
export type Money = z.infer<typeof moneySchema>;
