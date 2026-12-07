import { z } from 'zod';

import type { PantryItem } from './pantry';
import type { ShoppingItem } from './shopping';

export const BACKUP_VERSION = 1;

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalText = z.string().nullable();

const pantryItemSchema = z.object({
  barcode: optionalText,
  name: z.string().trim().min(1),
  brand: optionalText,
  imageUrl: optionalText,
  quantity: z.number().int().min(1),
  expiryDate: localDate,
  addedAt: localDate,
  location: z.enum(['fridge', 'freezer', 'pantry']),
  priceCents: z.number().int().min(0).nullable(),
  state: z.enum(['active', 'used', 'wasted']),
  resolvedAt: localDate.nullable(),
});

const shoppingItemSchema = z.object({
  name: z.string().trim().min(1),
  barcode: optionalText,
  brand: optionalText,
  imageUrl: optionalText,
  quantity: z.number().int().min(1),
  checked: z.boolean(),
  addedAt: localDate,
});

const settingsSchema = z.object({
  reminderDaysBefore: z.number().int().min(0).max(30),
  reminderHour: z.number().int().min(0).max(23),
  reminderMinute: z.number().int().min(0).max(59),
});

const backupSchema = z.object({
  app: z.literal('shelfwise'),
  version: z.number().int(),
  exportedAt: z.string(),
  pantry: z.array(pantryItemSchema),
  shopping: z.array(shoppingItemSchema),
  settings: settingsSchema.partial().optional(),
});

export type BackupPantryItem = z.infer<typeof pantryItemSchema>;
export type BackupShoppingItem = z.infer<typeof shoppingItemSchema>;
export type BackupSettings = z.infer<typeof settingsSchema>;
export type Backup = z.infer<typeof backupSchema>;

export type BackupError = 'notJson' | 'notShelfwise' | 'newerVersion' | 'invalid';

/** Everything the app keeps, as one plain object. Ids are left out: a restore numbers rows afresh. */
export function createBackup(
  pantry: readonly PantryItem[],
  shopping: readonly ShoppingItem[],
  settings: BackupSettings,
  now: Date,
): Backup {
  return {
    app: 'shelfwise',
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    pantry: pantry.map(({ id: _id, ...item }) => item),
    shopping: shopping.map(({ id: _id, ...item }) => item),
    settings,
  };
}

/** Checks a backup file before anything is replaced, and says what is wrong with it. */
export function parseBackup(text: string): { ok: true; backup: Backup } | { ok: false; error: BackupError } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  if (typeof json !== 'object' || json === null || (json as { app?: unknown }).app !== 'shelfwise') {
    return { ok: false, error: 'notShelfwise' };
  }
  const version = (json as { version?: unknown }).version;
  if (typeof version === 'number' && version > BACKUP_VERSION) return { ok: false, error: 'newerVersion' };
  const parsed = backupSchema.safeParse(json);
  return parsed.success ? { ok: true, backup: parsed.data } : { ok: false, error: 'invalid' };
}

/** File name for an export made on `date`, e.g. `shelfwise-backup-2026-12-07.json`. */
export function backupFileName(date: string): string {
  return `shelfwise-backup-${date}.json`;
}
