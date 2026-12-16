import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Linking,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth } from '../firebaseConfig';
import {
    getUserMaterials,
    pickAndUploadMaterial,
    StudyMaterial,
} from '../services/materialService';

export default function MaterialsScreen() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  
  // Form input states
  const [title, setTitle] = useState<string>('');
  const [subject, setSubject] = useState<string>('');

  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        setUid(user?.uid ?? null);
        setMaterials([]);
        setTitle('');
        setSubject('');
        setLoading(true);
      }),
    []
  );

  const fetchMaterials = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      const data = await getUserMaterials(userId);
      setMaterials(data);
    } catch (error) {
      console.error('Error fetching materials:', error);
      Alert.alert('Error', 'Failed to load study materials.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (uid) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchMaterials(uid);
    } else {
      setMaterials([]);
      setLoading(false);
    }
  }, [uid, fetchMaterials]);

  const handleUploadPress = async () => {
    if (!uid) {
      Alert.alert('Error', 'User not logged in.');
      return;
    }
    if (!title.trim() || !subject.trim()) {
      Alert.alert('Missing Fields', 'Please enter both a document title and subject.');
      return;
    }

    try {
      setUploading(true);
      const uploaded = await pickAndUploadMaterial(uid, subject, title);
      if (uploaded) {
        Alert.alert('Success', 'Study material uploaded successfully!');
        setTitle('');
        setSubject('');
        fetchMaterials(uid);
      }
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message || 'Could not upload file.');
    } finally {
      setUploading(false);
    }
  };

  const openFile = (url: string) => {
    Linking.openURL(url).catch((err) => console.error("Couldn't load page", err));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Study Materials</Text>

      {/* Upload Form Card */}
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Upload New Material</Text>
        <TextInput
          style={styles.input}
          placeholder="Document Title (e.g. Lecture 5 Notes)"
          placeholderTextColor="#A0A0A0"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={styles.input}
          placeholder="Subject (e.g. Database Systems)"
          placeholderTextColor="#A0A0A0"
          value={subject}
          onChangeText={setSubject}
        />
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={handleUploadPress}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.uploadButtonText}>Select File & Upload</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Materials List Section */}
      <Text style={styles.sectionTitle}>Your Documents</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#7C3AED" style={{ marginTop: 20 }} />
      ) : materials.length === 0 ? (
        <Text style={styles.emptyText}>No study materials uploaded yet.</Text>
      ) : (
        <FlatList
          data={materials}
          keyExtractor={(item) => item.id || Math.random().toString()}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.docCard}
              onPress={() => {
                if (item.fileUrl) openFile(item.fileUrl);
              }}
            >
              <View style={styles.docIconContainer}>
                <Ionicons name="document-text" size={24} color="#7C3AED" />
              </View>
              <View style={styles.docInfo}>
                <Text style={styles.docTitle}>{item.title}</Text>
                <Text style={styles.docSubject}>{item.subject}</Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#B2BEC3" />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F9FAFB' },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#2D3436', marginBottom: 16 },
  formCard: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 2 },
  formTitle: { fontSize: 16, fontWeight: '600', color: '#2D3436', marginBottom: 12 },
  input: { backgroundColor: '#F1F2F6', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, fontSize: 14, color: '#2D3436', marginBottom: 12 },
  uploadButton: { backgroundColor: '#7C3AED', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14, borderRadius: 10 },
  uploadButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#2D3436', marginBottom: 12 },
  emptyText: { color: '#B2BEC3', textAlign: 'center', marginTop: 20 },
  docCard: { backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  docIconContainer: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#E1F5FE', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  docInfo: { flex: 1 },
  docTitle: { fontSize: 15, fontWeight: '600', color: '#2D3436' },
  docSubject: { fontSize: 13, color: '#636E72', marginTop: 2 },
});