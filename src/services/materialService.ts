import * as DocumentPicker from 'expo-document-picker';
import { auth } from '../firebaseConfig';
import { generateStudyPackFromText, StudyPack } from './geminiService';
import { supabase } from './supabase';

const MATERIALS_BUCKET = 'materials';
const MATERIALS_TABLE = 'materials';

export interface StudyMaterial {
  id: string;
  name?: string;
  title?: string;
  subject?: string;
  fileUrl?: string;
  mimeType?: string;
  size?: number;
  userId?: string;
  createdAt?: any;
  studyPack?: StudyPack;
}

export interface MaterialUploadFile {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
}

function normalizeStudyPack(raw: any): StudyPack | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    flashcards: Array.isArray(raw.flashcards) ? raw.flashcards : [],
    quiz: Array.isArray(raw.quiz) ? raw.quiz : [],
  };
}

function toStudyMaterial(row: any): StudyMaterial {
  const rawPack = row.study_pack ?? row.studyPack;
  return {
    id: row.id,
    name: row.name ?? row.title,
    title: row.title ?? row.name,
    subject: row.subject,
    fileUrl: row.file_url ?? row.fileUrl,
    mimeType: row.mime_type ?? row.mimeType,
    size: row.size,
    userId: row.user_id ?? row.userId,
    createdAt: row.created_at ?? row.createdAt,
    studyPack: normalizeStudyPack(rawPack),
  };
}

export async function getUserMaterials(userId: string): Promise<StudyMaterial[]> {
  const { data, error } = await supabase
    .from(MATERIALS_TABLE)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toStudyMaterial);
}

export async function uploadMaterial(
  file: MaterialUploadFile,
  options: { title?: string; subject?: string } = {}
): Promise<StudyMaterial> {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('You must be logged in to upload materials.');

  const response = await fetch(file.uri);
  if (!response.ok) throw new Error('Could not read the selected file.');

  const fileData = await response.arrayBuffer();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${userId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .upload(storagePath, fileData, {
      contentType: file.mimeType ?? 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: publicData } = supabase.storage
    .from(MATERIALS_BUCKET)
    .getPublicUrl(storagePath);

  const title = options.title?.trim() || file.name;
  const row = {
    name: file.name,
    title,
    subject: options.subject?.trim() || null,
    file_url: publicData.publicUrl,
    mime_type: file.mimeType ?? null,
    size: file.size ?? null,
    user_id: userId,
  };

  const { data, error } = await supabase
    .from(MATERIALS_TABLE)
    .insert(row)
    .select()
    .single();

  if (error) throw error;
  return toStudyMaterial(data);
}

export async function pickAndUploadMaterial(
  userId: string,
  subject: string,
  title: string
): Promise<StudyMaterial | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*'],
    copyToCacheDirectory: true,
  });

  if (result.canceled) return null;

  const file = result.assets[0];
  if (!auth.currentUser) throw new Error('You must be logged in to upload materials.');
  if (auth.currentUser.uid !== userId) throw new Error('Invalid user session.');

  return uploadMaterial(
    {
      uri: file.uri,
      name: file.name,
      mimeType: file.mimeType,
      size: file.size,
    },
    { title, subject }
  );
}

/**
 * Grok (xAI) මඟින් study pack generate කර Supabase `materials` table හි
 * `study_pack` JSONB column එකේ save කරයි.
 */
export async function generateAndSaveStudyPack(params: {
  materialId: string;
  userId: string;
  title: string;
  contentOrNotes: string;
}): Promise<StudyPack> {
  if (!auth.currentUser || auth.currentUser.uid !== params.userId) {
    throw new Error('Invalid user session.');
  }
  const studyPack = await generateStudyPackFromText({
    title: params.title,
    contentOrNotes: params.contentOrNotes,
  });

  const { error } = await supabase
    .from(MATERIALS_TABLE)
    .update({ study_pack: studyPack })
    .eq('id', params.materialId)
    .eq('user_id', params.userId);

  if (error) throw error;

  return studyPack;
}