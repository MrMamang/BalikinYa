import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { styles } from "../constants/styles";
import { DokumenLampiran } from "../types/pinjaman";
import {
  getDaftarDokumen,
  hapusDokumen,
  simpanDokumen,
} from "../services/dokumenService";
import { useAuth } from "../context/AuthContext";
import { showAlert, showConfirm } from "../utils/dialog";

function formatUkuran(bytes?: number): string {
  if (!bytes || bytes <= 0) return "Ukuran tidak diketahui";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentScreen() {
  const { isAdmin } = useAuth();
  const [dokumenList, setDokumenList] = useState<DokumenLampiran[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    getDaftarDokumen()
      .then((list) => setDokumenList(list))
      .finally(() => setLoading(false));
  }, []);

  async function pickDocument() {
    if (!isAdmin) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const updated = await simpanDokumen({
          name: asset.name,
          uri: asset.uri,
          size: asset.size,
          mimeType: asset.mimeType,
        });
        setDokumenList(updated);
        showAlert(
          "Dokumen Tersimpan",
          `"${asset.name}" berhasil ditambahkan ke arsip permanen.`
        );
      }
    } catch (e) {
      showAlert(
        "Gagal Membuka Dokumen",
        e instanceof Error ? e.message : "Terjadi kesalahan."
      );
    }
  }

  function konfirmasiHapus(doc: DokumenLampiran) {
    if (!isAdmin) return;
    showConfirm(
      "Hapus Dokumen",
      `Hapus "${doc.name}" dari arsip?`,
      async () => {
        const updated = await hapusDokumen(doc.id);
        setDokumenList(updated);
      },
      "Hapus"
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={dokumenList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 28 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <Text style={styles.title}>Arsip Dokumen</Text>
            <Text style={styles.subtitle}>
              Simpan nota, surat perjanjian, atau bukti transaksi pinjaman
              secara permanen di perangkat.
            </Text>

            {isAdmin ? (
              <Pressable
                style={[styles.button, styles.buttonTeal, { marginTop: 0 }]}
                onPress={pickDocument}
              >
                <Text style={styles.buttonText}>
                  + Pilih & Simpan Dokumen
                </Text>
              </Pressable>
            ) : (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  Mode User: Anda dapat melihat arsip dokumen. Menambah atau
                  menghapus dokumen hanya dapat dilakukan oleh Admin.
                </Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.sectionTitle}>Arsip masih kosong</Text>
            <Text
              style={[styles.subtitle, { textAlign: "center", marginBottom: 0 }]}
            >
              {isAdmin
                ? "Pilih file PDF, gambar, atau dokumen untuk dilampirkan."
                : "Admin belum mengunggah lampiran dokumen."}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={[styles.barang, { marginBottom: 6 }]}>{item.name}</Text>
            <Text style={styles.info}>Ukuran: {formatUkuran(item.size)}</Text>
            <Text style={styles.info}>
              Tipe: {item.mimeType ?? "Tidak diketahui"}
            </Text>
            <Text style={styles.info}>Disimpan: {item.tanggalSimpan}</Text>
            <Text
              style={[styles.info, { fontSize: 11.5, color: "#64748b", marginTop: 4 }]}
              numberOfLines={2}
            >
              URI: {item.uri}
            </Text>

            {isAdmin && (
              <Pressable
                style={[styles.button, styles.buttonDanger]}
                onPress={() => konfirmasiHapus(item)}
              >
                <Text style={styles.buttonText}>Hapus dari Arsip</Text>
              </Pressable>
            )}
          </View>
        )}
      />
    </View>
  );
}
