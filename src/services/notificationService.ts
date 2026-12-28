import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { showAlert } from "../utils/dialog";

// [MATERI: Foreground Notification Handler (Penanganan Notifikasi Latar Depan)]
// Fungsi: Mengatur agar notifikasi tetap berbunyi dan memunculkan spanduk walau aplikasi sedang dibuka.
// Istilah: Foreground = aplikasi sedang aktif terbuka di layar.
// Dipakai di: src/app/_layout.tsx (dijalankan di paling atas sebelum layar tampil).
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

// [MATERI: OS Permissions & Android Notification Channel (Izin OS & Saluran Notifikasi Android)]
// Fungsi: Meminta izin notifikasi ke HP (lalu disimpan di cache supaya klik berikutnya cepat) dan membuat saluran notifikasi Android bernama "default".
// Istilah: Notification Channel = kategori notifikasi wajib di Android 8.0+ untuk mengatur prioritas, suara, dan getaran.
// Dipakai di: scheduleLoanReminder(), registerForPushNotificationsAsync(), src/app/index.tsx, dan src/app/notifikasi.tsx.
let localPermissionGranted = false;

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

// Menggunakan dari: ensureLocalNotificationReady() di atas untuk memastikan izin & channel sudah siap.
// [MATERI: Local & Scheduled Notification (Notifikasi Lokal & Terjadwal)]
// Fungsi: Menjadwalkan pengingat menagih barang setelah jeda beberapa detik dan mengembalikan ID notifikasi agar bisa dibatalkan.
// Istilah: TIME_INTERVAL = pemicu berdasarkan jeda detik; Payload = data JSON tersembunyi di dalam notifikasi.
// Dipakai di: src/app/detail/[id].tsx (handleJadwalPengingat).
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

// [MATERI: Specific Notification Cancellation (Pembatalan Notifikasi Spesifik)]
// Fungsi: Membatalkan hanya 1 pengingat tertentu berdasarkan ID-nya, sehingga jadwal notifikasi lain tidak ikut terhapus.
// Dipakai di: src/app/detail/[id].tsx (handleBatalPengingat).
export async function cancelLoanReminder(notificationId: string): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Menggunakan dari: ensureLocalNotificationReady() di atas untuk izin OS & channel Android sebelum meminta token.
// [MATERI: Device Validation & ExponentPushToken (Validasi Perangkat & Token Push Jarak Jauh)]
// Fungsi: Menjalankan 4 langkah untuk mengambil alamat unik HP (ExponentPushToken) agar bisa dikirimi notifikasi dari server/cloud; menampilkan alert di Expo Go Android SDK 53+.
// Istilah: Device.isDevice = cek apakah HP fisik (bukan emulator); ExponentPushToken = alamat unik perangkat untuk server push.
// Dipakai di: src/app/notifikasi.tsx (handleAmbilToken).
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === "web") return null;

  if (!Device.isDevice) {
    showAlert("Perangkat Tidak Didukung", "Push token hanya tersedia di perangkat fisik (bukan emulator).");
    return null;
  }

  const ready = await ensureLocalNotificationReady();
  if (!ready) {
    showAlert("Izin Ditolak", "Izin notifikasi ditolak.");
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
    showAlert(
      "Remote Push Token Tidak Tersedia",
      "Remote Push Token (FCM) dinonaktifkan di Expo Go Android sejak SDK 53 dan memerlukan Development Build. Fitur notifikasi lokal & deep linking tetap aktif penuh di Expo Go."
    );
    return null;
  }
}
