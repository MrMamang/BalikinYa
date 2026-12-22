import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { styles } from "../../constants/styles";
import { Pinjaman } from "../../types/pinjaman";
import { getPinjamanById } from "../../services/pinjamanService";
// START - Mengimpor komponen kamera, penyimpanan foto sementara, dan fungsi salin pengingat ke clipboard.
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
// <<<<

export default function DetailPinjaman() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Pinjaman | null>(null);
  const [error, setError] = useState<string>("");
  // START - Menyiapkan state untuk menyimpan URI foto bukti, status buka/tutup kamera, dan teks terakhir yang disalin.
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [kameraTerbuka, setKameraTerbuka] = useState<boolean>(false);
  const [terakhirDisalin, setTerakhirDisalin] = useState<string | null>(null);
  const [reminderId, setReminderId] = useState<string | null>(null);
  // <<<<

  useEffect(() => {
    // START - Memuat ulang foto bukti jika pinjaman ini sudah pernah difoto sebelumnya.
    setFotoUri(getBuktiFoto(id));
    // <<<<
    getPinjamanById(id)
      .then((result) => setItem(result))
      .catch((e: Error) => setError(e.message));
  }, [id]);

  // canGoBack: kalau tidak ada riwayat, fallback ke home
  const kembali = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  // START - Menangani penyimpanan foto hasil jepretan, hapus foto, dan penyalinan pesan pengingat ke clipboard perangkat.
  const handleFotoDiambil = (uri: string) => {
    setBuktiFoto(id, uri);
    setFotoUri(uri);
    setKameraTerbuka(false);
  };

  const handleHapusFoto = () => {
    hapusBuktiFoto(id);
    setFotoUri(null);
  };

  const handleSalinPengingat = async () => {
    if (!item) return;
    try {
      const pesan = await salinPengingatPinjaman(item);
      setTerakhirDisalin(pesan);
      Alert.alert(
        "Berhasil Disalin",
        "Pesan pengingat sudah disalin ke clipboard HP. Tinggal paste ke chat peminjam."
      );
    } catch (e) {
      Alert.alert(
        "Gagal Menyalin",
        e instanceof Error ? e.message : "Tidak dapat mengakses clipboard."
      );
    }
  };

  const handleJadwalPengingat = async () => {
    if (!item) return;
    const notifId = await scheduleLoanReminder(item.id, item.barang, item.peminjam, 5);
    if (!notifId) {
      Alert.alert("Izin Ditolak / Web", "Notifikasi lokal hanya aktif di perangkat mobile.");
      return;
    }
    setReminderId(notifId);
    Alert.alert("Pengingat Dijadwalkan", `Notifikasi pengingat ${item.barang} aktif dalam 5 detik.`);
  };

  const handleBatalPengingat = async () => {
    if (!reminderId) return;
    await cancelLoanReminder(reminderId);
    setReminderId(null);
    Alert.alert("Dibatalkan", "Pengingat notifikasi terjadwal telah dibatalkan.");
  };
  // <<<<

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }
  if (!item) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      <View style={styles.card}>
        <Text style={styles.title}>{item.barang}</Text>
        <Text style={styles.info}>Peminjam: {item.peminjam}</Text>
        <Text style={styles.info}>Dipinjam: {item.tanggalPinjam}</Text>
        <Text style={styles.info}>Batas kembali: {item.batasKembali}</Text>
        <Text style={styles.info}>Status: {item.status}</Text>
        {item.catatan && <Text style={styles.info}>Catatan: {item.catatan}</Text>}
      </View>

      {/* START - Menampilkan preview foto bukti barang atau tombol untuk membuka kamera pengambilan foto. */}
      <View style={styles.card}>
        <Text style={[styles.barang, { marginBottom: 8 }]}>
          Bukti Foto Barang
        </Text>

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
            <Pressable
              style={styles.button}
              onPress={() => setKameraTerbuka(true)}
            >
              <Text style={styles.buttonText}>Ambil Ulang Foto</Text>
            </Pressable>
            <Pressable
              style={[styles.button, { backgroundColor: "#dc2626" }]}
              onPress={handleHapusFoto}
            >
              <Text style={styles.buttonText}>Hapus Foto</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            <Text style={styles.subtitle}>
              Belum ada foto bukti barang untuk pinjaman ini.
            </Text>
            <Pressable
              style={styles.button}
              onPress={() => setKameraTerbuka(true)}
            >
              <Text style={styles.buttonText}>Ambil Foto Bukti Barang</Text>
            </Pressable>
          </View>
        )}
      </View>
      {/* <<<< */}

      {/* START - Menampilkan tombol untuk menyalin rincian pinjaman ke clipboard HP beserta pratinjau teksnya. */}
      <View style={styles.card}>
        <Text style={[styles.barang, { marginBottom: 8 }]}>
          Bagikan Pengingat (Clipboard)
        </Text>
        <Text style={styles.subtitle}>
          Salin rincian pinjaman ke clipboard HP agar mudah di-paste ke chat
          peminjam.
        </Text>
        <Pressable
          style={[styles.button, { backgroundColor: "#0f766e" }]}
          onPress={handleSalinPengingat}
        >
          <Text style={styles.buttonText}>Salin Pengingat Pinjaman</Text>
        </Pressable>

        <Pressable
          style={[styles.button, { backgroundColor: "#2563eb", marginTop: 8 }]}
          onPress={handleJadwalPengingat}
        >
          <Text style={styles.buttonText}>Ingatkan 5 Detik (Notif Lokal)</Text>
        </Pressable>

        {reminderId && (
          <Pressable
            style={[styles.button, { backgroundColor: "#dc2626", marginTop: 8 }]}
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
              padding: 10,
              borderRadius: 8,
            }}
          >
            <Text style={[styles.summaryLabel, { marginBottom: 4 }]}>
              Teks tersalin:
            </Text>
            <Text style={styles.info}>{terakhirDisalin}</Text>
          </View>
        )}
      </View>
      {/* <<<< */}

      <Pressable style={styles.button} onPress={kembali}>
        <Text style={styles.buttonText}>Kembali</Text>
      </Pressable>

      {/* START - Merender komponen modal kamera untuk mengambil foto bukti barang secara langsung. */}
      <BuktiKamera
        visible={kameraTerbuka}
        onCapture={handleFotoDiambil}
        onClose={() => setKameraTerbuka(false)}
      />
      {/* <<<< */}
    </ScrollView>
  );
}
