// Seeded demo shops. Kept out of the public shop list and order flow.
// Live shop 1891a9a0-5445-49e9-b143-be5bb01d9826 (shivam) is not in this set.
// A shop added after this set still appears once it is active.
const DEMO_SHOP_IDS = new Set([
  '11be46de-0e4f-4d52-a492-10c136d72c6a',
  '22e7b2e8-25c1-41e7-8219-e416a906ce30',
  '4c991eaa-1320-402e-84d3-971a774846aa',
  '0c556f1f-bb0d-4f60-87a4-42bd76d02f5d',
  '69e89e19-21af-4e3d-894e-4f492973516a',
  '949676f6-1eac-4b3f-8315-0f7eb44b6230',
  '8f7279c8-3db7-4d9f-9204-9a37bdd2a622',
  'e5f399f9-a589-4ae9-86e7-fe2eda4a99b0',
  '22f3b091-d608-49fa-9769-732a5c62ad5d',
  '81606c75-97a9-42c1-b516-8395aa93001c',
  'f82fc288-ada6-49b8-80ce-c0336d4e60e2',
  'c0378c4c-58ca-453b-a8c2-6d0d59db6e8d',
  '4f536e1d-10cb-4713-b28a-26cb634f7a98',
])

export const isDemoShop = (shopOrId) => {
  const id = typeof shopOrId === 'string' ? shopOrId : shopOrId?.id
  return Boolean(id && DEMO_SHOP_IDS.has(id))
}
