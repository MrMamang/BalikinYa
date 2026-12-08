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
import { BuktiKamera } from "../../components/BuktiKamera";
import {
  getBuktiFoto,
  hapusBuktiFoto,
  setBuktiFoto,
} from "../../services/buktiService";
import { salinPengingatPinjaman } from "../../utils/clipboardPengingat";

export default function DetailPinjaman() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Pinjaman | null>(null);
  const [error, setError] = useState<string>("");
  // (modul 5) State foto bukti barang (expo-camera)
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [kameraTerbuka, setKameraTerbuka] = useState<boolean>(false);
  // (modul 5) State teks pengingat terakhir yang disalin (expo-clipboard)
  const [terakhirDisalin, setTerakhirDisalin] = useState<string | null>(null);

  useEffect(() => {
    setFotoUri(getBuktiFoto(id));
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

      {/* (modul 5) Fitur 1: Foto Bukti Barang menggunakan expo-camera */}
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

      {/* (modul 5) Fitur 2: Salin Pengingat menggunakan expo-clipboard */}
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

      <BuktiKamera
        visible={kameraTerbuka}
        onCapture={handleFotoDiambil}
        onClose={() => setKameraTerbuka(false)}
      />
    </ScrollView>
  );
}
