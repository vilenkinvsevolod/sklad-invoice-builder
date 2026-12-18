import { describe, expect, it } from 'vitest'
import { VAT_REFERENCES, assignVatCodes } from './vatCodes'

describe('assignVatCodes', () => {
  it('uses legal letters where a country has them', () => {
    expect(assignVatCodes([20, 10, 0], VAT_REFERENCES.AT)).toEqual({ 20: 'A', 10: 'B', 0: 'D' })
    expect(assignVatCodes([27, 5, 0], VAT_REFERENCES.HU)).toEqual({ 27: 'C', 5: 'A', 0: 'E' })
  })

  it('assigns letters automatically, higher rates first, where there is no law', () => {
    expect(assignVatCodes([0, 21, 10], VAT_REFERENCES.ES)).toEqual({ 21: 'A', 10: 'B', 0: 'C' })
  })

  it('never reuses a legal or reserved letter for an unknown rate', () => {
    const codes = assignVatCodes([23, 7], VAT_REFERENCES.PL)
    expect(codes[23]).toBe('A')
    expect(['A', 'B', 'C', 'D', 'E']).not.toContain(codes[7])
  })
})
