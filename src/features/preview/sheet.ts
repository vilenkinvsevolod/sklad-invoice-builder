import type { WidthLimit } from '@/lib/textFit'

/** A4 at 96 dpi and the sheet's inner geometry. Shared by the print form and the editor limits. */
export const SHEET = {
  width: 794,
  height: 1123,
  paddingX: 48,
  paddingY: 48,
  /** Reserved at the bottom of every page for "Page 1 of 2". */
  footer: 28,
} as const

export const SHEET_CONTENT_WIDTH = SHEET.width - SHEET.paddingX * 2

const BODY = '400 13px Roboto'

/**
 * Widths captions get on the printed sheet. Editor fields use them so that a long caption
 * never runs over the value next to it (two-column parts of the form).
 */
export const PRINT_LIMITS = {
  heading: { font: '400 24px Roboto', width: SHEET_CONTENT_WIDTH },
  counterpartyLabel: { font: '400 12px Roboto', width: 400 },
  warehouseLabel: { font: BODY, width: 104 },
  paymentTitle: { font: BODY, width: SHEET_CONTENT_WIDTH },
  /** Payment rows are a 160px caption column + value. */
  paymentLabel: { font: BODY, width: 156, suffix: ':' },
  /** Totals block is 320px: caption + value of up to "000 000 000.00". */
  totalLabel: { font: BODY, width: 196 },
  subtotalLabel: { font: BODY, width: 196, suffix: ', EUR' },
  vatLabel: { font: BODY, width: 196, suffix: ' 21% (incl.)' },
  grandTotalLabel: { font: '500 14px Roboto', width: 180, suffix: ' €', uppercase: true },
} satisfies Record<string, WidthLimit>
