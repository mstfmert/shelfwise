import { backupFileName, createBackup, parseBackup } from './backup';
import type { LocalDate } from './dates';
import type { PantryItem } from './pantry';

const settings = { reminderDaysBefore: 3, reminderHour: 18, reminderMinute: 30 };
const item: PantryItem = {
  id: 4,
  barcode: '5449000000996',
  name: 'Cola',
  brand: 'Coca-Cola',
  imageUrl: null,
  quantity: 6,
  expiryDate: '2026-12-20' as LocalDate,
  addedAt: '2026-12-07' as LocalDate,
  location: 'fridge',
  priceCents: 499,
  state: 'active',
  resolvedAt: null,
};

describe('backups', () => {
  it('round-trips through JSON without ids', () => {
    const backup = createBackup([item], [], settings, new Date('2026-12-07T10:00:00Z'));
    expect(backup.pantry[0]).not.toHaveProperty('id');
    expect(backup).toMatchObject({ app: 'shelfwise', version: 1, exportedAt: '2026-12-07T10:00:00.000Z' });
    expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup });
  });

  it('says why a file cannot be restored', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, error: 'notJson' });
    expect(parseBackup('{"app":"other"}')).toEqual({ ok: false, error: 'notShelfwise' });
    expect(parseBackup('[]')).toEqual({ ok: false, error: 'notShelfwise' });
    expect(parseBackup('{"app":"shelfwise","version":2}')).toEqual({ ok: false, error: 'newerVersion' });
    const backup = createBackup([item], [], settings, new Date());
    const broken = { ...backup, pantry: [{ ...backup.pantry[0], expiryDate: '20.12.2026' }] };
    expect(parseBackup(JSON.stringify(broken))).toEqual({ ok: false, error: 'invalid' });
  });

  it('accepts a backup without settings', () => {
    const { settings: _settings, ...rest } = createBackup([], [], settings, new Date());
    expect(parseBackup(JSON.stringify(rest))).toMatchObject({ ok: true });
  });

  it('names the file after the day', () => {
    expect(backupFileName('2026-12-07')).toBe('shelfwise-backup-2026-12-07.json');
  });
});
