import { GoogleGenAI } from '@google/genai';
import { Task, Subtask } from '../types/task';

/**
 * Retrieve the Gemini API key from environment or localStorage.
 */
export function getGeminiApiKey(): string | null {
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  const stored = localStorage.getItem('taskflow_gemini_api_key');
  return stored && stored.trim() ? stored.trim() : null;
}

/**
 * Save a Gemini API key in localStorage for client-side AI features.
 */
export function setGeminiApiKey(key: string): void {
  if (key.trim()) {
    localStorage.setItem('taskflow_gemini_api_key', key.trim());
  } else {
    localStorage.removeItem('taskflow_gemini_api_key');
  }
}

/**
 * Generate actionable subtasks for a given task title and description using Gemini.
 */
export async function generateSubtasksWithAI(title: string, description?: string): Promise<Subtask[]> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Clé API Gemini manquante. Configurez VITE_GEMINI_API_KEY ou ajoutez votre clé dans les Paramètres.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Tu es un assistant de gestion de projet. Génère entre 3 et 5 sous-tâches concrètes et concises en français pour la tâche suivante.
Réponds uniquement avec un tableau JSON de chaînes de caractères, sans markdown ni texte autour.
Titre : ${title}
Description : ${description || 'Aucune description'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  const text = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  const parsed = JSON.parse(text) as string[];
  if (!Array.isArray(parsed)) {
    throw new Error('Format de réponse IA invalide.');
  }

  return parsed
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .slice(0, 6)
    .map((item, idx) => ({
      id: `ai-sub-${Date.now()}-${idx}`,
      title: item.trim(),
      completed: false,
    }));
}

/**
 * Summarize a list of tasks on the current board using Gemini.
 */
export async function summarizeBoardWithAI(boardTitle: string, tasks: Task[]): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Clé API Gemini manquante. Configurez VITE_GEMINI_API_KEY ou ajoutez votre clé dans les Paramètres.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const taskLines = tasks
    .slice(0, 40)
    .map((t) => `- [${t.status}] (${t.priority || 'medium'}) ${t.title}${t.dueDate ? ` [échéance: ${t.dueDate}]` : ''}`)
    .join('\n');

  const prompt = `Résume l'état du tableau Kanban "${boardTitle}" en français (3 à 5 phrases maximum) et propose les 2 prochaines priorités concrètes.
Tâches :
${taskLines || 'Aucune tâche'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  return (response.text || 'Aucun résumé généré.').trim();
}
