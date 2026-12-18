import { describe, expect, it } from 'vitest'
import { assignVatCodes } from './vatCodes'

describe('assignVatCodes', () => {
  it('assigns letters automatically, higher rates first', () => {
    expect(assignVatCodes([0, 21, 10])).toEqual({ 21: 'A', 10: 'B', 0: 'C' })
  })

  it('keeps letters set in the VAT reference', () => {
    expect(assignVatCodes([20, 10, 0], { 20: 'A', 10: 'B', 13: 'C', 0: 'D' })).toEqual({ 20: 'A', 10: 'B', 0: 'D' })
  })

  it('never reuses a fixed or reserved letter for a rate without one', () => {
    const codes = assignVatCodes([23, 7], { 23: 'A', 8: 'B', 5: 'C', 0: 'D' }, ['E'])
    expect(codes).toEqual({ 23: 'A', 7: 'F' })
  })
})
