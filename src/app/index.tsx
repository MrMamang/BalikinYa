import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { styles } from "../constants/styles";
import { Pinjaman, StatusPinjam } from "../types/pinjaman";
import {
  getPinjaman,
  tambahPinjaman,
  updateStatusPinjaman,
} from "../services/pinjamanService";
import { useAuth } from "../context/AuthContext";
import { ensureLocalNotificationReady } from "../services/notificationService";
import { showAlert } from "../utils/dialog";

// Fixed Notification Identifier agar notifikasi kondisi barang tidak menumpuk dobel
const DIPINJAM_NOTIF_ID = "balikinya-barang-dipinjam";
const OVERDUE_NOTIF_ID = "balikinya-barang-telat";

const daftarStatus: StatusPinjam[] = ["dipinjam", "telat", "kembali"];

// Custom Function (Modul 1): warna badge status
const warnaStatus = (status: StatusPinjam): string => {
  if (status === "kembali") return "#16a34a";
  if (status === "telat") return "#dc2626";
  return "#f59e0b";
};

// Custom Function + Loop eksplisit for...of (Modul 1): hitung ringkasan status
function hitungRingkasan(items: Pinjaman[]): Record<StatusPinjam, number> {
  const hasil: Record<StatusPinjam, number> = {
    dipinjam: 0,
    telat: 0,
    kembali: 0,
  };
  for (const item of items) {
    hasil[item.status] += 1;
  }
  return hasil;
}

function formatTanggalHariIni(): string {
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

export default function Index() {
  const router = useRouter();
  const { user, role, isAdmin } = useAuth();
  const [dataPinjaman, setDataPinjaman] = useState<Pinjaman[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // State modal tambah pinjaman (khusus Admin)
  const [modalTambah, setModalTambah] = useState<boolean>(false);
  const [barangBaru, setBarangBaru] = useState<string>("");
  const [peminjamBaru, setPeminjamBaru] = useState<string>("");
  const [batasKembaliBaru, setBatasKembaliBaru] = useState<string>("");
  const [statusBaru, setStatusBaru] = useState<StatusPinjam>("dipinjam");
  const [catatanBaru, setCatatanBaru] = useState<string>("");
  const [menyimpan, setMenyimpan] = useState<boolean>(false);

  const muatPinjaman = useCallback(() => {
    setError("");
    getPinjaman()
      .then((result) => setDataPinjaman(result))
      .catch((err: string) => setError(err))
      .finally(() => setLoading(false));
  }, []);

  // Muat awal saat mount (Modul 2 useEffect + Modul 3 .then())
  useEffect(() => {
    muatPinjaman();
  }, [muatPinjaman]);

  // Sinkronisasi ulang saat kembali dari halaman Detail (hapus/ubah status)
  useFocusEffect(
    useCallback(() => {
      if (!loading) {
        getPinjaman()
          .then((result) => setDataPinjaman(result))
          .catch(() => {});
      }
    }, [loading])
  );

  // Notifikasi otomatis selama masih ada barang berstatus "dipinjam" (sudah dibersihkan dari duplikat)
  useEffect(() => {
    if (loading || Platform.OS === "web") return;
    const dipinjam = dataPinjaman.filter((p) => p.status === "dipinjam");

    const jalankan = async () => {
      if (dipinjam.length === 0) {
        await Notifications.dismissNotificationAsync(DIPINJAM_NOTIF_ID);
        return;
      }
      const ready = await ensureLocalNotificationReady();
      if (!ready) return;

      await Notifications.scheduleNotificationAsync({
        identifier: DIPINJAM_NOTIF_ID,
        content: {
          title: `${dipinjam.length} Barang Sedang Dipinjam`,
          body: `${dipinjam[0].barang} masih dipinjam oleh ${dipinjam[0].peminjam}.`,
          sound: true,
          data: { screen: "/detail/[id]", id: dipinjam[0].id },
        },
        trigger: Platform.OS === "android" ? { channelId: "default" } : null,
      });
    };

    jalankan();
  }, [dataPinjaman, loading]);

  // Notifikasi otomatis selama masih ada barang berstatus "telat"
  useEffect(() => {
    if (loading || Platform.OS === "web") return;
    const telat = dataPinjaman.filter((p) => p.status === "telat");

    const jalankan = async () => {
      if (telat.length === 0) {
        await Notifications.dismissNotificationAsync(OVERDUE_NOTIF_ID);
        return;
      }
      const ready = await ensureLocalNotificationReady();
      if (!ready) return;

      await Notifications.scheduleNotificationAsync({
        identifier: OVERDUE_NOTIF_ID,
        content: {
          title: `${telat.length} Barang Telat Kembali`,
          body: `${telat[0].barang} (${telat[0].peminjam}) melewati batas pengembalian.`,
          sound: true,
          data: { screen: "/detail/[id]", id: telat[0].id },
        },
        trigger: Platform.OS === "android" ? { channelId: "default" } : null,
      });
    };

    jalankan();
  }, [dataPinjaman, loading]);

  // Ubah status menjadi "kembali" dan simpan permanen ke AsyncStorage (khusus Admin)
  const tandaiKembali = async (id: string) => {
    if (!isAdmin) return;
    try {
      const updated = await updateStatusPinjaman(id, "kembali");
      setDataPinjaman(updated);
    } catch {
      showAlert("Gagal", "Tidak dapat memperbarui status pinjaman.");
    }
  };

  const resetForm = () => {
    setBarangBaru("");
    setPeminjamBaru("");
    setBatasKembaliBaru("");
    setStatusBaru("dipinjam");
    setCatatanBaru("");
  };

  const handleSimpanPinjaman = async () => {
    if (!isAdmin || menyimpan) return;
    if (!barangBaru.trim() || !peminjamBaru.trim() || !batasKembaliBaru.trim()) {
      showAlert(
        "Data Belum Lengkap",
        "Nama barang, nama peminjam, dan batas kembali wajib diisi."
      );
      return;
    }
    setMenyimpan(true);
    try {
      const updated = await tambahPinjaman({
        barang: barangBaru.trim(),
        peminjam: peminjamBaru.trim(),
        tanggalPinjam: formatTanggalHariIni(),
        batasKembali: batasKembaliBaru.trim(),
        status: statusBaru,
        catatan: catatanBaru.trim() ? catatanBaru.trim() : undefined,
      });
      setDataPinjaman(updated);
      resetForm();
      setModalTambah(false);
    } catch {
      showAlert("Gagal", "Tidak dapat menyimpan pinjaman baru.");
    } finally {
      setMenyimpan(false);
    }
  };

  const ringkasan = hitungRingkasan(dataPinjaman);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.button} onPress={muatPinjaman}>
          <Text style={styles.buttonText}>Coba Lagi</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={dataPinjaman}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 28 }}
        ListHeaderComponent={
          <View>
            {/* Header Banner BalikinYa */}
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>BalikinYa</Text>
              <Text style={styles.heroSubtitle}>
                Catat, dokumentasikan, dan ingatkan pengembalian barang.
              </Text>
              <View style={styles.heroRow}>
                <Text style={styles.heroUserText} numberOfLines={1}>
                  {user ? user.user_metadata?.nama || user.email : "Tamu"}
                </Text>
                <View
                  style={[
                    styles.roleBadge,
                    { backgroundColor: isAdmin ? "#2563eb" : "#f59e0b" },
                  ]}
                >
                  <Text style={styles.roleBadgeText}>
                    {role.toUpperCase()}
                  </Text>
                </View>
              </View>
            </View>

            {!isAdmin && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  Mode User (Anggota): Anda dapat melihat daftar & detail
                  pinjaman, foto bukti, kontak, menyalin pengingat, dan
                  menjadwalkan pengingat lokal. Tambah/ubah/hapus data hanya
                  untuk Admin.
                </Text>
              </View>
            )}

            {/* Ringkasan Status (Custom Function + Loop for...of) */}
            <View style={styles.summaryRow}>
              {daftarStatus.map((status) => (
                <View key={status} style={styles.summaryBox}>
                  <Text
                    style={[
                      styles.summaryNumber,
                      { color: warnaStatus(status) },
                    ]}
                  >
                    {ringkasan[status]}
                  </Text>
                  <Text style={styles.summaryLabel}>{status}</Text>
                </View>
              ))}
            </View>

            {/* Navigasi Cepat Modul 3, 5, 6 */}
            <View style={styles.quickNavRow}>
              <Pressable
                style={styles.quickNavBtn}
                onPress={() => router.push("/kontak")}
              >
                <Text style={styles.quickNavTitle}>Kontak</Text>
                <Text style={styles.quickNavSub}>API Eksternal</Text>
              </Pressable>

              <Pressable
                style={styles.quickNavBtn}
                onPress={() => router.push("/document")}
              >
                <Text style={styles.quickNavTitle}>Dokumen</Text>
                <Text style={styles.quickNavSub}>Arsip Lampiran</Text>
              </Pressable>

              <Pressable
                style={styles.quickNavBtn}
                onPress={() => router.push("/notifikasi")}
              >
                <Text style={styles.quickNavTitle}>Notifikasi</Text>
                <Text style={styles.quickNavSub}>Lokal & Push</Text>
              </Pressable>
            </View>

            {/* Baris Judul Daftar + Tombol Tambah (Admin only) */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
                Daftar Pinjaman ({dataPinjaman.length})
              </Text>
              {isAdmin && (
                <Pressable
                  style={{
                    backgroundColor: "#0f766e",
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                  }}
                  onPress={() => setModalTambah(true)}
                >
                  <Text style={{ color: "#ffffff", fontWeight: "bold", fontSize: 13 }}>
                    + Tambah
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.sectionTitle}>Belum ada data pinjaman</Text>
            <Text style={[styles.subtitle, { textAlign: "center", marginBottom: 0 }]}>
              {isAdmin
                ? 'Tekan tombol "+ Tambah" untuk mencatat barang baru.'
                : "Admin belum menambahkan catatan pinjaman."}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.barang}>{item.barang}</Text>
              <View
                style={{
                  backgroundColor: warnaStatus(item.status),
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                }}
              >
                <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "bold" }}>
                  {item.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.info}>Peminjam: {item.peminjam}</Text>
            <Text style={styles.info}>Batas kembali: {item.batasKembali}</Text>

            <View style={styles.rowButtons}>
              <Pressable
                style={[styles.button, styles.rowButtonItem]}
                onPress={() =>
                  router.push({ pathname: "/detail/[id]", params: { id: item.id } })
                }
              >
                <Text style={styles.buttonText}>Lihat Detail</Text>
              </Pressable>

              {isAdmin && item.status !== "kembali" && (
                <Pressable
                  style={[
                    styles.button,
                    styles.buttonSuccess,
                    styles.rowButtonItem,
                  ]}
                  onPress={() => tandaiKembali(item.id)}
                >
                  <Text style={styles.buttonText}>Tandai Kembali</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      />

      {/* Modal Tambah Pinjaman Baru (Khusus Admin, tersimpan permanen di AsyncStorage) */}
      <Modal
        visible={modalTambah}
        animationType="fade"
        transparent
        onRequestClose={() => setModalTambah(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={[styles.sectionTitle, { fontSize: 18 }]}>
                Tambah Catatan Pinjaman
              </Text>

              <Text style={styles.label}>Nama Barang</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Kabel HDMI"
                value={barangBaru}
                onChangeText={setBarangBaru}
              />

              <Text style={styles.label}>Nama Peminjam</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Raka"
                value={peminjamBaru}
                onChangeText={setPeminjamBaru}
              />

              <Text style={styles.label}>Batas Kembali</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: 31 Des 2026"
                value={batasKembaliBaru}
                onChangeText={setBatasKembaliBaru}
              />

              <Text style={styles.label}>Status Awal</Text>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 2 }}>
                {(["dipinjam", "telat"] as StatusPinjam[]).map((st) => (
                  <Pressable
                    key={st}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor:
                        statusBaru === st ? warnaStatus(st) : "#cbd5e1",
                      backgroundColor:
                        statusBaru === st ? warnaStatus(st) : "#f8fafc",
                      alignItems: "center",
                    }}
                    onPress={() => setStatusBaru(st)}
                  >
                    <Text
                      style={{
                        color: statusBaru === st ? "#ffffff" : "#334155",
                        fontWeight: "bold",
                        fontSize: 12.5,
                        textTransform: "uppercase",
                      }}
                    >
                      {st}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Catatan (Opsional)</Text>
              <TextInput
                style={[styles.input, { minHeight: 68, textAlignVertical: "top" }]}
                placeholder="Kondisi barang atau keterangan tambahan"
                multiline
                value={catatanBaru}
                onChangeText={setCatatanBaru}
              />

              <View style={[styles.rowButtons, { marginTop: 16 }]}>
                <Pressable
                  style={[
                    styles.button,
                    styles.buttonOutline,
                    styles.rowButtonItem,
                  ]}
                  onPress={() => {
                    resetForm();
                    setModalTambah(false);
                  }}
                >
                  <Text style={styles.buttonOutlineText}>Batal</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.button,
                    styles.buttonTeal,
                    styles.rowButtonItem,
                    menyimpan && { opacity: 0.6 },
                  ]}
                  onPress={handleSimpanPinjaman}
                  disabled={menyimpan}
                >
                  <Text style={styles.buttonText}>
                    {menyimpan ? "Menyimpan..." : "Simpan"}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
