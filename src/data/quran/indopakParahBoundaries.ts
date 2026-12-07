// ==========================================
// INDO-PAK PARAH BOUNDARIES
// ==========================================

// Original Tanzil Ayah IDs.
// Separate reading divisions for Indo-Pak Parahs.
// Original Quran database remains unchanged.

const TOTAL_AYAHS = 6236;

const PARAH_START_IDS = [
  1, // Parah 1
  149, // Parah 2
  260, // Parah 3
  385, // Parah 4
  517, // Parah 5
  641, // Parah 6
  752, // Parah 7
  900, // Parah 8
  1042, // Parah 9
  1201, // Parah 10
  1329, // Parah 11
  1479, // Parah 12
  1649, // Parah 13
  1804, // Parah 14
  2030, // Parah 15
  2215, // Parah 16
  2484, // Parah 17
  2674, // Parah 18
  2876, // Parah 19
  3219, // Parah 20
  3385, // Parah 21
  3564, // Parah 22
  3727, // Parah 23
  4090, // Parah 24
  4265, // Parah 25
  4511, // Parah 26
  4706, // Parah 27
  5105, // Parah 28
  5242, // Parah 29
  5673, // Parah 30
] as const;

// ==========================================
// PARAH BOUNDARY TYPES
// ==========================================

export type IndoPakParahBoundary = {
  id: number;
  startAyahId: number;
  endAyahId: number;
  totalAyahs: number;
};

// ==========================================
// GENERATE COMPLETE PARAH RANGES
// ==========================================

export const INDO_PAK_PARAH_BOUNDARIES: readonly IndoPakParahBoundary[] =
  PARAH_START_IDS.map((startAyahId, index) => {
    const nextStartId = PARAH_START_IDS[index + 1];

    const endAyahId = nextStartId !== undefined ? nextStartId - 1 : TOTAL_AYAHS;

    return {
      id: index + 1,
      startAyahId,
      endAyahId,
      totalAyahs: endAyahId - startAyahId + 1,
    };
  });

// ==========================================
// VERIFY COMPLETE QURAN COVERAGE
// ==========================================

function verifyParahBoundaries(): void {
  if (INDO_PAK_PARAH_BOUNDARIES.length !== 30) {
    throw new Error("Invalid Indo-Pak Parah count.");
  }

  let expectedStartId = 1;

  let totalAyahs = 0;

  for (const boundary of INDO_PAK_PARAH_BOUNDARIES) {
    if (
      boundary.startAyahId !== expectedStartId ||
      boundary.endAyahId < boundary.startAyahId ||
      boundary.endAyahId > TOTAL_AYAHS
    ) {
      throw new Error(`Invalid boundary for Parah ${boundary.id}.`);
    }

    totalAyahs += boundary.totalAyahs;

    expectedStartId = boundary.endAyahId + 1;
  }

  if (totalAyahs !== TOTAL_AYAHS || expectedStartId !== TOTAL_AYAHS + 1) {
    throw new Error("Indo-Pak Parah coverage verification failed.");
  }
}

verifyParahBoundaries();

// ==========================================
// GET PARAH BY NUMBER
// ==========================================

export function getIndoPakParahBoundary(
  parahId: number,
): IndoPakParahBoundary | undefined {
  return INDO_PAK_PARAH_BOUNDARIES.find((boundary) => boundary.id === parahId);
}

// ==========================================
// GET PARAH BY AYAH ID
// ==========================================

export function getIndoPakParahByAyahId(
  ayahId: number,
): IndoPakParahBoundary | undefined {
  return INDO_PAK_PARAH_BOUNDARIES.find(
    (boundary) =>
      ayahId >= boundary.startAyahId && ayahId <= boundary.endAyahId,
  );
}
