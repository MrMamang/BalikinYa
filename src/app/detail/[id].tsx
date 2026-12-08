import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { styles } from "../../constants/styles";
import { Pinjaman } from "../../types/pinjaman";
import { getPinjamanById } from "../../services/pinjamanService";
import { salinPengingatPinjaman } from "../../utils/clipboardPengingat";

export default function DetailPinjaman() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Pinjaman | null>(null);
  const [error, setError] = useState<string>("");
  // (modul 5) State untuk menampilkan pratinjau pesan pengingat yang terakhir disalin
  const [terakhirDisalin, setTerakhirDisalin] = useState<string | null>(null);

  useEffect(() => {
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

      {/* (modul 5) Seksi Salin Pengingat menggunakan expo-clipboard */}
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

      <Pressable style={styles.button} onPress={kembali}>
        <Text style={styles.buttonText}>Kembali</Text>
      </Pressable>
    </ScrollView>
  );
}
