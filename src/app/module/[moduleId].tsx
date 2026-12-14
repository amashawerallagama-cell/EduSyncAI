import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth } from '../../firebaseConfig';
import { detectLessonTitleFromPdf } from '../../services/aiStudyGenerator';
import {
  appendMaterialToLesson,
  generateLessonStudyItems,
  getUserModulesWithLessons,
  ModuleLesson,
  StudentModuleWithLessons,
  UploadedLessonMaterial,
} from '../../services/lessonStudyService';
import {
  GeneratedStudyPack,
  studyContentStore,
} from '../../services/studyContentStore';

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageFile(file: UploadedLessonMaterial): boolean {
  if (file.mimeType?.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(file.name);
}

function isPdfFile(file: UploadedLessonMaterial): boolean {
  if (file.mimeType === 'application/pdf') return true;
  return /\.pdf$/i.test(file.name);
}

export default function ModuleStudyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    moduleId: string;
    moduleCode?: string;
    moduleName?: string;
  }>();

  const moduleId = params.moduleId;
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [currentModule, setCurrentModule] =
    useState<StudentModuleWithLessons | null>(null);

  const [uploadingLessonId, setUploadingLessonId] = useState<string | null>(
    null
  );
  const [generatingLessonId, setGeneratingLessonId] = useState<string | null>(
    null
  );
  const [detectingTitle, setDetectingTitle] = useState(false);
  const [detectedLessonTitle, setDetectedLessonTitle] = useState<string | null>(
    null
  );

  const [lessonPacks, setLessonPacks] = useState<
    Record<string, GeneratedStudyPack>
  >({});

  const loadModule = useCallback(
    async (userId: string) => {
      try {
        setLoading(true);
        const list = await getUserModulesWithLessons(userId);
        const found = list.find((m) => m.id === moduleId) ?? null;
        setCurrentModule(found);

        if (found) {
          const initialPacks: Record<string, GeneratedStudyPack> = {};
          (found.lessons ?? []).forEach((lesson) => {
            const storePack = studyContentStore.getLessonContent(
              found.id,
              lesson.id
            );
            const sourcePack = storePack || lesson.generated;
            if (sourcePack) {
              initialPacks[lesson.id] = {
                summary: sourcePack.summary || '',
                flashcards: sourcePack.flashcards || [],
                quiz: sourcePack.quiz || [],
              };
            }
          });
          setLessonPacks(initialPacks);
        }
      } catch (err: any) {
        console.error('Failed to load module:', err);
        Alert.alert('Error', err?.message || 'Could not load module details.');
      } finally {
        setLoading(false);
      }
    },
    [moduleId]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      setUid(nextUid);
      setCurrentModule(null);
      setLessonPacks({});
      setUploadingLessonId(null);
      setGeneratingLessonId(null);

      if (nextUid && moduleId) {
        loadModule(nextUid);
      } else {
        setLoading(false);
      }
    });
    return unsub;
  }, [loadModule, moduleId]);

  const handlePdfPicked = async (asset: {
    uri: string;
    name?: string;
    mimeType?: string;
  }) => {
    const name = asset.name || 'Lecture.pdf';
    const isPdf =
      asset.mimeType === 'application/pdf' || /\.pdf$/i.test(name);

    setDetectedLessonTitle(null);
    if (!isPdf) {
      setDetectedLessonTitle(name.replace(/\.[^/.]+$/, ''));
      return;
    }

    setDetectingTitle(true);
    try {
      const title = await detectLessonTitleFromPdf({
        fileUri: asset.uri,
        fileName: name,
        moduleCode: currentModule?.code || params.moduleCode,
        moduleName: currentModule?.name || params.moduleName,
      });
      setDetectedLessonTitle(title);
    } finally {
      setDetectingTitle(false);
    }
  };

  const handleUploadToLesson = async (lesson: ModuleLesson) => {
    if (!uid || !currentModule) {
      Alert.alert('Sign In Required', 'Please sign in to upload materials.');
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;
      const asset = result.assets[0];

      if (asset.size && asset.size > 15 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please choose a file smaller than 15MB.');
        return;
      }

      setUploadingLessonId(lesson.id);
      await handlePdfPicked(asset);

      const newMat: Omit<UploadedLessonMaterial, 'id'> = {
        name: asset.name || 'Study Material',
        uri: asset.uri,
        mimeType: asset.mimeType,
        size: asset.size,
        uploadedAt: new Date().toLocaleDateString(),
      };

      const updatedMaterials = await appendMaterialToLesson(
        uid,
        currentModule.id,
        lesson.id,
        newMat
      );

      setCurrentModule((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          lessons: (prev.lessons ?? []).map((l) =>
            l.id === lesson.id
              ? {
                  ...l,
                  materials: Array.isArray(updatedMaterials)
                    ? updatedMaterials
                    : [
                        ...(l.materials ?? []),
                        { ...newMat, id: `local-${Date.now()}` },
                      ],
                }
              : l
          ),
        };
      });

      Alert.alert('Uploaded', `"${newMat.name}" added to ${lesson.title}.`);
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload material.');
    } finally {
      setUploadingLessonId(null);
    }
  };

  const navigateToTarget = (
    folder: 'summary' | 'flashcards' | 'quizzes',
    lessonId: string
  ) => {
    if (!currentModule) return;
    router.push({
      pathname: `/${folder}/[moduleId]` as any,
      params: {
        moduleId: currentModule.id,
        moduleCode: currentModule.code,
        moduleName: currentModule.name,
        lessonId,
      },
    });
  };

  const handleGenerateForLesson = async (lesson: ModuleLesson) => {
    if (!uid || !currentModule) {
      Alert.alert('Sign In Required', 'Please sign in to generate study content.');
      return;
    }

    const latestLesson =
      currentModule.lessons.find((l) => l.id === lesson.id) || lesson;

    try {
      setGeneratingLessonId(latestLesson.id);

      const generated = await generateLessonStudyItems({
        uid,
        moduleId: currentModule.id,
        moduleCode: currentModule.code,
        moduleName: currentModule.name,
        lesson: latestLesson,
      });

      studyContentStore.setLessonContent(
        currentModule.id,
        latestLesson.id,
        generated
      );
      setLessonPacks((prev) => ({
        ...prev,
        [latestLesson.id]: generated,
      }));

      Alert.alert(
        'Generated',
        `AI content generated for "${latestLesson.title}" and sent to Summary, Flashcards & Quizzes.`,
        [
          { text: 'Stay Here', style: 'cancel' },
          {
            text: 'Summary',
            onPress: () => navigateToTarget('summary', latestLesson.id),
          },
          {
            text: 'Flashcards',
            onPress: () => navigateToTarget('flashcards', latestLesson.id),
          },
          {
            text: 'Quizzes',
            onPress: () => navigateToTarget('quizzes', latestLesson.id),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Generation Failed',
        err?.message ||
          `Could not generate AI content for ${latestLesson.title}.`
      );
    } finally {
      setGeneratingLessonId(null);
    }
  };

  const headerCode = currentModule?.code || params.moduleCode || 'Module';
  const headerName = currentModule?.name || params.moduleName || 'Study';
  const lessons = currentModule?.lessons ?? [];

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#2563EB" size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.8}
        >
          <Ionicons color="#0F172A" name="arrow-back" size={20} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.moduleHeaderCard}>
        <Text style={styles.modCode}>{headerCode}</Text>
        <Text style={styles.modTitle}>{headerName}</Text>
        {detectingTitle ? (
          <Text style={styles.detectedText}>
            Detecting lesson name with AI...
          </Text>
        ) : detectedLessonTitle ? (
          <Text style={styles.detectedText}>
            Lesson Name: {detectedLessonTitle}
          </Text>
        ) : null}
      </View>

      {lessons.length === 0 ? (
        <View style={styles.sectionCard}>
          <Text style={styles.emptyText}>
            No lessons found under this module yet.
          </Text>
        </View>
      ) : (
        lessons.map((lesson, lIdx) => {
          const mats = lesson.materials ?? [];
          const isUploading = uploadingLessonId === lesson.id;
          const isGenerating = generatingLessonId === lesson.id;
          const hasPack = Boolean(lessonPacks[lesson.id]);

          return (
            <View key={lesson.id || lIdx} style={styles.lessonCard}>
              <View style={styles.lessonHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lessonIndex}>Lesson {lIdx + 1}</Text>
                  <Text style={styles.lessonTitle}>{lesson.title}</Text>
                </View>
                {hasPack && (
                  <View style={styles.generatedBadge}>
                    <Text style={styles.generatedBadgeText}>AI Ready</Text>
                  </View>
                )}
              </View>

              {mats.length > 0 ? (
                <View style={styles.previewStack}>
                  {mats.map((file, mIdx) => {
                    const imagePreview = isImageFile(file);
                    const pdfDoc = isPdfFile(file);
                    const sizeLabel = formatFileSize(file.size);

                    return (
                      <View
                        key={file.id || `${file.name}-${mIdx}`}
                        style={styles.previewBox}
                      >
                        {imagePreview ? (
                          <Image
                            source={{ uri: file.uri }}
                            style={styles.imagePreview}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.docPreviewThumb}>
                            <Ionicons
                              name={
                                pdfDoc
                                  ? 'document-attach-outline'
                                  : 'document-text-outline'
                              }
                              size={24}
                              color={pdfDoc ? '#DC2626' : '#2563EB'}
                            />
                            <Text style={styles.docTypeTag}>
                              {pdfDoc ? 'PDF' : 'FILE'}
                            </Text>
                          </View>
                        )}

                        <View style={styles.previewMeta}>
                          <Text style={styles.previewName} numberOfLines={1}>
                            {file.name}
                          </Text>
                          <Text style={styles.previewSub} numberOfLines={1}>
                            {file.uploadedAt}
                            {sizeLabel ? ` • ${sizeLabel}` : ''}
                          </Text>
                          <Text style={styles.previewUri} numberOfLines={1}>
                            {file.uri}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.noPreviewBox}>
                  <Ionicons
                    name="folder-open-outline"
                    size={18}
                    color="#94A3B8"
                  />
                  <Text style={styles.noPreviewText}>
                    No file uploaded for this lesson yet.
                  </Text>
                </View>
              )}

              <View style={styles.lessonActionRow}>
                <TouchableOpacity
                  activeOpacity={0.82}
                  disabled={isUploading || isGenerating}
                  onPress={() => handleUploadToLesson(lesson)}
                  style={styles.uploadBtn}
                >
                  {isUploading ? (
                    <ActivityIndicator color="#1D4ED8" size="small" />
                  ) : (
                    <>
                      <Ionicons
                        color="#1D4ED8"
                        name="cloud-upload-outline"
                        size={17}
                      />
                      <Text style={styles.uploadBtnText}>Upload</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.82}
                  disabled={isGenerating || isUploading}
                  onPress={() => handleGenerateForLesson(lesson)}
                  style={styles.generateBtn}
                >
                  {isGenerating ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons color="#FFFFFF" name="sparkles" size={17} />
                      <Text style={styles.generateBtnText}>Generate AI</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {hasPack && (
                <View style={styles.quickNavRow}>
                  <TouchableOpacity
                    style={styles.quickChip}
                    onPress={() => navigateToTarget('summary', lesson.id)}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.quickChipText}>Summary</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickChip}
                    onPress={() => navigateToTarget('flashcards', lesson.id)}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.quickChipText}>Flashcards</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickChip}
                    onPress={() => navigateToTarget('quizzes', lesson.id)}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.quickChipText}>Quizzes</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 46,
    paddingBottom: 34,
    backgroundColor: '#F4F7FB',
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FB',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  moduleHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  modCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  modTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  detectedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
    marginTop: 8,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  lessonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  lessonHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  lessonIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  generatedBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  generatedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  previewStack: {
    gap: 10,
    marginBottom: 12,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  imagePreview: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  docPreviewThumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTypeTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1E40AF',
    marginTop: 2,
  },
  previewMeta: {
    flex: 1,
    gap: 2,
  },
  previewName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  previewSub: {
    fontSize: 11,
    color: '#64748B',
  },
  previewUri: {
    fontSize: 10,
    color: '#94A3B8',
  },
  noPreviewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginBottom: 12,
  },
  noPreviewText: {
    fontSize: 12,
    color: '#64748B',
  },
  lessonActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 11,
    borderRadius: 12,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  generateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 12,
  },
  generateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickChip: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
});