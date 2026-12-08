import * as Clipboard from "expo-clipboard";
import { Pinjaman } from "../types/pinjaman";

/** Susun teks pengingat rapi dari rincian data pinjaman. */
export function buatPesanPengingat(item: Pinjaman): string {
  return (
    `Halo ${item.peminjam}, sekadar mengingatkan barang "${item.barang}" ` +
    `yang dipinjam sejak ${item.tanggalPinjam} batas kembalinya tanggal ${item.batasKembali} ` +
    `(status: ${item.status}). Terima kasih!`
  );
}

// (modul 5) Salin pesan pengingat ke clipboard perangkat menggunakan expo-clipboard
export async function salinPengingatPinjaman(item: Pinjaman): Promise<string> {
  const pesan = buatPesanPengingat(item);
  await Clipboard.setStringAsync(pesan);
  return pesan;
}
