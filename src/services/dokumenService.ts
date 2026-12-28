import AsyncStorage from "@react-native-async-storage/async-storage";
import { DokumenLampiran } from "../types/pinjaman";

// Modul 4 & 5: Menyimpan daftar dokumen/nota lampiran pinjaman secara permanen di AsyncStorage.
const DOKUMEN_STORAGE_KEY = "balikinya_dokumen_v1";

function formatTanggalSekarang(): string {
  const now = new Date();
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const d = String(now.getDate()).padStart(2, "0");
  return `${d} ${bulan[now.getMonth()]} ${now.getFullYear()}`;
}

export async function getDaftarDokumen(): Promise<DokumenLampiran[]> {
  try {
    const raw = await AsyncStorage.getItem(DOKUMEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DokumenLampiran[]) : [];
  } catch {
    return [];
  }
}

export async function simpanDokumen(
  doc: Omit<DokumenLampiran, "id" | "tanggalSimpan">
): Promise<DokumenLampiran[]> {
  const current = await getDaftarDokumen();
  const baru: DokumenLampiran = {
    ...doc,
    id: String(Date.now()),
    tanggalSimpan: formatTanggalSekarang(),
  };
  const updated = [baru, ...current];
  await AsyncStorage.setItem(DOKUMEN_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function hapusDokumen(id: string): Promise<DokumenLampiran[]> {
  const current = await getDaftarDokumen();
  const updated = current.filter((d) => d.id !== id);
  await AsyncStorage.setItem(DOKUMEN_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
