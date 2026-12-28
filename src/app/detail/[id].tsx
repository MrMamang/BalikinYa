import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { styles } from "../../constants/styles";
import { Pinjaman, StatusPinjam } from "../../types/pinjaman";
import {
  getPinjamanById,
  hapusPinjaman,
  updateStatusPinjaman,
} from "../../services/pinjamanService";
import { BuktiKamera } from "../../components/BuktiKamera";
import {
  getBuktiFoto,
  hapusBuktiFoto,
  setBuktiFoto,
} from "../../services/buktiService";
import { salinPengingatPinjaman } from "../../utils/clipboardPengingat";
import {
  cancelLoanReminder,
  scheduleLoanReminder,
} from "../../services/notificationService";
import { useAuth } from "../../context/AuthContext";
import { showAlert, showConfirm } from "../../utils/dialog";

const warnaStatus = (status: StatusPinjam): string => {
  if (status === "kembali") return "#16a34a";
  if (status === "telat") return "#dc2626";
  return "#f59e0b";
};

export default function DetailPinjaman() {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Pinjaman | null>(null);
  const [error, setError] = useState<string>("");
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [kameraTerbuka, setKameraTerbuka] = useState<boolean>(false);
  const [terakhirDisalin, setTerakhirDisalin] = useState<string | null>(null);
  const [reminderId, setReminderId] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;
    // Muat foto bukti permanen dari AsyncStorage (Modul 4)
    getBuktiFoto(id).then((uri) => {
      if (aktif) setFotoUri(uri);
    });
    // Muat rincian pinjaman dari AsyncStorage (Modul 3 & 4)
    getPinjamanById(id)
      .then((result) => {
        if (aktif) setItem(result);
      })
      .catch((e: Error) => {
        if (aktif) setError(e.message);
      });
    return () => {
      aktif = false;
    };
  }, [id]);

  // canGoBack: kalau tidak ada riwayat, fallback ke home (Modul 2)
  const kembali = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const handleFotoDiambil = async (uri: string) => {
    if (!isAdmin) return;
    await setBuktiFoto(id, uri);
    setFotoUri(uri);
    setKameraTerbuka(false);
  };

  const handleHapusFoto = async () => {
    if (!isAdmin) return;
    await hapusBuktiFoto(id);
    setFotoUri(null);
  };

  const handleTandaiKembali = async () => {
    if (!isAdmin || !item) return;
    await updateStatusPinjaman(item.id, "kembali");
    setItem({ ...item, status: "kembali" });
    showAlert("Status Diperbarui", `${item.barang} ditandai sudah kembali.`);
  };

  const handleHapusPinjaman = () => {
    if (!isAdmin || !item) return;
    showConfirm(
      "Hapus Pinjaman",
      `Yakin ingin menghapus catatan "${item.barang}"?`,
      async () => {
        await hapusPinjaman(item.id);
        await hapusBuktiFoto(item.id);
        kembali();
      },
      "Hapus"
    );
  };

  const handleSalinPengingat = async () => {
    if (!item) return;
    try {
      const pesan = await salinPengingatPinjaman(item);
      setTerakhirDisalin(pesan);
      showAlert(
        "Berhasil Disalin",
        "Pesan pengingat sudah disalin ke clipboard HP. Tinggal paste ke chat peminjam."
      );
    } catch (e) {
      showAlert(
        "Gagal Menyalin",
        e instanceof Error ? e.message : "Tidak dapat mengakses clipboard."
      );
    }
  };

  const handleJadwalPengingat = async () => {
    if (!item) return;
    const notifId = await scheduleLoanReminder(item.id, item.barang, item.peminjam, 5);
    if (!notifId) {
      showAlert("Izin Ditolak / Web", "Notifikasi lokal hanya aktif di perangkat mobile.");
      return;
    }
    setReminderId(notifId);
    showAlert("Pengingat Dijadwalkan", `Notifikasi pengingat ${item.barang} aktif dalam 5 detik.`);
  };

  const handleBatalPengingat = async () => {
    if (!reminderId) return;
    await cancelLoanReminder(reminderId);
    setReminderId(null);
    showAlert("Dibatalkan", "Pengingat notifikasi terjadwal telah dibatalkan.");
  };

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.button} onPress={kembali}>
          <Text style={styles.buttonText}>Kembali ke Beranda</Text>
        </Pressable>
      </View>
    );
  }
  if (!item) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      {/* Kartu Detail Utama */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={[styles.title, { fontSize: 22, flex: 1 }]}>
            {item.barang}
          </Text>
          <View
            style={{
              backgroundColor: warnaStatus(item.status),
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
            }}
          >
            <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "bold" }}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.info}>Peminjam: {item.peminjam}</Text>
        <Text style={styles.info}>Tanggal pinjam: {item.tanggalPinjam}</Text>
        <Text style={styles.info}>Batas kembali: {item.batasKembali}</Text>
        {item.catatan ? (
          <Text style={styles.info}>Catatan: {item.catatan}</Text>
        ) : null}

        {isAdmin && (
          <View style={styles.rowButtons}>
            {item.status !== "kembali" && (
              <Pressable
                style={[styles.button, styles.buttonSuccess, styles.rowButtonItem]}
                onPress={handleTandaiKembali}
              >
                <Text style={styles.buttonText}>Tandai Kembali</Text>
              </Pressable>
            )}
            <Pressable
              style={[styles.button, styles.buttonDanger, styles.rowButtonItem]}
              onPress={handleHapusPinjaman}
            >
              <Text style={styles.buttonText}>Hapus Catatan</Text>
            </Pressable>
          </View>
        )}
      </View>

      {!isAdmin && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            Mode User: Anda dapat melihat detail & foto bukti, menyalin
            pengingat, dan menjadwalkan pengingat lokal. Perubahan status,
            foto, dan hapus data khusus Admin.
          </Text>
        </View>
      )}

      {/* Kartu Bukti Foto Kamera (Modul 5 expo-camera + Modul 4 AsyncStorage) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Bukti Foto Barang</Text>

        {fotoUri ? (
          <View>
            <Image
              source={{ uri: fotoUri }}
              style={{
                width: "100%",
                height: 220,
                borderRadius: 12,
                marginBottom: 10,
              }}
              resizeMode="cover"
            />
            {isAdmin && (
              <View style={styles.rowButtons}>
                <Pressable
                  style={[styles.button, styles.rowButtonItem]}
                  onPress={() => setKameraTerbuka(true)}
                >
                  <Text style={styles.buttonText}>Ambil Ulang</Text>
                </Pressable>
                <Pressable
                  style={[styles.button, styles.buttonDanger, styles.rowButtonItem]}
                  onPress={handleHapusFoto}
                >
                  <Text style={styles.buttonText}>Hapus Foto</Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : (
          <View>
            <Text style={styles.subtitle}>
              Belum ada foto bukti barang untuk pinjaman ini.
            </Text>
            {isAdmin && (
              <Pressable
                style={[styles.button, styles.buttonTeal]}
                onPress={() => setKameraTerbuka(true)}
              >
                <Text style={styles.buttonText}>Ambil Foto Bukti Barang</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Kartu Pengingat Clipboard & Notifikasi Lokal (Modul 5 & 6) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Pengingat Pengembalian</Text>
        <Text style={styles.subtitle}>
          Salin rincian pinjaman ke clipboard HP atau jadwalkan notifikasi
          pengingat lokal di perangkat.
        </Text>

        <Pressable
          style={[styles.button, styles.buttonTeal]}
          onPress={handleSalinPengingat}
        >
          <Text style={styles.buttonText}>Salin Pengingat Pinjaman</Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={handleJadwalPengingat}
        >
          <Text style={styles.buttonText}>Ingatkan 5 Detik (Notif Lokal)</Text>
        </Pressable>

        {reminderId && (
          <Pressable
            style={[styles.button, styles.buttonDanger]}
            onPress={handleBatalPengingat}
          >
            <Text style={styles.buttonText}>Batalkan Pengingat Terjadwal</Text>
          </Pressable>
        )}

        {terakhirDisalin && (
          <View
            style={{
              marginTop: 12,
              backgroundColor: "#f8fafc",
              borderWidth: 1,
              borderColor: "#e2e8f0",
              padding: 12,
              borderRadius: 10,
            }}
          >
            <Text style={[styles.label, { marginTop: 0 }]}>Teks tersalin:</Text>
            <Text style={styles.info}>{terakhirDisalin}</Text>
          </View>
        )}
      </View>

      <Pressable
        style={[styles.button, styles.buttonSlate]}
        onPress={kembali}
      >
        <Text style={styles.buttonText}>Kembali</Text>
      </Pressable>

      <BuktiKamera
        visible={kameraTerbuka}
        onCapture={handleFotoDiambil}
        onClose={() => setKameraTerbuka(false)}
      />
    </ScrollView>
  );
}
