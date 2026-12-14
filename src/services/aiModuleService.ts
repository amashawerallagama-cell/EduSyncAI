export interface AIModuleItem {
  code: string;
  name: string;
  credits?: number;
  topics?: string[];
}

export async function fetchSemesterModulesWithAI(params: {
  university: string;
  faculty: string;
  department: string;
  degree?: string;
  year: number;
  semester: number;
}): Promise<AIModuleItem[]> {
  const apiKey = process.env.EXPO_PUBLIC_AI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing EXPO_PUBLIC_AI_API_KEY in environment variables.');
  }

  const programLabel = params.degree?.trim()
    ? `${params.degree.trim()} (${params.department})`
    : params.department;

  const prompt = `
Return ONLY a valid JSON array (no markdown, no extra text) of typical university course modules for:
- University: ${params.university}
- Faculty: ${params.faculty}
- Degree / Department: ${programLabel}
- Year: ${params.year}
- Semester: ${params.semester}

Each element must match this JSON shape:
{"code":"ITM 11013","name":"Fundamentals of Information Systems","credits":3,"topics":["Topic 1","Topic 2"]}
`;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b:free',
      messages: [
        {
          role: 'system',
          content:
            'You are a university curriculum assistant. Respond strictly with a JSON array.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI module fetch failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawContent: string = data?.choices?.[0]?.message?.content ?? '[]';
  const cleaned = rawContent
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter((item) => item && typeof item.name === 'string' && item.name.trim())
    .map((item, idx) => ({
      code:
        typeof item.code === 'string' && item.code.trim()
          ? item.code.trim().toUpperCase()
          : `MOD-${params.year}${params.semester}0${idx + 1}`,
      name: item.name.trim(),
      credits: typeof item.credits === 'number' ? item.credits : 3,
      topics: Array.isArray(item.topics)
        ? item.topics
            .filter((t: unknown): t is string => typeof t === 'string')
            .map((t: string) => t.trim())
            .filter(Boolean)
        : [],
    }));
}