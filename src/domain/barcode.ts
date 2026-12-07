/** Lengths of the GTIN family: EAN-8, UPC-A, EAN-13 and GTIN-14. */
const GTIN_LENGTHS = new Set([8, 12, 13, 14]);

/** Removes spaces and dashes people type when copying a barcode by hand. */
export function normalizeBarcode(input: string): string {
  return input.replace(/[\s-]/g, '');
}

/** Checks the GS1 check digit (mod 10, weights 3 and 1 from the right). */
export function isValidGtin(code: string): boolean {
  if (!/^\d+$/.test(code) || !GTIN_LENGTHS.has(code.length)) return false;
  const digits = code.split('').map(Number);
  const checkDigit = digits.pop();
  let sum = 0;
  digits.reverse().forEach((digit, index) => {
    sum += digit * (index % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === checkDigit;
}
