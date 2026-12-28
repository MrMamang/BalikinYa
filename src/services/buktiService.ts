import AsyncStorage from "@react-native-async-storage/async-storage";

// Modul 4 & 5: Simpan URI foto bukti secara permanen di perangkat (tahan app restart).
const BUKTI_STORAGE_KEY = "balikinya_bukti_foto_v1";

async function readBuktiMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(BUKTI_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}

async function writeBuktiMap(map: Record<string, string>): Promise<void> {
  await AsyncStorage.setItem(BUKTI_STORAGE_KEY, JSON.stringify(map));
}

/** Ambil URI foto bukti untuk pinjaman tertentu, atau null jika belum ada. */
export async function getBuktiFoto(id: string): Promise<string | null> {
  const map = await readBuktiMap();
  return map[id] ?? null;
}

/** Simpan URI foto bukti untuk pinjaman tertentu secara permanen. */
export async function setBuktiFoto(id: string, uri: string): Promise<void> {
  const map = await readBuktiMap();
  map[id] = uri;
  await writeBuktiMap(map);
}

/** Hapus URI foto bukti untuk pinjaman tertentu. */
export async function hapusBuktiFoto(id: string): Promise<void> {
  const map = await readBuktiMap();
  delete map[id];
  await writeBuktiMap(map);
}
