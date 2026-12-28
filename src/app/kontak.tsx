import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { styles } from "../constants/styles";
import { Kontak } from "../types/pinjaman";
import { getKontak } from "../services/kontakService";
import { showAlert } from "../utils/dialog";

function getInisial(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export default function KontakPage() {
  const [kontak, setKontak] = useState<Kontak[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getKontak();
      setKontak(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const salinNomor = async (nama: string, phone: string) => {
    await Clipboard.setStringAsync(phone);
    showAlert("Tersalin", `Nomor ${nama} (${phone}) disalin ke clipboard.`);
  };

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
        <Pressable style={styles.button} onPress={load}>
          <Text style={styles.buttonText}>Coba Lagi</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={kontak}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 28 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 10 }}>
            <Text style={styles.title}>Daftar Kontak</Text>
            <Text style={styles.subtitle}>
              Data kontak peminjam diambil dari API eksternal (dummyjson.com).
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>
                  {getInisial(item.firstName, item.lastName)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.barang}>
                  {item.firstName} {item.lastName}
                </Text>
                <Text style={styles.info}>{item.phone}</Text>
              </View>
              <Pressable
                style={{
                  backgroundColor: "#eff6ff",
                  borderColor: "#bfdbfe",
                  borderWidth: 1,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
                onPress={() =>
                  salinNomor(`${item.firstName} ${item.lastName}`, item.phone)
                }
              >
                <Text
                  style={{ color: "#2563eb", fontWeight: "bold", fontSize: 12 }}
                >
                  Salin
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}
