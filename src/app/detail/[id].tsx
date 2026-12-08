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
import { Pinjaman } from "../../types/pinjaman";
import { getPinjamanById } from "../../services/pinjamanService";
import { BuktiKamera } from "../../components/BuktiKamera";
import {
  getBuktiFoto,
  hapusBuktiFoto,
  setBuktiFoto,
} from "../../services/buktiService";

export default function DetailPinjaman() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Pinjaman | null>(null);
  const [error, setError] = useState<string>("");
  // (modul 5) State foto bukti barang & kontrol buka/tutup modal kamera
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [kameraTerbuka, setKameraTerbuka] = useState<boolean>(false);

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

      {/* (modul 5) Seksi Foto Bukti Barang menggunakan expo-camera */}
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
