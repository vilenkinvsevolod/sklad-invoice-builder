/**
 * Letter codes of VAT rates ("A", "B", …) printed instead of, or next to, the rate.
 *
 * In the product the letter is a field of each rate in References → VAT: where a country
 * fixes letters by law, the reference holds them. The print form only reads the codes;
 * the template decides whether the rate, the code or both are printed.
 *
 * Rates without a letter in the reference get one automatically: the next free letter,
 * higher rates first, so the standard rate is "A" unless the reference says otherwise.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/**
 * @param rates    rates used in the document
 * @param fixed    letters set in the VAT reference, by rate
 * @param reserved letters that mean something other than a rate (e.g. exempt sales) and must not be reused
 */
export function assignVatCodes(
  rates: readonly number[],
  fixed: Readonly<Record<number, string>> = {},
  reserved: readonly string[] = [],
): Record<number, string> {
  const codes: Record<number, string> = {}
  const taken = new Set([...reserved, ...Object.values(fixed)])
  const free = [...ALPHABET].filter((l) => !taken.has(l))
  for (const rate of [...new Set(rates)].sort((a, b) => b - a)) {
    codes[rate] = fixed[rate] ?? free.shift() ?? String(rate)
  }
  return codes
}
