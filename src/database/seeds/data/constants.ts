// =============================================================================
// Shared dummy-data constants for Deraigo dev seeders.
// Pakistan-only locations, activewear colorway, standard apparel sizes, and a
// pool of REAL images.unsplash.com photo IDs (verified — not source.unsplash.com,
// which Unsplash fully sunset in June 2024).
// =============================================================================

// ─── Unsplash image pool (activewear / undergarments themed) ───
// Helper builds a proper CDN URL with sizing params from a bare photo id.
export function unsplash(id: string, w = 1200, h = 1500): string {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
}

export const IMG = {
  womensBlackSportsBra: 'photo-1434719079929-f61498a4828e',
  womensPinkSportsBraLeggings: 'photo-1606902965551-dce093cda6e7',
  womensGreenSportsBra: 'photo-1682523426986-92746735ccc2',
  womensPinkBikiniTop: 'photo-1604603565810-9f2a167d6b6e',
  drawstringPouchBag: 'photo-1595909315417-2edd382a56dc',
  womensWhiteSportsBraPurpleLeggings: 'photo-1594730036615-a0f77497536f',
  womensWhiteOutfit: 'photo-1661181358305-c53572a4a103',
  adidasStyleShirt: 'flagged/photo-1580236922810-921cb4267a66',
  womensPinkSportsBraOutdoors: 'photo-1759476530926-f80b01cb6c27',
  womensBrownBraBrownLeggings: 'photo-1597299001669-6454fec8ac25',
  womensBlueLeggings: 'photo-1597460970375-1449df2fb73a',
  womensBrownBikini: 'photo-1597297260448-3cc8d0a38388',
  womensBlackTop: 'photo-1767958535526-10e31ae037a4',
  womensCapSportsBra: 'photo-1768407683326-39eab5ffe373',
  womensOrangeSportsBra: 'photo-1635863637085-caaf8653938b',
  womensGymSportsBra: 'photo-1770026136865-756478c79cfb',
  groupActivewear: 'photo-1645318801217-143533cb559f',
  womanInField: 'photo-1645207803533-e2cfe1382f2c',
  womensSportsBraLeggingsYoga: 'photo-1645318800735-737d3a422de6',
  womensBlackWhiteOutfit: 'photo-1645318800862-0d343ebd4e6a',
  womensActivewearSitting: 'photo-1552364142-f06dd635a796',
  mensSoccerActivewear: 'photo-1679768763201-e07480531b49',
  mensDarkRoomActivewear: 'photo-1668260920944-ec171ceb8633',
  womensBlackTankLeggingsYoga: 'photo-1618259181324-86a49fe68099',
  bluePantsPinkShoes: 'photo-1586930713012-7059dc74a72b',
  womensBasketballCourt: 'photo-1699065186298-7f963b0d8c81',
  womensParkingLot: 'photo-1699065186329-097ea2d9c07f',
  womensHoodie: 'photo-1515614557830-ae0df9016e19',
  blackJacketYellowCap: 'photo-1609138273459-0c945e28fdbf',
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
  {
    key: 'state-based-tax',
    name: 'State-based tax resolution',
    isEnabledStore: false,
    isEnabledAdmin: true,
  },
  {
    key: 'wallet-withdrawals',
    name: 'Wallet withdrawals',
    isEnabledStore: false,
    isEnabledInsider: false,
  },
  { key: 'refund-to-wallet', name: 'Refund to wallet', isEnabledAdmin: false },
  { key: 'flash-sales', name: 'Flash sales', isEnabledStore: false },
  {
    key: 'insider-membership',
    name: 'Insider membership portal',
    isEnabledInsider: false,
  },
  {
    key: 'gift-cards',
    name: 'Gift cards',
    isEnabledStore: false,
    isEnabledAdmin: false,
  },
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
  {
    key: 'wallet-withdrawals',
    name: 'Wallet withdrawals',
    isEnabledStore: false, // dark launch — verify karein phir admin panel se on karein
  },
  // ... baaki
];
