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

let localPermissionGranted = false;

/**
 * Menyiapkan izin OS (Android 13+ / iOS) dan Android Notification Channel (Android 8.0+).
 * Hasil yang sudah diizinkan di-cache di level modul agar tap tombol berikutnya tidak delay.
 */
export async function ensureLocalNotificationReady(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (localPermissionGranted) return true;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Pengingat BalikinYa",
        importance: Notifications.AndroidImportance.MAX,
      });
    } catch (error) {
      console.warn("Notification channel setup skipped:", error);
    }
  }

  localPermissionGranted = finalStatus === "granted";
  return localPermissionGranted;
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
    const message = error instanceof Error ? error.message : String(error);
    console.warn("ExponentPushToken tidak tersedia di Expo Go Android:", message);
    alert(
      "Remote Push Token (FCM) dinonaktifkan di Expo Go Android sejak SDK 53 dan memerlukan Development Build. Fitur notifikasi lokal & deep linking tetap aktif penuh di Expo Go."
    );
    return null;
  }
}
