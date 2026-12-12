// Bonita's starting menu, copied into the database the first time the site runs.
// After that she edits services from her account page. Prices are in pence, durations in minutes.
const prep = [
  'A brief consultation to discuss your desired look',
  'A lash bath and full lash prep to cleanse and prepare the natural lashes',
];
const infill = [
  'A lash bath to thoroughly cleanse the lashes',
  'Removal of any outgrown lashes before filling the set',
  'A full infill service to refresh and maintain your lashes',
];

export const SEED = [
  {
    id: 'full',
    name: 'Full sets',
    items: [
      { id: 'hybrid-full', name: 'Hybrid Full Set', mins: 180, price: 6000, desc: 'A mix of classic and volume lashes for a soft, full look. The perfect in between.', incl: prep },
      { id: 'light-volume-full', name: 'Light Volume Full Set', mins: 180, price: 6500, desc: 'A mix of classic and volume lashes for a soft, fluffy finish with extra fullness. More definition than a hybrid, without a full Russian look.', incl: prep },
      { id: 'angel-full', name: 'Angel Set', mins: 180, price: 6500, desc: 'A soft, lightweight set using narrow fans for a natural, airy finish with subtle definition. Perfect if you prefer a more natural look.', incl: prep },
      { id: 'wispy-full', name: 'Wispy Set', mins: 180, price: 6500, desc: 'A textured set using semi closed fans and longer lashes for a soft, wispy finish with added length and light definition.', incl: ['A lash bath to cleanse before application', 'An eye assessment before your set is mapped'] },
      { id: 'anime-full', name: 'Anime Set', mins: 180, price: 7000, desc: 'Defined spikes across the eye with shorter fans in between for a bold, separated finish.', incl: prep },
      { id: 'russian-full', name: 'Russian Volume Full Set', mins: 180, price: 7000, desc: 'Dense, fluffy lashes made with lightweight volume fans. Perfect for a bold, full glam look.', incl: prep },
    ],
  },
  {
    id: 'infill',
    name: 'Infills',
    items: [
      { id: 'hybrid-infill', name: 'Hybrid Infill', mins: 90, price: 4500, incl: infill },
      { id: 'light-volume-infill', name: 'Light Volume Infill', mins: 90, price: 5000, incl: infill },
      { id: 'angel-infill', name: 'Angel Infill', mins: 100, price: 5000, incl: infill },
      { id: 'wispy-infill', name: 'Wispy Infill', mins: 100, price: 5000, incl: infill },
      { id: 'anime-infill', name: 'Anime Infill', mins: 100, price: 5500, incl: infill },
      { id: 'russian-infill', name: 'Russian Volume Infill', mins: 120, price: 5500, incl: infill },
    ],
  },
  {
    id: 'other',
    name: 'Mini fill and removal',
    items: [
      { id: 'mini-fill', name: 'Mini Fill', mins: 60, price: 3500, desc: 'A quick top up to keep your set looking full.', policy: 'Mini fills are only available within 10 days of your previous lash appointment. After 10 days, please book a full infill instead.' },
      { id: 'removal', name: 'Lash Removal', mins: 30, price: 1500, desc: 'A gentle, safe process to remove lash extensions without damaging your natural lashes.' },
    ],
  },
];

export const CATEGORY_NAMES = { full: 'Full sets', infill: 'Infills', other: 'Mini fill and removal' };
