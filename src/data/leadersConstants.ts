/**
 * Sumber data tunggal (single source of truth) untuk ejaan baku
 * nama pengurus OSMIS periode 2026–2027.
 */
export const BOARD_2026_2027 = {
  ketua: "Muhammad Tegar Bimantoro",
  wakilKetua: "Abdullah Muadz",
  sekben: ["Ibrahim Zaki Maulana", "Jarir"],
  ketuaKeamanan: "Khadafi Agista Musyaffa",
  ketuaIbadah: "Muhammad Hanan",
  ketuaKebersihanOlahraga: "Raykhan Dwi Fardani",
  ketuaKesehatanDapur: "Muhammad Azzam Tsabit",
  ketuaBahasa: "Maula Ali Hudzaifah",
  ketuaSarpras: "Simbian Mahesa Nazhwi",
} as const;

export const LEADER_NAME_MAP: Record<string, string> = {
  // Normalisasi variasi ejaan agar selalu seragam di semua komponen
  "simbian mahesa naszhwi": BOARD_2026_2027.ketuaSarpras,
  "simbian mahesa nazhwi": BOARD_2026_2027.ketuaSarpras,
  "khadafi agista musyafa": BOARD_2026_2027.ketuaKeamanan,
  "khadafi agista m.": BOARD_2026_2027.ketuaKeamanan,
  "khadafi agista musyaffa": BOARD_2026_2027.ketuaKeamanan,
};

export function normalizeLeaderName(name: string): string {
  const key = name.trim().toLowerCase().replace(/\s+/g, " ");
  return LEADER_NAME_MAP[key] || name;
}
