// ─── Unsplash image pool (activewear / undergarments themed) ───
// Helper builds a proper CDN URL with sizing params from a bare photo id.
export function unsplash(id: string, w = 1200, h = 1500): string {
  const clean = id.replace(/^flagged\//, '');
  return `https://images.unsplash.com/${clean}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
}

export const IMG = {
  womensBlackSportsBra: 'photo-1518310383802-640c2de311b2',
  womensGreenSportsBra: 'photo-1571019614242-c5c5dee9f50b',
  womensPinkSportsBraLeggings: 'photo-1518310383802-640c2de311b2',
  womensWhiteSportsBraPurpleLeggings: 'photo-1518611012118-696072aa579a',
  womensCapSportsBra: 'photo-1594381898411-846e7d193883',
  womensOrangeSportsBra: 'photo-1544367567-0f2fcb009e0b',
  womensGymSportsBra: 'photo-1518310383802-640c2de311b2',
  womensBlueLeggings: 'photo-1506629082955-511b1aa562c8',
  womensBrownBraBrownLeggings: 'photo-1518310383802-640c2de311b2',
  womensSportsBraLeggingsYoga: 'photo-1544367567-0f2fcb009e0b',
  womensBlackWhiteOutfit: 'photo-1518611012118-696072aa579a',
  womensActivewearSitting: 'photo-1571019614242-c5c5dee9f50b',
  womensBlackTankLeggingsYoga: 'photo-1518611012118-696072aa579a',
  womensWhiteOutfit: 'photo-1518611012118-696072aa579a',
  womensPinkSportsBraOutdoors: 'photo-1594381898411-846e7d193883',
  womensBasketballCourt: 'photo-1571019613454-1cb2f99b2d8b',
  womensParkingLot: 'photo-1571019614242-c5c5dee9f50b',
  womensHoodie: 'photo-1556821840-3a63f95609a7',
  womensBlackTop: 'photo-1518310383802-640c2de311b2',
  womensPinkBikiniTop: 'photo-1594381898411-846e7d193883',
  womensBrownBikini: 'photo-1518310383802-640c2de311b2',
  mensSoccerActivewear: 'photo-1571019613454-1cb2f99b2d8b',
  mensDarkRoomActivewear: 'photo-1581009146145-b5ef0757e797',
  adidasStyleShirt: 'photo-1571019613454-1cb2f99b2d8b',
  groupActivewear: 'photo-1571019613454-1cb2f99b2d8b',
  womanInField: 'photo-1544367567-0f2fcb009e0b',
  bluePantsPinkShoes: 'photo-1506629082955-511b1aa562c8',
  blackJacketYellowCap: 'photo-1556821840-3a63f95609a7',
  drawstringPouchBag: 'photo-1553062407-98eeb64c6a62',
} as const;

// ─── Pakistan locations ───
export const PAKISTAN = {
  name: 'Pakistan',
  isoCode: 'PK',
  phoneCode: '+92',
};

export const PK_STATES: Array<{ name: string; cities: string[] }> = [
  {
    name: 'Punjab',
    cities: [
      'Lahore',
      'Faisalabad',
      'Rawalpindi',
      'Multan',
      'Gujranwala',
      'Sialkot',
      'Bahawalpur',
    ],
  },
  {
    name: 'Sindh',
    cities: ['Karachi', 'Hyderabad', 'Sukkur', 'Larkana'],
  },
  {
    name: 'Khyber Pakhtunkhwa',
    cities: ['Peshawar', 'Abbottabad', 'Mardan'],
  },
  {
    name: 'Balochistan',
    cities: ['Quetta', 'Gwadar'],
  },
  {
    name: 'Islamabad Capital Territory',
    cities: ['Islamabad'],
  },
  {
    name: 'Gilgit-Baltistan',
    cities: ['Gilgit', 'Skardu'],
  },
  {
    name: 'Azad Jammu & Kashmir',
    cities: ['Muzaffarabad', 'Mirpur'],
  },
];

// ─── Colors (activewear-appropriate palette) ───
export const COLORS: Array<{ name: string; hexCode: string }> = [
  { name: 'Jet Black', hexCode: '#0A0A0A' },
  { name: 'Pure White', hexCode: '#FFFFFF' },
  { name: 'Grey Melange', hexCode: '#9B9B9B' },
  { name: 'Charcoal', hexCode: '#36454F' },
  { name: 'Navy Blue', hexCode: '#1B2A4A' },
  { name: 'Maroon', hexCode: '#6E1423' },
  { name: 'Olive Green', hexCode: '#556B2F' },
  { name: 'Beige', hexCode: '#E8DCC8' },
  { name: 'Blush Pink', hexCode: '#E8B4BC' },
  { name: 'Sky Blue', hexCode: '#7EC8E3' },
  { name: 'Mustard', hexCode: '#D9A441' },
  { name: 'Wine Red', hexCode: '#8B0A1A' },
];

// ─── Sizes ───
export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const SOCK_SIZES = ['S (UK 3-6)', 'M (UK 7-9)', 'L (UK 10-12)'];

export const FEATURE_FLAGS_SEED = [
  // Order
  {
    key: 'bulk-sticker-printing',
    name: 'Bulk sticker printing',
    isEnabledAdmin: true,
  },
  {
    key: 'order-export',
    name: 'Order export (Excel/CSV)',
    isEnabledAdmin: true,
  },
  // Wallet
  {
    key: 'wallet-withdrawals',
    name: 'Wallet withdrawals',
    isEnabledStore: false,
  },
];
