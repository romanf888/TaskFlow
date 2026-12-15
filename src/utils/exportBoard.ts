import { Task, BoardDocument, STATUS_COLUMNS } from '../types/task';

/**
 * Convert a board and its tasks into a clean Markdown document.
 */
export function boardToMarkdown(board: BoardDocument, tasks: Task[]): string {
  const lines: string[] = [`# ${board.title}`, ''];
  if (board.description) {
    lines.push(board.description, '');
  }

  for (const col of STATUS_COLUMNS) {
    const colTasks = tasks.filter((t) => t.status === col.id);
    lines.push(`## ${col.label} (${colTasks.length})`, '');
    if (colTasks.length === 0) {
      lines.push('_Aucune tâche_', '');
      continue;
    }
    for (const t of colTasks) {
      const check = t.status === 'done' ? 'x' : ' ';
      const due = t.dueDate ? ` — Échéance: ${t.dueDate}` : '';
      const prio = t.priority ? ` [${t.priority}]` : '';
      lines.push(`- [${check}] **${t.title}**${prio}${due}`);
      if (t.description) {
        lines.push(`  - ${t.description.replace(/\n+/g, ' ')}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Convert a list of tasks into a CSV string.
 */
export function tasksToCsv(tasks: Task[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['ID', 'Titre', 'Statut', 'Priorité', 'Catégorie', 'Échéance', 'Tags'].join(',');
  const rows = tasks.map((t) =>
    [
      escape(t.id),
      escape(t.title),
      escape(t.status),
      escape(t.priority || 'medium'),
      escape(t.category || ''),
      escape(t.dueDate || ''),
      escape((t.tags || []).join(';')),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

/**
 * Trigger a browser file download for exported text content.
 */
export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
