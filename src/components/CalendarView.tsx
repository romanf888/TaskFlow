import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Task } from '../types/task';
import { useTaskContext } from '../context/TaskContext';
import { useSettings } from '../context/SettingsContext';

interface CalendarViewProps {
  onOpenTaskDetails: (task: Task) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ onOpenTaskDetails }) => {
  const { tasks } = useTaskContext();
  const { effectiveTheme } = useSettings();
  const isLight = effectiveTheme === 'light';

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0=Sun
  const startOffset = (firstDayOfMonth + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  const tasksByDate = React.useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (t.dueDate) {
        if (!map[t.dueDate]) map[t.dueDate] = [];
        map[t.dueDate].push(t);
      }
    });
    return map;
  }, [tasks]);

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="flex-1 overflow-auto p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <CalendarIcon className="w-4 h-4 text-blue-400" />
          <h2 className={`text-sm font-semibold capitalize ${isLight ? 'text-slate-800' : 'text-slate-100'}`}>
            {monthLabel}
          </h2>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className={`p-1.5 rounded-lg border ${
              isLight ? 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className={`px-2.5 py-1 text-xs rounded-lg border ${
              isLight ? 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
            }`}
          >
            Aujourd'hui
          </button>
          <button
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className={`p-1.5 rounded-lg border ${
              isLight ? 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-slate-400">
        {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5 flex-1 min-h-[420px]">
        {cells.map((day, idx) => {
          if (!day) {
            return <div key={`empty-${idx}`} className="rounded-lg opacity-30" />;
          }
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const dayTasks = tasksByDate[iso] || [];
          return (
            <div
              key={iso}
              className={`rounded-lg border p-1.5 flex flex-col gap-1 overflow-y-auto ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#1b202e]/70 border-white/10'
              }`}
            >
              <span className={`text-[11px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {day}
              </span>
              {dayTasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onOpenTaskDetails(t)}
                  className={`text-left text-[10px] px-1.5 py-1 rounded truncate transition-colors ${
                    t.status === 'done'
                      ? 'bg-emerald-500/20 text-emerald-300 line-through'
                      : t.priority === 'urgent'
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-blue-500/20 text-blue-300'
                  }`}
                  title={t.title}
                >
                  {t.title}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
