import { isValidGtin, normalizeBarcode } from './barcode';

describe('isValidGtin', () => {
  it.each([
    '3017624010701', // EAN-13
    '5449000000996', // EAN-13
    '96385074', // EAN-8
    '036000291452', // UPC-A
    '10036000291459', // GTIN-14
  ])('accepts %s', (code) => {
    expect(isValidGtin(code)).toBe(true);
  });

  it.each(['3017624010702', '1234567', '12345678901234567', 'abcdefghijklm', ''])('rejects %p', (code) => {
    expect(isValidGtin(code)).toBe(false);
  });
});

describe('normalizeBarcode', () => {
  it('removes spaces and dashes', () => {
    expect(normalizeBarcode(' 3 017620-422003 ')).toBe('3017620422003');
  });
});
