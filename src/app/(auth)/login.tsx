import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { styles } from "../../constants/styles";
import { daftar, masuk } from "../../services/authService";
import { UserRole } from "../../types/pinjaman";

export default function Login() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [nama, setNama] = useState<string>("");
  const [role, setRole] = useState<UserRole>("admin");
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [pesan, setPesan] = useState<string>("");
  const [sukses, setSukses] = useState<string>("");

  const handleAuth = async () => {
    if (loading) return; // cegah submit ganda
    if (isRegistering && !nama.trim()) {
      setPesan("Nama panggilan wajib diisi");
      return;
    }
    if (!email.trim() || password.length < 6) {
      setPesan("Email wajib diisi dan password minimal 6 karakter");
      return;
    }
    setLoading(true);
    setPesan("");
    setSukses("");
    try {
      if (isRegistering) {
        await daftar(email, password, nama, role);
        setSukses(
          `Pendaftaran berhasil sebagai ${role === "admin" ? "Admin" : "User"}! Silakan masuk.`
        );
        setIsRegistering(false);
      } else {
        await masuk(email, password);
      }
      // Sukses: AuthContext mendeteksi sesi, route guard otomatis pindah ke home
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f1f5f9" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={local.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={local.brandWrap}>
          <Image
            source={require("../../../assets/images/icon.png")}
            style={local.logo}
            resizeMode="cover"
          />
          <Text style={styles.title}>BalikinYa</Text>
          <Text style={local.tagline}>
            Catat, dokumentasikan, dan ingatkan pengembalian barang.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={local.formHeading}>
            {isRegistering ? "Buat Akun Baru" : "Masuk ke Akunmu"}
          </Text>

          {isRegistering && (
            <>
              <Text style={styles.label}>Nama Panggilan</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Ariel"
                value={nama}
                onChangeText={setNama}
              />

              <Text style={styles.label}>Pilih Peran Akun (RBAC)</Text>
              <View style={local.roleRow}>
                <Pressable
                  style={[
                    local.roleOption,
                    role === "admin" && local.roleOptionActiveAdmin,
                  ]}
                  onPress={() => setRole("admin")}
                >
                  <Text
                    style={[
                      local.roleTitle,
                      role === "admin" && { color: "#ffffff" },
                    ]}
                  >
                    Admin (Pemilik)
                  </Text>
                  <Text
                    style={[
                      local.roleDesc,
                      role === "admin" && { color: "#ccfbf1" },
                    ]}
                  >
                    Kelola pinjaman & bukti
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    local.roleOption,
                    role === "user" && local.roleOptionActiveUser,
                  ]}
                  onPress={() => setRole("user")}
                >
                  <Text
                    style={[
                      local.roleTitle,
                      role === "user" && { color: "#ffffff" },
                    ]}
                  >
                    User (Anggota)
                  </Text>
                  <Text
                    style={[
                      local.roleDesc,
                      role === "user" && { color: "#dbeafe" },
                    ]}
                  >
                    Lihat & salin pengingat
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="nama@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Minimal 6 karakter"
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
          />

          {pesan !== "" && (
            <Text style={[styles.errorText, { marginTop: 12 }]}>{pesan}</Text>
          )}

          {sukses !== "" && <Text style={local.successText}>{sukses}</Text>}

          <Pressable
            style={[
              styles.button,
              styles.buttonTeal,
              { marginTop: 16 },
              loading && { opacity: 0.6 },
            ]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? "Daftar Sekarang" : "Masuk"}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              setIsRegistering(!isRegistering);
              setPesan("");
              setSukses("");
            }}
          >
            <Text style={local.link}>
              {isRegistering
                ? "Sudah punya akun? Masuk di sini"
                : "Belum punya akun? Daftar di sini"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const local = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
  },
  brandWrap: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 20,
    marginBottom: 12,
  },
  tagline: {
    fontSize: 13.5,
    color: "#64748b",
    textAlign: "center",
    marginTop: 4,
    maxWidth: 290,
    lineHeight: 19,
  },
  formHeading: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 6,
  },
  roleRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  roleOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 10,
  },
  roleOptionActiveAdmin: {
    backgroundColor: "#0f766e",
    borderColor: "#0f766e",
  },
  roleOptionActiveUser: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#0f172a",
  },
  roleDesc: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  successText: {
    color: "#16a34a",
    fontSize: 13.5,
    textAlign: "center",
    marginTop: 12,
    fontWeight: "600",
  },
  link: {
    marginTop: 16,
    color: "#2563eb",
    textAlign: "center",
    fontWeight: "600",
    fontSize: 13.5,
  },
});
