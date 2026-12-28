import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { useAuth } from "../context/AuthContext";
import { showAlert } from "../utils/dialog";

export default function NotifikasiScreen() {
  const { isAdmin } = useAuth();
  const [expoPushToken, setExpoPushToken] = useState<string>("");
  const [loadingToken, setLoadingToken] = useState<boolean>(false);
  const [lastPayloadLog, setLastPayloadLog] = useState<string>(
    "Belum ada notifikasi foreground diterima."
  );
  const [lastTappedLog, setLastTappedLog] = useState<string>(
    "Belum ada notifikasi diketuk."
  );

  // Foreground & Response Listener (Modul 6)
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
    if (!isAdmin) return;
    setLoadingToken(true);
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        setExpoPushToken(token);
        showAlert(
          "Token Diperoleh",
          "ExponentPushToken siap digunakan untuk push jarak jauh."
        );
      }
    } finally {
      setLoadingToken(false);
    }
  };

  const handleSalinToken = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    showAlert("Tersalin", "ExponentPushToken disalin ke clipboard.");
  };

  const handleNotifInstan = async () => {
    if (Platform.OS === "web") {
      showAlert("Mode Web", "Notifikasi lokal membutuhkan perangkat Android/iOS.");
      return;
    }
    const ready = await ensureLocalNotificationReady();
    if (!ready) {
      showAlert(
        "Izin Notifikasi Belum Aktif",
        "Aktifkan izin notifikasi aplikasi di Pengaturan HP → Aplikasi → Notifikasi."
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
      showAlert(
        "Gagal Menjadwalkan Notifikasi",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  const handleSimulasiDeepLink = async (screen: string, id?: string) => {
    if (Platform.OS === "web") {
      showAlert("Mode Web", "Simulasi notifikasi membutuhkan perangkat Android/iOS.");
      return;
    }
    const ready = await ensureLocalNotificationReady();
    if (!ready) {
      showAlert(
        "Izin Notifikasi Belum Aktif",
        "Aktifkan izin notifikasi aplikasi di Pengaturan HP → Aplikasi → Notifikasi."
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
      showAlert(
        "Gagal Menjadwalkan Notifikasi",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      <Text style={styles.title}>Notifikasi & Push</Text>
      <Text style={styles.subtitle}>
        Local alert, ExponentPushToken, dan deep linking BalikinYa.
      </Text>

      {/* Kartu 1: Remote Push Token (RBAC: khusus Admin) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>1. ExponentPushToken (Admin)</Text>
        {isAdmin ? (
          <>
            <Text style={styles.info}>
              {expoPushToken ||
                "Belum ada token. Tekan tombol di bawah di HP fisik."}
            </Text>

            <Pressable
              style={[styles.button, styles.buttonTeal]}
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
              <Pressable style={styles.button} onPress={handleSalinToken}>
                <Text style={styles.buttonText}>
                  Salin Token (expo.dev/notifications)
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : (
          <View style={[styles.noticeBox, { marginBottom: 0 }]}>
            <Text style={styles.noticeText}>
              Pengambilan dan pengelolaan Remote Push Token dikunci khusus
              untuk akun Admin. Anda tetap dapat menguji notifikasi lokal di
              bawah.
            </Text>
          </View>
        )}
      </View>

      {/* Kartu 2: Notifikasi Lokal & Perutean */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>2. Notifikasi Lokal & Perutean</Text>
        <Pressable
          style={[styles.button, styles.buttonTeal, { marginTop: 0 }]}
          onPress={handleNotifInstan}
        >
          <Text style={styles.buttonText}>Kirim Notif Lokal Instan</Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={() => handleSimulasiDeepLink("/detail/[id]", "1")}
        >
          <Text style={styles.buttonText}>
            Tes Deep Link → Detail Pinjaman #1
          </Text>
        </Pressable>

        <Pressable
          style={[styles.button, styles.buttonSlate]}
          onPress={() => handleSimulasiDeepLink("")}
        >
          <Text style={styles.buttonText}>
            Tes Fallback → Beranda (Tanpa Screen)
          </Text>
        </Pressable>
      </View>

      {/* Kartu 3: Log Listener */}
      <View style={styles.card}>
        <Text style={[styles.sectionTitle, { marginBottom: 4 }]}>
          Log Foreground Listener
        </Text>
        <Text style={styles.info}>{lastPayloadLog}</Text>
        <Text style={[styles.sectionTitle, { marginTop: 12, marginBottom: 4 }]}>
          Log Notifikasi Terakhir Diketuk
        </Text>
        <Text style={styles.info}>{lastTappedLog}</Text>
      </View>
    </ScrollView>
  );
}
