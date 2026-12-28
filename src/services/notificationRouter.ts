import type { NotificationResponse } from "expo-notifications";

export interface AppRouterLike {
  push: (href: any) => void;
  replace: (href: any) => void;
}

// [MATERI: Deep Linking Allowlist (Daftar Rute Valid)]
// Fungsi: Daftar halaman di BalikinYa yang boleh dibuka otomatis dari notifikasi agar aplikasi tidak error jika menerima rute asal-asalan.
// Dipakai di: routeFromNotification() di bawah.
const STATIC_ROUTES = new Set(["/", "/notifikasi", "/kontak", "/document"]);

// Menggunakan dari: STATIC_ROUTES di atas untuk memvalidasi apakah halaman tujuan diizinkan.
// [MATERI: Deep Linking & Payload Routing (Perutean Muatan Dalam Aplikasi)]
// Fungsi: Saat user mengetuk notifikasi, fungsi ini membaca data tujuan di dalamnya lalu memindahkan layar otomatis ke halaman yang tepat (atau kembali ke Beranda jika kosong/salah).
// Istilah: Deep Linking = langsung buka halaman spesifik; Payload = data JSON di notif; Fallback = rute cadangan ke '/'.
// Dipakai di: src/app/_layout.tsx (pendengar Cold-Start & ketukan banner).
export function routeFromNotification(
  response: NotificationResponse | null | undefined,
  router: AppRouterLike,
  handledResponseIds?: Set<string>
): boolean {
  if (!response) return false;

  const identifier = response.notification?.request?.identifier;
  if (handledResponseIds && typeof identifier === "string" && identifier.length > 0) {
    if (handledResponseIds.has(identifier)) {
      return false;
    }
    handledResponseIds.add(identifier);
  }

  const data = response.notification?.request?.content?.data as
    | Record<string, unknown>
    | undefined;

  if (!data || typeof data.screen !== "string") {
    router.replace("/");
    return true;
  }

  const screen = data.screen.trim();

  if (screen === "/detail/[id]" && data.id) {
    router.push({ pathname: "/detail/[id]", params: { id: String(data.id) } });
    return true;
  }

  if (screen.startsWith("/detail/")) {
    const id = screen.replace("/detail/", "").trim();
    if (id.length > 0) {
      router.push({ pathname: "/detail/[id]", params: { id } });
      return true;
    }
  }

  if (STATIC_ROUTES.has(screen)) {
    router.push(screen);
    return true;
  }

  router.replace("/");
  return true;
}
