import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Notifications from "expo-notifications";
import { styles } from "../constants/styles";
import {
  ensureLocalNotificationReady,
  registerForPushNotificationsAsync,
} from "../services/notificationService";

export default function NotifikasiScreen() {
  const [expoPushToken, setExpoPushToken] = useState<string>("");
  const [loadingToken, setLoadingToken] = useState<boolean>(false);
  const [lastPayloadLog, setLastPayloadLog] = useState<string>(
    "Belum ada notifikasi foreground diterima."
  );
  const [lastTappedLog, setLastTappedLog] = useState<string>(
    "Belum ada notifikasi diketuk."
  );

  useEffect(() => {
    if (Platform.OS === "web") return;

    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, data } = notification.request.content;
      setLastPayloadLog(`${title ?? "Notifikasi"} | ${JSON.stringify(data ?? {})}`);
    });

    const tapSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const { title, data } = response.notification.request.content;
      setLastTappedLog(`${title ?? "Notifikasi"} → ${JSON.stringify(data ?? {})}`);
    });

    return () => {
      sub.remove();
      tapSub.remove();
    };
  }, []);

  const handleAmbilToken = async () => {
    setLoadingToken(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        setExpoPushToken(token);
        Alert.alert("Token Diperoleh", "ExponentPushToken siap digunakan untuk push jarak jauh.");
      }
    } finally {
      setLoadingToken(false);
    }
  };

  const handleSalinToken = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    Alert.alert("Tersalin", "ExponentPushToken disalin ke clipboard.");
  };

  const handleNotifInstan = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Mode Web", "Notifikasi lokal membutuhkan perangkat Android/iOS.");
      return;
    }
    const ready = await ensureLocalNotificationReady();
    if (!ready) {
      Alert.alert(
        "Izin Notifikasi Belum Aktif",
        "Aktifkan izin notifikasi untuk Expo Go di Pengaturan HP → Aplikasi → Expo Go → Notifikasi."
      );
      return;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "BalikinYa — Pengingat Instan",
          body: "Cek daftar pinjaman yang mendekati batas kembali hari ini.",
          sound: true,
          data: { screen: "/" },
        },
        trigger: null,
      });
    } catch (error) {
      Alert.alert(
        "Gagal Menjadwalkan Notifikasi",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  const handleSimulasiDeepLink = async (screen: string, id?: string) => {
    if (Platform.OS === "web") {
      Alert.alert("Mode Web", "Simulasi notifikasi membutuhkan perangkat Android/iOS.");
      return;
    }
    const ready = await ensureLocalNotificationReady();
    if (!ready) {
      Alert.alert(
        "Izin Notifikasi Belum Aktif",
        "Aktifkan izin notifikasi untuk Expo Go di Pengaturan HP → Aplikasi → Expo Go → Notifikasi."
      );
      return;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: id ? `Tagihan Pinjaman #${id}` : "Notifikasi Umum BalikinYa",
          body: id
            ? "Ketuk notifikasi ini untuk membuka Detail Pinjaman."
            : "Ketuk notifikasi ini untuk kembali ke Beranda.",
          sound: true,
          data: id ? { screen, id } : { note: "fallback home" },
        },
        trigger: null,
      });
    } catch (error) {
      Alert.alert(
        "Gagal Menjadwalkan Notifikasi",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  return (
    <ScrollView style={styles.page}>
      <Text style={styles.title}>Notifikasi & Push</Text>
      <Text style={styles.subtitle}>
        Modul 6: Local Alert, ExponentPushToken, dan Deep Linking BalikinYa
      </Text>

      <View style={styles.card}>
        <Text style={[styles.barang, { marginBottom: 6 }]}>1. ExponentPushToken</Text>
        <Text style={styles.info}>
          {expoPushToken || "Belum ada token. Tekan tombol di bawah di HP fisik."}
        </Text>

        <Pressable
          style={[styles.button, { marginTop: 10 }]}
          onPress={handleAmbilToken}
          disabled={loadingToken}
        >
          {loadingToken ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Ambil Push Token</Text>
          )}
        </Pressable>

        {expoPushToken ? (
          <Pressable
            style={[styles.button, { marginTop: 8, backgroundColor: "#0f766e" }]}
            onPress={handleSalinToken}
          >
            <Text style={styles.buttonText}>Salin Token (expo.dev/notifications)</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={[styles.barang, { marginBottom: 6 }]}>
          2. Notifikasi Lokal & Perutean
        </Text>
        <Pressable style={[styles.button, { marginBottom: 8 }]} onPress={handleNotifInstan}>
          <Text style={styles.buttonText}>Kirim Notif Lokal Instan</Text>
        </Pressable>

        <Pressable
          style={[styles.button, { marginBottom: 8, backgroundColor: "#2563eb" }]}
          onPress={() => handleSimulasiDeepLink("/detail/[id]", "1")}
        >
          <Text style={styles.buttonText}>Tes Deep Link → Detail Pinjaman #1</Text>
        </Pressable>

        <Pressable
          style={[styles.button, { backgroundColor: "#475569" }]}
          onPress={() => handleSimulasiDeepLink("")}
        >
          <Text style={styles.buttonText}>Tes Fallback → Beranda (Tanpa Screen)</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={[styles.barang, { marginBottom: 4 }]}>Log Foreground Listener</Text>
        <Text style={styles.info}>{lastPayloadLog}</Text>
        <Text style={[styles.barang, { marginTop: 10, marginBottom: 4 }]}>
          Log Notifikasi Terakhir Diketuk
        </Text>
        <Text style={styles.info}>{lastTappedLog}</Text>
      </View>
    </ScrollView>
  );
}
