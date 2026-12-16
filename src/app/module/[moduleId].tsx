import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { ComponentProps, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { EduSyncHeader } from '@/components/EduSyncHeader';
import { GradientButton } from '@/components/ui/GradientButton';
import { auth } from '../../firebaseConfig';
import { detectLessonTitleFromPdf } from '../../services/aiStudyGenerator';
import {
  createLessonFromMaterial,
  generateLessonStudyItems,
  getUserModulesWithLessons,
  ModuleLesson,
  persistPickedFile,
  StudentModuleWithLessons,
  StudyPart,
} from '../../services/lessonStudyService';
import { studyContentStore } from '../../services/studyContentStore';

const MAX_PDF_BYTES = 15 * 1024 * 1024;

type IconName = ComponentProps<typeof Ionicons>['name'];

const PART_META: Record<
  StudyPart,
  {
    label: string;
    icon: IconName;
    colors: readonly [string, string];
    route: '/summary/session' | '/flashcards/session' | '/quizzes/session';
  }
> = {
  summary: {
    label: 'Summary',
    icon: 'document-text',
    colors: ['#10B981', '#06B6D4'],
    route: '/summary/session',
  },
  flashcards: {
    label: 'Flashcards',
    icon: 'layers',
    colors: ['#8B5CF6', '#D946EF'],
    route: '/flashcards/session',
  },
  quiz: {
    label: 'Quiz',
    icon: 'help-circle',
    colors: ['#F59E0B', '#EC4899'],
    route: '/quizzes/session',
  },
};

const PART_ORDER: StudyPart[] = ['summary', 'flashcards', 'quiz'];

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function partStatus(lesson: ModuleLesson, part: StudyPart): string | null {
  const g = lesson.generated;
  if (!g) return null;
  if (part === 'summary') return g.summary?.trim() ? 'Ready' : null;
  if (part === 'flashcards') return g.flashcards?.length ? `${g.flashcards.length} cards` : null;
  return g.quiz?.length ? `${g.quiz.length} questions` : null;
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
  const [currentModule, setCurrentModule] = useState<StudentModuleWithLessons | null>(null);

  /** File currently being uploaded, shown as a placeholder card while Claude reads it. */
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  /** lessonId -> parts currently generating. */
  const [generating, setGenerating] = useState<Record<string, StudyPart[]>>({});

  const loadModule = useCallback(
    async (userId: string) => {
      try {
        setLoading(true);
        const list = await getUserModulesWithLessons(userId);
        setCurrentModule(list.find((m) => m.id === moduleId) ?? null);
      } catch (err: any) {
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
      if (nextUid && moduleId) {
        loadModule(nextUid);
      } else {
        setLoading(false);
      }
    });
    return unsub;
  }, [loadModule, moduleId]);

  const lessons = currentModule?.lessons ?? [];
  const nextLessonNumber =
    lessons.reduce((max, l) => Math.max(max, l.order || 0), 0) + 1;
  const moduleCode = currentModule?.code || params.moduleCode || 'Module';
  const moduleName = currentModule?.name || params.moduleName || 'Study';

  const handleUploadPdf = async () => {
    if (!uid || !currentModule) {
      Alert.alert('Sign In Required', 'Please sign in to upload lesson PDFs.');
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    const fileName = asset.name || `Lesson ${nextLessonNumber}.pdf`;

    if (asset.size && asset.size > MAX_PDF_BYTES) {
      Alert.alert('File Too Large', 'Please choose a PDF smaller than 15 MB.');
      return;
    }

    setUploadingName(fileName);
    try {
      const uri = await persistPickedFile(currentModule.id, { uri: asset.uri, name: fileName });

      const title = await detectLessonTitleFromPdf({
        fileUri: uri,
        fileName,
        mimeType: 'application/pdf',
        moduleCode: currentModule.code,
        moduleName: currentModule.name,
      });

      const lesson = await createLessonFromMaterial({
        uid,
        moduleId: currentModule.id,
        title,
        order: nextLessonNumber,
        material: {
          name: fileName,
          uri,
          mimeType: 'application/pdf',
          size: asset.size,
          uploadedAt: new Date().toLocaleDateString(),
        },
      });

      setCurrentModule((prev) =>
        prev ? { ...prev, lessons: [...prev.lessons, lesson] } : prev
      );
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload this PDF.');
    } finally {
      setUploadingName(null);
    }
  };

  const handleGenerate = async (lesson: ModuleLesson, parts: StudyPart[]) => {
    if (!uid || !currentModule) return;

    setGenerating((prev) => ({ ...prev, [lesson.id]: parts }));
    try {
      const generated = await generateLessonStudyItems({
        uid,
        moduleId: currentModule.id,
        moduleCode: currentModule.code,
        moduleName: currentModule.name,
        lesson,
        parts,
      });

      studyContentStore.setLessonContent(currentModule.id, lesson.id, generated);
      setCurrentModule((prev) =>
        prev
          ? {
              ...prev,
              lessons: prev.lessons.map((l) => (l.id === lesson.id ? { ...l, generated } : l)),
            }
          : prev
      );
    } catch (err: any) {
      Alert.alert(
        'Generation Failed',
        err?.message || `Could not generate content for "${lesson.title}".`
      );
    } finally {
      setGenerating((prev) => {
        const next = { ...prev };
        delete next[lesson.id];
        return next;
      });
    }
  };

  const openPart = (lesson: ModuleLesson, part: StudyPart) => {
    if (!currentModule) return;
    router.push({
      pathname: PART_META[part].route,
      params: {
        moduleId: currentModule.id,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        moduleCode: currentModule.code,
        moduleName: currentModule.name,
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#7C3AED" size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <EduSyncHeader
        title={moduleName}
        subtitle={`${moduleCode} • ${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}`}
        onBack={() => router.back()}
        backLabel="Materials"
        colors={['#0EA5E9', '#6366F1', '#8B5CF6']}
      />

      {lessons.length === 0 && !uploadingName && (
        <View style={styles.emptyCard}>
          <LinearGradient
            colors={['#EDE4FF', '#FCE7F3']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyIcon}
          >
            <Ionicons name="document-attach" size={34} color="#7C3AED" />
          </LinearGradient>
          <Text style={styles.emptyTitle}>No lessons yet</Text>
          <Text style={styles.emptySub}>
            Upload your first lecture PDF. EduSync AI reads it, names the lesson, and lets
            you generate a summary, flashcards and quizzes from it.
          </Text>
          <GradientButton
            title="Upload PDF"
            icon="cloud-upload"
            onPress={handleUploadPdf}
            style={styles.emptyBtn}
          />
        </View>
      )}

      {lessons.map((lesson, index) => {
        const busyParts = generating[lesson.id] ?? [];
        const isBusy = busyParts.length > 0;
        const pdf = lesson.materials[0];
        const allReady = PART_ORDER.every((p) => partStatus(lesson, p));
        const lessonNumber = lesson.order || index + 1;

        return (
          <View key={lesson.id} style={styles.lessonCard}>
            <View style={styles.lessonTop}>
              <LinearGradient
                colors={['#6366F1', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.lessonNumber}
              >
                <Text style={styles.lessonNumberLabel}>LESSON</Text>
                <Text style={styles.lessonNumberValue}>{lessonNumber}</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.lessonTitle} numberOfLines={2}>
                  {lesson.title}
                </Text>
                {pdf && (
                  <View style={styles.pdfRow}>
                    <Ionicons name="document" size={13} color="#DC2626" />
                    <Text style={styles.pdfName} numberOfLines={1}>
                      {pdf.name}
                    </Text>
                    {!!formatFileSize(pdf.size) && (
                      <Text style={styles.pdfSize}>{formatFileSize(pdf.size)}</Text>
                    )}
                  </View>
                )}
              </View>
            </View>

            <View style={styles.partRow}>
              {PART_ORDER.map((part) => {
                const meta = PART_META[part];
                const status = partStatus(lesson, part);
                const partBusy = busyParts.includes(part);

                return (
                  <View key={part} style={styles.partTile}>
                    <LinearGradient
                      colors={meta.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.partIcon}
                    >
                      <Ionicons name={meta.icon} size={18} color="#FFFFFF" />
                    </LinearGradient>
                    <Text style={styles.partLabel}>{meta.label}</Text>
                    <Text style={[styles.partStatus, status && styles.partStatusReady]}>
                      {partBusy ? 'Generating…' : status ?? 'Not generated'}
                    </Text>

                    {partBusy ? (
                      <View style={styles.partBtn}>
                        <ActivityIndicator size="small" color="#7C3AED" />
                      </View>
                    ) : status ? (
                      <View style={styles.partBtnRow}>
                        <Pressable
                          style={[styles.partBtn, styles.partBtnOpen]}
                          onPress={() => openPart(lesson, part)}
                          accessibilityLabel={`Open ${meta.label}`}
                        >
                          <Text style={styles.partBtnOpenText}>Open</Text>
                        </Pressable>
                        <Pressable
                          style={styles.regenBtn}
                          onPress={() => handleGenerate(lesson, [part])}
                          disabled={isBusy}
                          hitSlop={6}
                          accessibilityLabel={`Regenerate ${meta.label}`}
                        >
                          <Ionicons
                            name="refresh"
                            size={15}
                            color={isBusy ? '#D6D1EC' : '#7C3AED'}
                          />
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        style={[styles.partBtn, isBusy && styles.partBtnDisabled]}
                        onPress={() => handleGenerate(lesson, [part])}
                        disabled={isBusy}
                        accessibilityLabel={`Generate ${meta.label}`}
                      >
                        <Text style={styles.partBtnText}>Generate</Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>

            <GradientButton
              title={
                isBusy && busyParts.length === PART_ORDER.length
                  ? 'Generating all…'
                  : allReady
                    ? 'Regenerate all'
                    : 'Generate all'
              }
              icon="sparkles"
              size="md"
              onPress={() => handleGenerate(lesson, PART_ORDER)}
              loading={isBusy && busyParts.length === PART_ORDER.length}
              disabled={isBusy}
            />
          </View>
        );
      })}

      {uploadingName && (
        <View style={[styles.lessonCard, styles.uploadingCard]}>
          <ActivityIndicator color="#7C3AED" />
          <View style={{ flex: 1 }}>
            <Text style={styles.uploadingTitle}>
              Adding Lesson {nextLessonNumber}…
            </Text>
            <Text style={styles.uploadingSub} numberOfLines={1}>
              Reading “{uploadingName}” to find the lesson name
            </Text>
          </View>
        </View>
      )}

      {lessons.length > 0 && !uploadingName && (
        <Pressable
          style={({ pressed }) => [styles.addMoreBtn, pressed && { opacity: 0.8 }]}
          onPress={handleUploadPdf}
          accessibilityRole="button"
          accessibilityLabel={`Upload PDF for lesson ${nextLessonNumber}`}
        >
          <View style={styles.addMoreIcon}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.addMoreTitle}>Upload next PDF</Text>
            <Text style={styles.addMoreSub}>Adds Lesson {nextLessonNumber}</Text>
          </View>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 54,
    paddingBottom: 40,
    backgroundColor: '#F6F4FE',
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F6F4FE',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#DDD0FE',
    borderStyle: 'dashed',
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#1E1B4B' },
  emptySub: {
    fontSize: 14,
    color: '#6B6A8A',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  emptyBtn: { alignSelf: 'stretch' },
  lessonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  lessonTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  lessonNumber: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonNumberLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.8,
  },
  lessonNumberValue: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: -2 },
  lessonTitle: { fontSize: 16, fontWeight: '800', color: '#1E1B4B' },
  pdfRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  pdfName: { flexShrink: 1, fontSize: 12, color: '#6B6A8A', fontWeight: '600' },
  pdfSize: { fontSize: 11, color: '#A3A1BF' },
  partRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  partTile: {
    flex: 1,
    backgroundColor: '#FAF9FF',
    borderRadius: 18,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    alignItems: 'center',
  },
  partIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  partLabel: { fontSize: 13, fontWeight: '800', color: '#1E1B4B' },
  partStatus: { fontSize: 10.5, color: '#A3A1BF', marginTop: 2, marginBottom: 8, fontWeight: '600' },
  partStatusReady: { color: '#059669' },
  partBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'stretch' },
  partBtn: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: '#F3EEFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  partBtnDisabled: { opacity: 0.5 },
  partBtnText: { fontSize: 12, fontWeight: '800', color: '#6D28D9' },
  partBtnOpen: { backgroundColor: '#7C3AED' },
  partBtnOpenText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  regenBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  uploadingTitle: { fontSize: 15, fontWeight: '800', color: '#1E1B4B' },
  uploadingSub: { fontSize: 12, color: '#6B6A8A', marginTop: 2 },
  addMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C4B5FD',
    backgroundColor: '#F3EEFF',
  },
  addMoreIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreTitle: { fontSize: 15, fontWeight: '800', color: '#6D28D9' },
  addMoreSub: { fontSize: 12, color: '#6B6A8A', marginTop: 1 },
});
