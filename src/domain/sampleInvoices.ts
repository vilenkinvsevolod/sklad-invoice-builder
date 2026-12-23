import type { Invoice, InvoiceLine, InvoiceService } from './invoice'
import { addDays, todayIso } from './format'

/**
 * Sample documents for the preview. Data mirrors the Figma print form
 * ("Invoice · with logo, several VAT rates and services").
 */

/** Sample organization logo, as it would come from the organization settings. */
const SELLER_LOGO =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">' +
      '<circle cx="28" cy="28" r="26" fill="none" stroke="#8a6d1f" stroke-width="3"/>' +
      '<circle cx="28" cy="28" r="19" fill="#b08d2c"/>' +
      '<text x="28" y="35" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#fff" text-anchor="middle">A</text>' +
      '</svg>',
  )

const seller = {
  name: 'AGARO COIN AUCTION, S.L.',
  logo: SELLER_LOGO,
  address: 'Pg. del Mar, 32, 17220 Sant Feliu de Guíxols, Girona, Spain',
  taxId: 'ESB55123456',
  regNumber: 'B-55123456',
  email: 'info@agarosl.com',
  phone: '+34 (640) 32-56-91',
  website: 'agarosl.com',
}

const customer = {
  name: 'ORANTA L.L.C-FZ',
  address: 'PO Box 6009 UAE, Dubai, Meydan Road, NAD Al Sheba, Meydan Grandstand 6th Floor, office 013',
  taxId: 'AE100234567800003',
  regNumber: '2309431',
  email: 'billing@oranta.ae',
  phone: '+971 4 555 0134',
}

const bank = {
  bankName: 'BBVA',
  bankAddress: 'Pg. del Mar, 32, 17220 Sant Feliu de Guíxols, Girona',
  recipient: 'AGARO COIN AUCTION, S.L.',
  iban: 'ES52 0182 5117 0702 0159 5495',
  swift: 'BBVAESMMXXX',
}

const warehouse = { name: 'Main warehouse', address: 'Carrer de la Riera, 14, 17220 Sant Feliu de Guíxols' }

const shortLines: InvoiceLine[] = [
  line(1, '581936472', '12', 'Austria, 1 ducat 1915, Au', 1, 450, 0),
  line(2, '581936473', '13', 'USA, 1 dollar 1921 Morgan, Philadelphia mint, silver .900, NGC MS63 prooflike', 2, 75, 0),
  line(3, '581936480', '27', 'France, 20 francs 1860, Au', 1, 520, 0),
  line(4, '581936491', '41', 'Coin album for 60 coins', 1, 40, 21),
]

const COINS = [
  'Great Britain, 1 sovereign 1911, Au',
  'Russia, 5 roubles 1899, Au',
  'Spain, 8 escudos 1788, Au',
  'Germany, 20 mark 1913 Prussia, Au',
  'Netherlands, 10 gulden 1925, Au',
  'Switzerland, 20 francs 1935 L, Au',
  'Mexico, 50 pesos 1947, Au',
  'Italy, 20 lire 1882, Au',
  'Belgium, 5 francs 1869, Ag',
  'Austria-Hungary, 4 ducats 1915, Franz Joseph I, official restrike, gold .986, PCGS MS64',
]

const longLines: InvoiceLine[] = Array.from({ length: 28 }, (_, i) => {
  const title = COINS[i % COINS.length] ?? 'Coin'
  const isAccessory = i % 9 === 8
  return line(
    i + 1,
    String(581937000 + i * 7),
    String(100 + i),
    isAccessory ? 'Coin capsule set, 30 mm' : title,
    isAccessory ? 3 : 1,
    isAccessory ? 12.5 : 180 + ((i * 97) % 900),
    isAccessory ? 21 : 0,
    'pcs',
    i % 5 === 0 ? 5 : 0,
  )
})

function line(
  n: number,
  article: string,
  lot: string,
  title: string,
  quantity: number,
  price: number,
  vatRate: number,
  unit = 'pcs',
  discountPercent = 0,
): InvoiceLine {
  return {
    id: `line-${n}`,
    systemId: String(1000230 + n),
    article,
    lotNumber: lot,
    auctionNumber: 'LB №125',
    title,
    quantity,
    unit,
    price,
    discountPercent,
    vatRate,
  }
}

/** The document's "Services" table, amounts and VAT as the backend returns them (prices include VAT). */
const services: InvoiceService[] = [
  { id: 'svc-1', systemId: 'SRV-00004', article: '', name: 'Delivery', quantity: 1, price: 25, amount: 25, vatRate: 21, vatAmount: 4.34 },
  { id: 'svc-2', systemId: 'SRV-00007', article: '', name: 'Shipment insurance', quantity: 1, price: 10, amount: 10, vatRate: 21, vatAmount: 1.74 },
]

/** Synonyms from References → VAT: 0% has none, so it is printed as a percentage. */
const vatCodes: Record<number, string> = { 21: 'A', 10: 'B' }

/** Issued today, so "Valid until" on the sheet matches the date in the editor. */
const today = todayIso()

const base = {
  date: today,
  dueDate: addDays(today, 10),
  currency: 'EUR' as const,
  pricesIncludeVat: true,
  seller,
  customer,
  warehouse,
  bank,
  services,
  vatCodes,
}

const shortInvoice: Invoice = { ...base, number: 'ESP00000002', lines: shortLines }
const longInvoice: Invoice = { ...base, number: 'ESP00000003', lines: longLines }

export const SAMPLE_INVOICES = {
  short: { label: '4 items', invoice: shortInvoice },
  long: { label: '28 items', invoice: longInvoice },
} as const

export type SampleKey = keyof typeof SAMPLE_INVOICES
