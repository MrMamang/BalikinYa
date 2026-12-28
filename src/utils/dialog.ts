import { Alert, Platform } from "react-native";

/**
 * Menampilkan alert yang konsisten di iPhone (iOS), Android, dan Laptop (Web).
 * Di Web, Alert.alert dari React Native tidak menampilkan dialog native sehingga memakai window.alert.
 */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") {
      window.alert(message ? `${title}\n\n${message}` : title);
    }
    return;
  }
  Alert.alert(title, message);
}

/**
 * Menampilkan dialog konfirmasi yang konsisten di iOS, Android, dan Web.
 */
export function showConfirm(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  confirmLabel = "Hapus"
): void {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`)) {
      void onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: "Batal", style: "cancel" },
    {
      text: confirmLabel,
      style: "destructive",
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}
