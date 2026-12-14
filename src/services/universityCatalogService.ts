import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import rajarataCatalog from '../../assets/data/rajarataManagementCatalog.json';
import { db } from '../firebaseConfig';

export interface CatalogModuleItem {
  code: string;
  title: string;
  credits: number;
  type: 'core' | 'elective';
  electiveGroup?: string;
}

const CATALOGS = [rajarataCatalog.university];

export function getUniversities() {
  return CATALOGS.map((u) => ({
    id: u.id,
    name: u.name,
  }));
}

export function getFaculties(universityId: string) {
  const uni = CATALOGS.find((u) => u.id === universityId);
  if (!uni) return [];
  return [{ id: uni.faculty.id, name: uni.faculty.name }];
}

export function getDepartments(universityId: string, facultyId: string) {
  const uni = CATALOGS.find((u) => u.id === universityId);
  if (!uni || uni.faculty.id !== facultyId) return [];
  return uni.faculty.departments.map((d) => ({
    id: d.id,
    name: d.name,
    degree: d.degree,
  }));
}

export function getModulesForSelection(params: {
  universityId: string;
  facultyId: string;
  departmentId: string;
  year: number;
  semester: number;
}): CatalogModuleItem[] {
  const { universityId, facultyId, departmentId, year, semester } = params;
  const uni = CATALOGS.find((u) => u.id === universityId);
  if (!uni || uni.faculty.id !== facultyId) return [];

  const dept = uni.faculty.departments.find((d) => d.id === departmentId);
  if (!dept) return [];

  const sem = dept.semesters.find(
    (s) => s.year === year && s.semester === semester
  );
  return (sem?.modules as CatalogModuleItem[]) || [];
}

/**
 * Sign Up වූ පසු තෝරාගත් Year & Semester එකේ Core modules (සහ තෝරාගත් Electives)
 * Firestore users/{uid}/modules වෙත auto-seed කරයි.
 */
export async function seedUserModulesOnSignUp(params: {
  uid: string;
  universityId: string;
  facultyId: string;
  departmentId: string;
  year: number;
  semester: number;
  selectedElectiveCodes?: string[];
}) {
  const {
    uid,
    universityId,
    facultyId,
    departmentId,
    year,
    semester,
    selectedElectiveCodes = [],
  } = params;

  const allModules = getModulesForSelection({
    universityId,
    facultyId,
    departmentId,
    year,
    semester,
  });

  // Core modules සියල්ල + student තෝරාගත් elective modules පමණක් ගනී
  const chosenModules = allModules.filter(
    (m) => m.type === 'core' || selectedElectiveCodes.includes(m.code)
  );

  const batch = writeBatch(db);

  chosenModules.forEach((mod) => {
    const cleanId = mod.code.replace(/\s+/g, '-').toLowerCase();
    const modRef = doc(db, 'users', uid, 'modules', cleanId);

    batch.set(
      modRef,
      {
        code: mod.code,
        name: mod.title,
        credits: mod.credits,
        type: mod.type,
        year,
        semester,
        examDate: null,
        topics: [
          {
            id: 'topic-1',
            title: `${mod.title} - Core Concepts`,
            completed: false,
            studied: false,
          },
        ],
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  await batch.commit();
  return chosenModules;
}