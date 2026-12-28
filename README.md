# BalikinYa — Pencatatan & Pengingat Peminjaman Barang

> *"Catat, dokumentasikan, dan ingatkan pengembalian barang."*

Aplikasi mobile **React Native + Expo Router + TypeScript** untuk **Ujian Akhir Praktikum (UAP) Pemrograman Mobile — Laboratorium Informatika Universitas Muhammadiyah Malang**.

## Implementasi Wajib Modul 1–6 & UAP

| Modul / Bagian | Implementasi di BalikinYa |
| :--- | :--- |
| **Modul 1 — Basic Syntax & UI** | Custom functions (`warnaStatus`, `hitungRingkasan`, `buatPesanPengingat`), loops (`for...of`, `.map`, `.filter`, `FlatList`), `Type` & `Interface` (`StatusPinjam`, `UserRole`, `Pinjaman`, `DokumenLampiran`, `Kontak`), serta Inline & External Styles (`src/constants/styles.ts`). |
| **Modul 2 — State, Hooks & Navigation** | `useState`, `useEffect`, `useFocusEffect`, `router.push()`, `router.back()`, `router.replace()`, `router.canGoBack()`, `useLocalSearchParams()`, `useSegments()`, serta `src/app/_layout.tsx` & `<Stack.Screen>`. |
| **Modul 3 — Async & API Call** | `fetch` ke `https://dummyjson.com/users` dipetakan ke `Kontak`/`KontakResponse`, async function custom & pre-built, serta `new Promise((resolve, reject) => ...)` dan `.then()` di `pinjamanService.ts` & `index.tsx`. |
| **Modul 4 — Local / Cloud Storage** | **AsyncStorage** menyimpan daftar pinjaman, foto bukti kamera, dan arsip dokumen secara permanen (tahan *app restart*). **Supabase Auth + `expo-secure-store`** menyimpan sesi login secara terenkripsi. |
| **Modul 5 — Device Access & PDF** | `expo-camera`, `expo-document-picker`, `expo-clipboard`, `expo-device`, dan `expo-secure-store`. Dokumentasi alur logika PDF 10 halaman tersedia di [`docs/Dokumentasi_Alur_Logika_Modul5_BalikinYa_Final.pdf`](./docs/Dokumentasi_Alur_Logika_Modul5_BalikinYa_Final.pdf). |
| **Modul 6 — Push Notifications** | `expo-notifications` foreground handler, notifikasi otomatis berbasis kondisi data (`dipinjam` & `telat`), notifikasi lokal instan, pengingat terjadwal 5 detik + pembatalan spesifik by ID, pengambilan `ExponentPushToken`, dan *deep linking* (foreground, background, cold-start). |
| **Autentikasi & RBAC** | Layar Daftar/Masuk Supabase Auth sebelum login, *route guard* ke Beranda setelah login, serta peran **Admin** vs **User** (`user_metadata.role`). |
| **App Naming & Custom Icon** | Display name `"BalikinYa"`, `android.package: "com.balikinya.app"`, dan seluruh ikon peluncur kustom menggantikan ikon bawaan Expo. |

## Menjalankan Proyek Secara Lokal

```bash
npm install
npx expo start
```

Salin `.env.example` ke `.env` dan isi kredensial Supabase Anda (`EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY`).

## Build APK Standalone (EAS Build)

```bash
eas login
eas build -p android --profile preview
```
