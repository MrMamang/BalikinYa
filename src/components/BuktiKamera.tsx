import { useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// START - Mengimpor komponen CameraView dan hook izin kamera dari library expo-camera.
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { showAlert } from "../utils/dialog";
// <<<<

interface BuktiKameraProps {
  visible: boolean;
  onCapture: (uri: string) => void;
  onClose: () => void;
}

/** Modal kamera untuk mengambil foto bukti barang yang dipinjam. */
export function BuktiKamera({ visible, onCapture, onClose }: BuktiKameraProps) {
  // START - Menyiapkan hook izin kamera, state arah lensa depan/belakang, serta fungsi untuk menukar kamera dan mengambil foto.
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [taking, setTaking] = useState<boolean>(false);
  const cameraRef = useRef<CameraView | null>(null);

  const handleClose = () => {
    setCameraReady(false);
    onClose();
  };

  const toggleCameraFacing = () => {
    setFacing((prev) => (prev === "back" ? "front" : "back"));
  };

  const ambilFoto = async () => {
    if (!cameraRef.current || !cameraReady || taking) return;
    setTaking(true);
    try {
      const photo = await cameraRef.current.takePictureAsync();
      setCameraReady(false);
      onCapture(photo.uri);
    } catch (e) {
      showAlert(
        "Gagal Mengambil Foto",
        e instanceof Error ? e.message : "Terjadi kesalahan pada kamera."
      );
    } finally {
      setTaking(false);
    }
  };
  // <<<<

  // START - Memeriksa status izin kamera secara kondisional lalu merender tampilan live CameraView dan tombol kontrolnya.
  const renderIsi = () => {
    if (!permission) {
      return (
        <SafeAreaView style={local.center}>
          <Text style={local.message}>Memeriksa izin kamera...</Text>
          <Pressable style={local.secondaryButton} onPress={handleClose}>
            <Text style={local.buttonText}>Tutup</Text>
          </Pressable>
        </SafeAreaView>
      );
    }

    if (!permission.granted) {
      return (
        <SafeAreaView style={local.center}>
          <Text style={local.message}>
            BalikinYa membutuhkan akses kamera untuk memfoto bukti barang.
          </Text>
          <Pressable style={local.primaryButton} onPress={requestPermission}>
            <Text style={local.buttonText}>Izinkan Kamera</Text>
          </Pressable>
          <Pressable style={local.secondaryButton} onPress={handleClose}>
            <Text style={local.buttonText}>Batal</Text>
          </Pressable>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={local.container}>
        <CameraView
          ref={cameraRef}
          style={local.camera}
          facing={facing}
          onCameraReady={() => setCameraReady(true)}
        />

        <View style={local.controls}>
          <Pressable style={local.secondaryButton} onPress={toggleCameraFacing}>
            <Text style={local.buttonText}>Ganti Kamera</Text>
          </Pressable>

          <Pressable
            style={[local.primaryButton, (!cameraReady || taking) && { opacity: 0.6 }]}
            onPress={ambilFoto}
            disabled={!cameraReady || taking}
          >
            <Text style={local.buttonText}>
              {taking ? "Menyimpan..." : "Ambil Foto"}
            </Text>
          </Pressable>

          <Pressable style={local.cancelButton} onPress={handleClose}>
            <Text style={local.buttonText}>Batal</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  };
  // <<<<

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      {renderIsi()}
    </Modal>
  );
}

const local = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f1f5f9",
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    color: "#0f172a",
    marginBottom: 20,
  },
  camera: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  controls: {
    gap: 10,
    marginTop: 14,
  },
  primaryButton: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  secondaryButton: {
    backgroundColor: "#334155",
    padding: 14,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#dc2626",
    padding: 14,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
});
