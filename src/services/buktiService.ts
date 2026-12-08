// (modul 5) Penyimpanan sementara URI foto bukti per ID pinjaman selama sesi app berjalan
const buktiFotoMap: Record<string, string> = {};

/** Ambil URI foto bukti untuk pinjaman tertentu, atau null jika belum ada. */
export function getBuktiFoto(id: string): string | null {
  return buktiFotoMap[id] ?? null;
}

/** Simpan URI foto bukti untuk pinjaman tertentu. */
export function setBuktiFoto(id: string, uri: string): void {
  buktiFotoMap[id] = uri;
}

/** Hapus URI foto bukti untuk pinjaman tertentu. */
export function hapusBuktiFoto(id: string): void {
  delete buktiFotoMap[id];
}
