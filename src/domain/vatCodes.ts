/**
 * Letter codes of VAT rates.
 *
 * Some countries print a letter instead of the rate: the letters are fixed by law for
 * receipts and are commonly reused on invoices (Austria, Poland, Hungary). Elsewhere
 * (Spain, Germany, …) there is no legal letter, so codes are assigned automatically.
 * In the product the codes live in References → VAT of the organization; the template
 * only decides whether the rate, the code or both are printed.
 *
 * Exempt supplies (Poland "zw" — E, Hungary "AJT" — D) are not a rate and are out of
 * scope of this prototype: their letters are reserved and never assigned automatically.
 */

export type VatCountry = 'ES' | 'AT' | 'PL' | 'HU'

export interface VatReference {
  country: VatCountry
  name: string
  standardRate: number
  /** Legal letters by rate; empty where the country has none. */
  letters: Record<number, string>
  /** Letters that mean something other than a rate (exemptions) and must not be reused. */
  reserved: string[]
}

export const VAT_REFERENCES: Record<VatCountry, VatReference> = {
  ES: { country: 'ES', name: 'Spain', standardRate: 21, letters: {}, reserved: [] },
  AT: { country: 'AT', name: 'Austria', standardRate: 20, letters: { 20: 'A', 10: 'B', 13: 'C', 0: 'D', 19: 'E' }, reserved: [] },
  PL: { country: 'PL', name: 'Poland', standardRate: 23, letters: { 23: 'A', 8: 'B', 5: 'C', 0: 'D' }, reserved: ['E'] },
  HU: { country: 'HU', name: 'Hungary', standardRate: 27, letters: { 5: 'A', 18: 'B', 27: 'C', 0: 'E' }, reserved: ['D'] },
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/**
 * Codes for the given rates: the country's legal letter where there is one, otherwise the next
 * free letter, higher rates first (so the standard rate gets A where no law says otherwise).
 */
export function assignVatCodes(rates: readonly number[], reference: VatReference): Record<number, string> {
  const codes: Record<number, string> = {}
  const used = new Set(reference.reserved)
  for (const rate of rates) {
    const letter = reference.letters[rate]
    if (letter) {
      codes[rate] = letter
      used.add(letter)
    }
  }
  const free = [...ALPHABET].filter((l) => !used.has(l) && !Object.values(reference.letters).includes(l))
  for (const rate of [...new Set(rates)].sort((a, b) => b - a)) {
    if (codes[rate] === undefined) codes[rate] = free.shift() ?? String(rate)
  }
  return codes
}
