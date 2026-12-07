// The eight original clubs of the Monsoon Cup: names, kits, formations, tactics and squads.
// Every name here is invented for this game. Ratings run 0..1: pace, pass, shot, tackle, keep, engine.

/** Formation slots as fractions of the pitch: x from own goal (0) to the rival goal (1), y across. */
export const FORMATIONS = {
  '4-3-3': [
    ['GK', 0.04, 0.5], ['RB', 0.24, 0.84], ['CB', 0.2, 0.62], ['CB', 0.2, 0.38], ['LB', 0.24, 0.16],
    ['DM', 0.38, 0.5], ['CM', 0.5, 0.68], ['CM', 0.5, 0.32],
    ['RW', 0.7, 0.86], ['ST', 0.76, 0.5], ['LW', 0.7, 0.14],
  ],
  '4-4-2': [
    ['GK', 0.04, 0.5], ['RB', 0.24, 0.84], ['CB', 0.2, 0.62], ['CB', 0.2, 0.38], ['LB', 0.24, 0.16],
    ['RM', 0.5, 0.86], ['CM', 0.46, 0.6], ['CM', 0.46, 0.4], ['LM', 0.5, 0.14],
    ['ST', 0.74, 0.6], ['ST', 0.74, 0.4],
  ],
  '3-5-2': [
    ['GK', 0.04, 0.5], ['CB', 0.2, 0.72], ['CB', 0.18, 0.5], ['CB', 0.2, 0.28],
    ['RWB', 0.46, 0.9], ['CM', 0.44, 0.64], ['DM', 0.36, 0.5], ['CM', 0.44, 0.36], ['LWB', 0.46, 0.1],
    ['ST', 0.74, 0.6], ['ST', 0.74, 0.4],
  ],
};

const club = (id, name, short, nickname, primary, secondary, trim, formation, press, tempo, strength, squad) => ({
  id, name, short, nickname, kit: { primary, secondary, trim }, formation, tactics: { press, tempo }, strength, squad,
});

// Squad rows: [number, first name, surname, pace, pass, shot, tackle, keep, engine]
export const CLUBS = [
  club('khu', 'Kopi Hill United', 'KHU', 'The Roasters', '#b3262e', '#f4e3c1', '#2a1210', '4-3-3', 'high', 'short', 0.78, [
    [1, 'Bagas', 'Wiratama', 0.4, 0.5, 0.1, 0.3, 0.84, 0.7],
    [2, 'Dimas', 'Saputra', 0.78, 0.62, 0.3, 0.7, 0, 0.86],
    [4, 'Rizal', 'Hartono', 0.6, 0.58, 0.3, 0.84, 0, 0.74],
    [5, 'Yoga', 'Permana', 0.58, 0.6, 0.28, 0.8, 0, 0.76],
    [3, 'Teguh', 'Santoso', 0.8, 0.6, 0.32, 0.68, 0, 0.84],
    [6, 'Arif', 'Nugraha', 0.62, 0.78, 0.44, 0.76, 0, 0.9],
    [8, 'Gilang', 'Pradana', 0.7, 0.86, 0.62, 0.56, 0, 0.88],
    [10, 'Fajar', 'Setiadi', 0.74, 0.9, 0.76, 0.42, 0, 0.8],
    [7, 'Andre', 'Kusuma', 0.9, 0.7, 0.7, 0.34, 0, 0.82],
    [9, 'Ilham', 'Ramadhan', 0.82, 0.62, 0.88, 0.3, 0, 0.78],
    [11, 'Wahyu', 'Prakoso', 0.88, 0.72, 0.72, 0.32, 0, 0.8],
  ]),
  club('tlm', 'Teluk Mariners', 'TLM', 'The Tide', '#1f8a8a', '#f3f7f6', '#0b3b3d', '4-4-2', 'mid', 'direct', 0.74, [
    [1, 'Hendra', 'Lautan', 0.42, 0.48, 0.1, 0.3, 0.8, 0.7],
    [2, 'Reza', 'Karang', 0.76, 0.58, 0.28, 0.72, 0, 0.82],
    [5, 'Bima', 'Sauh', 0.56, 0.54, 0.3, 0.86, 0, 0.74],
    [6, 'Doni', 'Pasang', 0.58, 0.56, 0.26, 0.82, 0, 0.72],
    [3, 'Eko', 'Dermaga', 0.78, 0.58, 0.3, 0.7, 0, 0.82],
    [7, 'Joko', 'Ombak', 0.86, 0.68, 0.62, 0.4, 0, 0.84],
    [8, 'Sandi', 'Kemudi', 0.66, 0.8, 0.5, 0.64, 0, 0.88],
    [4, 'Ari', 'Jangkar', 0.62, 0.76, 0.46, 0.72, 0, 0.86],
    [11, 'Putra', 'Selat', 0.84, 0.66, 0.6, 0.38, 0, 0.82],
    [9, 'Galih', 'Mercusuar', 0.78, 0.56, 0.86, 0.32, 0, 0.76],
    [10, 'Rangga', 'Buih', 0.86, 0.74, 0.8, 0.3, 0, 0.78],
  ]),
  club('gnr', 'Gunung Ravens', 'GNR', 'The Ravens', '#1d1d22', '#e7b733', '#e7b733', '3-5-2', 'high', 'direct', 0.71, null),
  club('swh', 'Sawah Harvesters', 'SWH', 'The Harvest', '#2f8f3a', '#f2d34a', '#173f1b', '4-4-2', 'low', 'short', 0.66, null),
  club('rtc', 'Rantau Comets', 'RTC', 'The Comets', '#1c2f6b', '#f08a24', '#f08a24', '4-3-3', 'mid', 'direct', 0.68, null),
  club('lbf', 'Lembah Fireflies', 'LBF', 'The Glow', '#5b2a86', '#b6e64a', '#b6e64a', '4-3-3', 'high', 'short', 0.64, null),
  club('plb', 'Pelabuhan Anchors', 'PLB', 'The Anchors', '#7cc3ea', '#16365c', '#16365c', '4-4-2', 'low', 'direct', 0.62, null),
  club('kbw', 'Kabut Wanderers', 'KBW', 'The Mist', '#6c6f78', '#e2458f', '#e2458f', '3-5-2', 'mid', 'short', 0.6, null),
];

const FIRST = ['Adi', 'Bayu', 'Candra', 'Dedi', 'Eka', 'Farhan', 'Guntur', 'Hadi', 'Iwan', 'Jaya', 'Kevin', 'Lutfi', 'Mahesa', 'Nanda', 'Oki', 'Panji', 'Raka', 'Satria', 'Tomi', 'Umar', 'Vino', 'Yusuf'];
const LAST = ['Awan', 'Bintang', 'Cahya', 'Delta', 'Embun', 'Fajri', 'Gemilang', 'Halim', 'Iskandar', 'Jati', 'Kelana', 'Langit', 'Mentari', 'Nirwana', 'Pelangi', 'Rimba', 'Samudra', 'Tirta', 'Wijaya', 'Yudha'];

/** Clubs written without a squad get one built from their seed, so every club has eleven names. */
function buildSquad(clubIndex, formation, strength) {
  const slots = FORMATIONS[formation];
  return slots.map(([role], i) => {
    const k = clubIndex * 31 + i * 7;
    const base = strength - 0.08 + ((k * 13) % 17) / 100;
    const attack = /ST|W|AM/.test(role) ? 0.16 : 0;
    const defend = /CB|B$|DM/.test(role) ? 0.16 : 0;
    return [i === 0 ? 1 : i + 1, FIRST[k % FIRST.length], LAST[(k * 3 + clubIndex) % LAST.length],
      base + 0.06, base, base - 0.1 + attack, base - 0.12 + defend, role === 'GK' ? base + 0.06 : 0, base + 0.04];
  });
}

/** The full player records of a club, one per formation slot, in slot order. */
export function squadOf(clubData) {
  const index = CLUBS.indexOf(clubData);
  const rows = clubData.squad ?? buildSquad(index, clubData.formation, clubData.strength);
  const slots = FORMATIONS[clubData.formation];
  return rows.map((row, i) => ({
    number: row[0], first: row[1], name: row[2], role: slots[i][0],
    pace: row[3], pass: row[4], shot: row[5], tackle: row[6], keep: row[7], engine: row[8],
  }));
}

export function clubById(id) {
  return CLUBS.find((c) => c.id === id) ?? CLUBS[0];
}
