import { useEffect, useRef } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { Stack, useRootNavigationState, useRouter, useSegments } from "expo-router";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { LogoutButton } from "../components/LogoutButton";
import { configureForegroundHandler } from "../services/notificationService";
import { routeFromNotification } from "../services/notificationRouter";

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

  // Route guard: cek setiap sesi atau rute berubah
  useEffect(() => {
    if (isLoading) return; // tunggu pemulihan sesi selesai
    const inAuthGroup = (segments[0] as string) === "(auth)";
    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login"); // belum login -> paksa ke login
    } else if (session && inAuthGroup) {
      router.replace("/"); // sudah login -> jangan tetap di login
    }
  }, [session, isLoading, segments]);

  // Cold-Start Handler (app dibuka dari kondisi mati dengan mengetuk notifikasi)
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

  // Foreground & Background/Tap Notification Listeners
  // Menggunakan sessionRef agar listener tidak pernah di-unsubscribe saat sesi di-refresh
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

  // Spinner selama sesi dipulihkan, supaya tidak ada kedip layar login
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: "Beranda", headerRight: () => <LogoutButton /> }}
      />
      <Stack.Screen name="kontak" options={{ title: "Daftar Kontak" }} />
      <Stack.Screen name="document" options={{ title: "Document picker" }} />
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
