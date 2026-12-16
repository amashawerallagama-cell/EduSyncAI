import { suggestSemesterModules } from './aiStudyGenerator';

export interface AIModuleItem {
  code: string;
  name: string;
  credits?: number;
  topics?: string[];
}

/** Claude-powered semester module suggestions (see aiStudyGenerator.suggestSemesterModules). */
export async function fetchSemesterModulesWithAI(params: {
  university: string;
  faculty: string;
  department: string;
  degree?: string;
  year: number;
  semester: number;
}): Promise<AIModuleItem[]> {
  const department = params.degree?.trim()
    ? `${params.degree.trim()} (${params.department})`
    : params.department;

  const modules = await suggestSemesterModules({
    university: params.university,
    faculty: params.faculty,
    department,
    year: params.year,
    semester: params.semester,
  });

  return modules.map((m) => ({
    code: m.code,
    name: m.name,
    credits: m.credits,
    topics: m.topics,
  }));
}
