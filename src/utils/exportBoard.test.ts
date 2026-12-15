import { describe, it, expect } from 'vitest';
import { boardToMarkdown, tasksToCsv } from './exportBoard';
import { BoardDocument, Task } from '../types/task';

const mockBoard: BoardDocument = {
  id: 'b1',
  title: 'Sprint 1',
  description: 'Objectifs du sprint',
  ownerId: 'u1',
};

const mockTasks: Task[] = [
  {
    id: 't1',
    title: 'Configurer CI',
    status: 'done',
    priority: 'high',
    dueDate: '2026-12-20',
    tags: ['DevOps'],
    boardId: 'b1',
    ownerId: 'u1',
  },
  {
    id: 't2',
    title: 'Créer "tests" unitaires',
    status: 'todo',
    priority: 'medium',
    boardId: 'b1',
    ownerId: 'u1',
  },
];

describe('exportBoard', () => {
  it('formats board and tasks as Markdown', () => {
    const md = boardToMarkdown(mockBoard, mockTasks);
    expect(md).toContain('# Sprint 1');
    expect(md).toContain('- [x] **Configurer CI** [high] — Échéance: 2026-12-20');
    expect(md).toContain('- [ ] **Créer "tests" unitaires** [medium]');
  });

  it('escapes quotes and formats tasks as CSV', () => {
    const csv = tasksToCsv(mockTasks);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('ID,Titre,Statut');
    expect(lines[2]).toContain('"Créer ""tests"" unitaires"');
  });
});
