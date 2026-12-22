import type { NotificationResponse } from "expo-notifications";

export interface AppRouterLike {
  push: (href: any) => void;
  replace: (href: any) => void;
}

const STATIC_ROUTES = new Set(["/", "/notifikasi", "/kontak", "/document"]);

/**
 * Menangani payload notifikasi saat diketuk (Foreground, Background, Cold-Start)
 * dan mengarahkan pengguna ke layar tujuan di BalikinYa, atau kembali ke '/' jika tidak valid.
 */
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
