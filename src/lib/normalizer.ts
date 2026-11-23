/**
 * Normalizes a part number by converting to uppercase and removing spaces, dashes, dots, and underscores.
 * Example: "04465-02220" -> "0446502220"
 */
export function normalizePartNumber(partNumber: string): string {
  if (!partNumber) return ''
  return partNumber.toUpperCase().replace(/[\s\-_.]/g, '')
}
