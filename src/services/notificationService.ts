import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

/**
 * Konfigurasi tampilan notifikasi saat aplikasi sedang terbuka (Foreground).
 */
export function configureForegroundHandler(): void {
  if (Platform.OS === "web") return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Menyiapkan Android Notification Channel (Android 8.0+) dan meminta izin OS (Android 13+ / iOS).
 */
export async function ensureLocalNotificationReady(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Pengingat BalikinYa",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#2563eb",
      });
    } catch (error) {
      console.warn("Notification channel setup skipped:", error);
    }
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

/**
 * Menjadwalkan pengingat lokal untuk pinjaman tertentu dan mengembalikan notificationId.
 */
export async function scheduleLoanReminder(
  loanId: string,
  barang: string,
  peminjam: string,
  seconds = 5
): Promise<string | null> {
  const ready = await ensureLocalNotificationReady();
  if (!ready) return null;

  return await Notifications.scheduleNotificationAsync({
    content: {
      title: `Pengingat BalikinYa: ${barang}`,
      body: `Jangan lupa tagih pengembalian ${barang} dari ${peminjam}.`,
      sound: true,
      data: { screen: "/detail/[id]", id: loanId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });
}

/**
 * Membatalkan pengingat terjadwal spesifik berdasarkan notificationId.
 */
export async function cancelLoanReminder(notificationId: string): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Pipeline registrasi ExponentPushToken:
 * 1. Validasi perangkat fisik (Device.isDevice)
 * 2. Konfigurasi Android Notification Channel
 * 3. Permintaan izin notifikasi OS
 * 4. Pengambilan ExponentPushToken unik perangkat
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === "web") return null;

  if (!Device.isDevice) {
    alert("Push token hanya tersedia di perangkat fisik (bukan emulator).");
    return null;
  }

  const ready = await ensureLocalNotificationReady();
  if (!ready) {
    alert("Izin notifikasi ditolak.");
    return null;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return pushTokenData.data;
  } catch (error) {
    console.error("Gagal mengambil ExponentPushToken:", error);
    return null;
  }
}
