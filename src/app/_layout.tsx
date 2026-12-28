import { useEffect, useRef } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { Stack, useRootNavigationState, useRouter, useSegments } from "expo-router";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { LogoutButton } from "../components/LogoutButton";
import { configureForegroundHandler } from "../services/notificationService";
import { routeFromNotification } from "../services/notificationRouter";

// Mengaktifkan aturan tampil notifikasi foreground di seluruh aplikasi (Modul 6).
configureForegroundHandler();

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const isNavigationReady = Boolean(rootNavigationState?.key);

  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const handledResponseIds = useRef<Set<string>>(new Set());
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Route guard: cek setiap sesi atau rute berubah (Bagian D: sebelum vs sesudah login)
  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = (segments[0] as string) === "(auth)";
    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      router.replace("/");
    }
  }, [session, isLoading, segments]);

  // Cold-start notification deep linking
  useEffect(() => {
    if (Platform.OS === "web" || isLoading || !session || !isNavigationReady) return;

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!response) return;
        try {
          routeFromNotification(response, router, handledResponseIds.current);
        } catch (err) {
          console.warn("Gagal melakukan navigasi dari cold-start notifikasi:", err);
        }
      })
      .catch((err) => {
        console.warn("Gagal membaca last notification response:", err);
      });
  }, [isLoading, session, isNavigationReady, router]);

  // Foreground & background notification listener + cleanup
  useEffect(() => {
    if (Platform.OS === "web") return;

    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log("Notifikasi foreground:", notification.request.content);
      }
    );

    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        if (!sessionRef.current) return;
        try {
          routeFromNotification(response, router, handledResponseIds.current);
        } catch (err) {
          console.warn("Gagal melakukan navigasi dari tap notifikasi:", err);
        }
      }
    );

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f1f5f9" }}>
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTintColor: "#0f172a",
        headerTitleStyle: { fontWeight: "bold" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: "#f1f5f9" },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: "Beranda", headerRight: () => <LogoutButton /> }}
      />
      <Stack.Screen name="kontak" options={{ title: "Daftar Kontak" }} />
      <Stack.Screen name="document" options={{ title: "Arsip Dokumen" }} />
      <Stack.Screen name="notifikasi" options={{ title: "Notifikasi & Push Token" }} />
      <Stack.Screen name="detail/[id]" options={{ title: "Detail Pinjaman" }} />
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
