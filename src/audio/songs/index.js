export const DEFAULT = "kebun-1";

export const SONG_FOR = {
  "kebun-1": () => import("./kebun-1.js"),
  "gua-kristal": () => import("./gua-kristal.js"),
  "pantai-kerang": () => import("./pantai-kerang.js"),
  "bukit-salju": () => import("./bukit-salju.js"),
  "hutan-kabut": () => import("./hutan-kabut.js"),
  "kuil-hutan": () => import("./kuil-hutan.js"),
  "istana-awan": () => import("./istana-awan.js"),
  "oasis-bulan": () => import("./oasis-bulan.js"),
  "rawa-kunang": () => import("./rawa-kunang.js"),
  "pasar-peri": () => import("./pasar-peri.js"),
  "gunung-api": () => import("./gunung-api.js"),
  "taman-lebah": () => import("./taman-lebah.js"),
  "teluk-karam": () => import("./teluk-karam.js"),
  "perpustakaan-tock": () => import("./perpustakaan-tock.js"),
  "menara-jam": () => import("./menara-jam.js"),
  "taman-karang": () => import("./taman-karang.js"),
  "bambu-angin": () => import("./bambu-angin.js"),
  "tambang-permata": () => import("./tambang-permata.js"),
  "kastil-bulan": () => import("./kastil-bulan.js"),
  "pohon-bintang": () => import("./pohon-bintang.js"),
  "menu-theme": () => import("./menu-theme.js"),
};

/**
 * @param {string} levelId
 * @returns {Promise<Object>}
 */
export async function loadSong(levelId) {
  const load = SONG_FOR[levelId] || SONG_FOR[DEFAULT];
  try {
    return (await load()).default;
  } catch {
    return (await SONG_FOR[DEFAULT]()).default;
  }
}
