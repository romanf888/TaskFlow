import React, { useState, useMemo } from 'react';
import { Search, X, FolderKanban, CheckCircle2 } from 'lucide-react';
import { Task } from '../types/task';
import { useTaskContext } from '../context/TaskContext';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTask: (task: Task) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectTask,
}) => {
  const { boards, setActiveBoardId, tasks } = useTaskContext();
  const [query, setQuery] = useState('');

  const filteredBoards = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return boards.slice(0, 5);
    return boards.filter((b) => b.title.toLowerCase().includes(q)).slice(0, 6);
  }, [boards, query]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tasks.slice(0, 6);
    return tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [tasks, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#181c28] border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 py-3 border-b border-white/10 gap-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une tâche ou un document... (Ctrl+K)"
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3 text-xs">
          {filteredTasks.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Tâches
              </div>
              {filteredTasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onSelectTask(t);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10 text-left text-slate-200"
                >
                  <span className="flex items-center space-x-2 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">{t.title}</span>
                  </span>
                  <span className="text-[10px] text-slate-400 ml-2 shrink-0">{t.status}</span>
                </button>
              ))}
            </div>
          )}

          {filteredBoards.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Documents
              </div>
              {filteredBoards.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setActiveBoardId(b.id);
                    onClose();
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-white/10 text-left text-slate-200"
                >
                  <FolderKanban className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{b.title}</span>
                </button>
              ))}
            </div>
          )}

          {filteredTasks.length === 0 && filteredBoards.length === 0 && (
            <div className="py-6 text-center text-slate-500">Aucun résultat</div>
          )}
        </div>
      </div>
    </div>
  );
};
