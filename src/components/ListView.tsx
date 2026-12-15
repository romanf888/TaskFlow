import React from 'react';
import { Calendar, CheckSquare, User } from 'lucide-react';
import { Task, STATUS_COLUMNS } from '../types/task';
import { useTaskContext } from '../context/TaskContext';
import { useSettings } from '../context/SettingsContext';

interface ListViewProps {
  onOpenTaskDetails: (task: Task) => void;
}

export const ListView: React.FC<ListViewProps> = ({ onOpenTaskDetails }) => {
  const { tasks, moveTaskStatus, activeBoard, teamSessions } = useTaskContext();
  const { effectiveTheme } = useSettings();
  const isLight = effectiveTheme === 'light';

  const activeSession = activeBoard?.teamSessionCode
    ? teamSessions.find((s) => s.code === activeBoard.teamSessionCode)
    : undefined;

  const getAssigneeName = (assigneeId?: string) => {
    if (!assigneeId || !activeSession) return null;
    return activeSession.members.find((m) => m.id === assigneeId)?.name || null;
  };

  return (
    <div className="flex-1 overflow-auto p-4">
      <div
        className={`rounded-xl border overflow-hidden ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#1b202e]/80 border-white/10'
        }`}
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr
              className={`border-b ${
                isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <th className="py-2.5 px-3 font-medium">Titre</th>
              <th className="py-2.5 px-3 font-medium">Statut</th>
              <th className="py-2.5 px-3 font-medium">Priorité</th>
              <th className="py-2.5 px-3 font-medium">Échéance</th>
              <th className="py-2.5 px-3 font-medium">Assigné</th>
              <th className="py-2.5 px-3 font-medium">Sous-tâches</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500">
                  Aucune tâche à afficher.
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const assigneeName = getAssigneeName(task.assigneeId);
                const totalSub = task.subtasks?.length || 0;
                const doneSub = task.subtasks?.filter((s) => s.completed).length || 0;
                return (
                  <tr
                    key={task.id}
                    onClick={() => onOpenTaskDetails(task)}
                    className={`border-b cursor-pointer transition-colors ${
                      isLight
                        ? 'border-slate-100 hover:bg-slate-50 text-slate-800'
                        : 'border-white/5 hover:bg-white/5 text-slate-200'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-medium">{task.title}</td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={task.status}
                        onChange={(e) => moveTaskStatus(task.id, e.target.value as Task['status'])}
                        className={`rounded px-2 py-1 text-[11px] border focus:outline-none ${
                          isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-[#141722] border-white/10 text-slate-200'
                        }`}
                      >
                        {STATUS_COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 capitalize">{task.priority || 'medium'}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {task.dueDate ? (
                        <span className="inline-flex items-center space-x-1">
                          <Calendar className="w-3 h-3 opacity-70" />
                          <span>{task.dueDate}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {assigneeName ? (
                        <span className="inline-flex items-center space-x-1">
                          <User className="w-3 h-3 opacity-70" />
                          <span>{assigneeName}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {totalSub > 0 ? (
                        <span className="inline-flex items-center space-x-1">
                          <CheckSquare className="w-3 h-3 opacity-70" />
                          <span>{doneSub}/{totalSub}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
