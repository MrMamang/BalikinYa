import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pinjaman, StatusPinjam } from "../types/pinjaman";
import { delay } from "../utils/delay";

const STORAGE_KEY = "balikinya_pinjaman_v1";

const seedPinjaman: Pinjaman[] = [
  {
    id: "1",
    barang: "Charger Laptop",
    peminjam: "Andi",
    tanggalPinjam: "01 Okt 2026",
    batasKembali: "05 Okt 2026",
    status: "telat",
    catatan: "Charger warna hitam",
  },
  {
    id: "2",
    barang: "Buku Algoritma",
    peminjam: "Budi",
    tanggalPinjam: "03 Okt 2026",
    batasKembali: "12 Okt 2026",
    status: "dipinjam",
  },
  {
    id: "3",
    barang: "Payung Biru",
    peminjam: "Citra",
    tanggalPinjam: "28 Sep 2026",
    batasKembali: "02 Okt 2026",
    status: "kembali",
  },
  {
    id: "4",
    barang: "Flashdisk 32GB",
    peminjam: "Dewi",
    tanggalPinjam: "05 Okt 2026",
    batasKembali: "15 Okt 2026",
    status: "dipinjam",
  },
];

async function readStoredPinjaman(): Promise<Pinjaman[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedPinjaman));
    return [...seedPinjaman];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as Pinjaman[];
    }
  } catch {
    // Jika JSON rusak, pulihkan data awal
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedPinjaman));
  return [...seedPinjaman];
}

async function writeStoredPinjaman(list: Pinjaman[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// Promise manual (Modul 3): resolve kalau sukses membaca storage, reject kalau gagal
export function getPinjaman(): Promise<Pinjaman[]> {
  return new Promise((resolve, reject) => {
    (async () => {
      try {
        await delay(300);
        const list = await readStoredPinjaman();
        resolve(list);
      } catch (err) {
        reject(
          err instanceof Error
            ? err.message
            : "Gagal memuat data pinjaman dari penyimpanan lokal"
        );
      }
    })();
  });
}

// Async function custom (pakai await) — mengambil detail satu pinjaman dari AsyncStorage
export async function getPinjamanById(id: string): Promise<Pinjaman> {
  await delay(250);
  const list = await readStoredPinjaman();
  const found = list.find((p) => p.id === id);
  if (!found) throw new Error("Pinjaman tidak ditemukan");
  return found;
}

// Tambah pinjaman baru dan simpan permanen ke AsyncStorage
export async function tambahPinjaman(
  input: Omit<Pinjaman, "id">
): Promise<Pinjaman[]> {
  const list = await readStoredPinjaman();
  const itemBaru: Pinjaman = {
    ...input,
    id: String(Date.now()),
  };
  const updated = [itemBaru, ...list];
  await writeStoredPinjaman(updated);
  return updated;
}

// Ubah status pinjaman dan simpan permanen ke AsyncStorage
export async function updateStatusPinjaman(
  id: string,
  status: StatusPinjam
): Promise<Pinjaman[]> {
  const list = await readStoredPinjaman();
  const updated = list.map((p) => (p.id === id ? { ...p, status } : p));
  await writeStoredPinjaman(updated);
  return updated;
}

// Hapus pinjaman dari AsyncStorage
export async function hapusPinjaman(id: string): Promise<Pinjaman[]> {
  const list = await readStoredPinjaman();
  const updated = list.filter((p) => p.id !== id);
  await writeStoredPinjaman(updated);
  return updated;
}
