import React, { useState, useEffect } from 'react';
import { TaskProvider, useTaskContext } from './context/TaskContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { KanbanBoard } from './components/KanbanBoard';
import { TaskDetailModal } from './components/TaskDetailModal';
import { NewTaskModal } from './components/NewTaskModal';
import { DocumentManagerModal } from './components/DocumentManagerModal';
import { ImageLightboxModal } from './components/ImageLightboxModal';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { AboutModal } from './components/AboutModal';
import { SettingsModal } from './components/SettingsModal';
import { TeamModal } from './components/TeamModal';
import { StartHomeScreen } from './components/StartHomeScreen';
import { UpdateNotification } from './components/UpdateNotification';
import { ListView } from './components/ListView';
import { CalendarView } from './components/CalendarView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { Task, TaskStatus } from './types/task';
import { 
  CloudCheck, 
  RotateCw, 
  HardDrive, 
  CheckCircle2, 
  Plus,
  Sparkles,
  Home,
  CloudOff,
  LayoutGrid,
  List,
  CalendarDays
} from 'lucide-react';

const MainAppContent: React.FC = () => {
  const { 
    tasks, 
    activeBoard, 
    syncStatus, 
    isQuotaExceeded,
    dismissQuotaNotice,
    saveCurrentDocument,
    user 
  } = useTaskContext();

  const { preferences, effectiveTheme, accentColorHex, isLiquidGlass } = useSettings();
  const isLight = effectiveTheme === 'light';

  // Sidebar toggle state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // View state: Start Home Screen (Word-style template & recent picker) vs Workspace Kanban
  const [showHomeScreen, setShowHomeScreen] = useState(true);

  // Modals state
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [newTaskInitialStatus, setNewTaskInitialStatus] = useState<TaskStatus>('todo');
  const [isDocManagerOpen, setIsDocManagerOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamModalMode, setTeamModalMode] = useState<'create' | 'join' | 'manage'>('create');
  const [teamModalTargetCode, setTeamModalTargetCode] = useState<string | undefined>(undefined);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'calendar'>('kanban');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Due-date reminder notifications (< 7 days, not done/abandoned)
  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const inSevenDays = new Date(today);
    inSevenDays.setDate(today.getDate() + 7);

    const upcoming = tasks.filter((t) => {
      if (!t.dueDate || t.status === 'done' || t.status === 'abandoned') return false;
      const due = new Date(`${t.dueDate}T00:00:00`);
      return due <= inSevenDays;
    });

    if (upcoming.length === 0 || typeof Notification === 'undefined') return;

    const notify = () => {
      const key = `taskflow_due_notified_${today.toISOString().slice(0, 10)}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
      const first = upcoming[0];
      const body = upcoming.length === 1
        ? `« ${first.title} » arrive à échéance le ${first.dueDate}.`
        : `${upcoming.length} tâches arrivent à échéance dans moins d'une semaine (ex: ${first.title}).`;
      new Notification('TaskFlow — Échéance proche', { body });
    };

    if (Notification.permission === 'granted') {
      notify();
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') notify();
      });
    }
  }, [tasks]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setNewTaskInitialStatus('todo');
        setIsNewTaskModalOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsDocManagerOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setShowHomeScreen(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCurrentDocument();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setSelectedTask(null);
        setIsNewTaskModalOpen(false);
        setIsDocManagerOpen(false);
        setIsAuthModalOpen(false);
        setIsAboutModalOpen(false);
        setIsSettingsModalOpen(false);
        setLightboxImage(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveCurrentDocument]);

  const handleOpenNewTaskForStatus = (status: TaskStatus) => {
    setNewTaskInitialStatus(status);
    setIsNewTaskModalOpen(true);
  };

  const handleOpenTeamModal = (mode: 'create' | 'join' | 'manage' = 'create', code?: string) => {
    setTeamModalMode(mode);
    setTeamModalTargetCode(code);
    setIsTeamModalOpen(true);
  };

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;

  // Background style based on preferences & effectiveTheme
  const bgClass = isLiquidGlass
    ? 'bg-[#050814] text-[#f5f5f7]'
    : isLight 
    ? 'bg-[#f8f9fa] text-slate-800' 
    : preferences.surfaceTheme === 'eclipse-dark'
    ? 'bg-[#0c0e15] text-[#e3e3e3]'
    : 'bg-[#131314] text-[#e3e3e3]';

  const renderQuotaBanner = () => {
    if (!isQuotaExceeded) return null;
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[92%] bg-amber-500/15 border border-amber-500/35 backdrop-blur-md text-amber-200 px-4 py-2.5 rounded-xl shadow-2xl flex items-center justify-between text-xs animate-in fade-in slide-in-from-top-2">
        <div className="flex items-center space-x-2.5 mr-2">
          <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <span className="font-semibold text-amber-300">Quota Cloud quotidien atteint :</span>
            <span className="ml-1 text-slate-300">Vos modifications restent enregistrées localement sur votre appareil. La synchronisation Cloud reprendra dès demain.</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <a
            href="https://console.firebase.google.com/project/loyal-science-0szp9/firestore/databases/ai-studio-taskflowwindowsg-5b59f665-55a2-4942-a446-adbc118af071/data?openUpgradeDialog=true"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-white font-medium transition-colors"
          >
            Gérer
          </a>
          <button
            onClick={dismissQuotaNotice}
            className="p-1 hover:bg-white/10 rounded cursor-pointer text-slate-400 hover:text-white"
            title="Fermer"
          >
            ✕
          </button>
        </div>
      </div>
    );
  };

  if (showHomeScreen) {
    return (
      <div className={`h-screen w-screen overflow-hidden ${bgClass}`}>
        {renderQuotaBanner()}
        <StartHomeScreen
          onOpenWorkspace={() => setShowHomeScreen(false)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
        />
        {isSettingsModalOpen && (
          <SettingsModal
            onClose={() => setIsSettingsModalOpen(false)}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
          />
        )}
        {isAuthModalOpen && (
          <GoogleAuthModal
            onClose={() => setIsAuthModalOpen(false)}
          />
        )}
        <UpdateNotification />
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-screen ${bgClass} overflow-hidden font-sans select-none relative transition-colors`}>
      {renderQuotaBanner()}
      {/* Mobile Sidebar Overlay Backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-xs z-20 animate-in fade-in"
        />
      )}

      {/* 1. Left Sidebar: Google Navigation Drawer */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenNewDocModal={() => setIsDocManagerOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onOpenTeamModal={handleOpenTeamModal}
        onOpenHomeScreen={() => setShowHomeScreen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0 relative">
        {/* 2. Top Header: Google App Bar with Search Pill and Services */}
        <TopHeader
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          onOpenNewTaskModal={() => {
            setNewTaskInitialStatus('todo');
            setIsNewTaskModalOpen(true);
          }}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenAboutModal={() => setIsAboutModalOpen(true)}
          onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
          onOpenTeamModal={() => handleOpenTeamModal('manage')}
          onOpenHomeScreen={() => setShowHomeScreen(true)}
        />

        {/* 3. Main Workspace View (Kanban, List, or Calendar) */}
        {viewMode === 'kanban' && (
          <KanbanBoard
            onOpenTaskDetails={(task) => setSelectedTask(task)}
            onOpenNewTaskModalForStatus={handleOpenNewTaskForStatus}
          />
        )}
        {viewMode === 'list' && (
          <ListView onOpenTaskDetails={(task) => setSelectedTask(task)} />
        )}
        {viewMode === 'calendar' && (
          <CalendarView onOpenTaskDetails={(task) => setSelectedTask(task)} />
        )}

        {/* 4. Minimal Bottom Status Bar — Apple Translucent Bar */}
        <footer className={`h-8 border-t px-4 flex items-center justify-between text-[11px] select-none shrink-0 transition-colors backdrop-blur-xl ${
          isLiquidGlass
            ? 'bg-[#090e1d]/70 border-white/15 text-slate-300'
            : isLight 
            ? 'bg-white/80 border-black/10 text-slate-600' 
            : 'bg-[#1c1c1e]/80 border-white/10 text-slate-300'
        }`}>
          <div className="flex items-center space-x-3 truncate">
            <span className={`flex items-center space-x-1.5 ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
              <span 
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: activeBoard?.color || '#007AFF' }}
              />
              <span className="font-semibold truncate">{activeBoard?.title || 'Espace actif'}</span>
            </span>
            <span className="opacity-30">|</span>
            <div className="flex items-center space-x-1 bg-black/15 rounded-md p-0.5">
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-1.5 py-0.5 rounded flex items-center space-x-1 ${viewMode === 'kanban' ? 'bg-blue-500/30 text-blue-300' : 'opacity-70 hover:opacity-100'}`}
                title="Vue Kanban"
              >
                <LayoutGrid className="w-3 h-3" />
                <span>Kanban</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-1.5 py-0.5 rounded flex items-center space-x-1 ${viewMode === 'list' ? 'bg-blue-500/30 text-blue-300' : 'opacity-70 hover:opacity-100'}`}
                title="Vue Liste"
              >
                <List className="w-3 h-3" />
                <span>Liste</span>
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-1.5 py-0.5 rounded flex items-center space-x-1 ${viewMode === 'calendar' ? 'bg-blue-500/30 text-blue-300' : 'opacity-70 hover:opacity-100'}`}
                title="Vue Calendrier"
              >
                <CalendarDays className="w-3 h-3" />
                <span>Calendrier</span>
              </button>
            </div>
            <span className="opacity-30">|</span>
            <span className="font-mono">{tasks.length} tâche{tasks.length > 1 ? 's' : ''} (∞)</span>
            <span className="opacity-30 hidden sm:inline">|</span>
            <span className="hidden sm:inline text-[#FF9500] font-medium">{todoCount} à faire</span>
            <span className="hidden sm:inline text-[#007AFF] font-medium">{inProgressCount} en cours</span>
            <span className="hidden sm:inline text-[#34C759] font-medium">{doneCount} terminée{doneCount > 1 ? 's' : ''}</span>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={() => setShowHomeScreen(true)}
              className="hover:text-[#007AFF] transition-colors cursor-pointer hidden sm:inline-flex items-center space-x-1 font-medium"
              title="Ouvrir la page d'accueil & modèles (Ctrl+H)"
            >
              <Home className="w-3 h-3 text-[#007AFF]" />
              <span>Accueil & Modèles</span>
            </button>
            <span className="opacity-30 hidden sm:inline">|</span>
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="hover:text-[#007AFF] transition-colors cursor-pointer flex items-center space-x-1 font-medium"
              title="Paramètres de l'application"
            >
              <RotateCw className="w-3 h-3 text-[#007AFF]" />
              <span>Paramètres</span>
            </button>
            <span className="opacity-30">|</span>
            <button
              onClick={() => setIsAboutModalOpen(true)}
              className="hover:text-[#007AFF] transition-colors cursor-pointer font-medium"
            >
              Raccourcis
            </button>
          </div>
        </footer>

        {/* Apple Capsule Action Button */}
        <button
          onClick={() => {
            setNewTaskInitialStatus('todo');
            setIsNewTaskModalOpen(true);
          }}
          className="absolute right-6 bottom-11 z-20 flex items-center space-x-2 px-5 py-3 rounded-full font-semibold text-white bg-[#007AFF] hover:bg-[#0062cc] shadow-2xl shadow-[#007AFF]/40 apple-btn-active transition-all cursor-pointer"
          title="Créer une nouvelle tâche (Ctrl+T)"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span className="text-xs tracking-tight">Nouvelle Tâche</span>
        </button>
      </div>

      {/* Modals */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onOpenLightbox={(img) => setLightboxImage(img)}
        />
      )}

      {isNewTaskModalOpen && (
        <NewTaskModal
          initialStatus={newTaskInitialStatus}
          onClose={() => setIsNewTaskModalOpen(false)}
        />
      )}

      {isDocManagerOpen && (
        <DocumentManagerModal
          onClose={() => setIsDocManagerOpen(false)}
        />
      )}

      {isTeamModalOpen && (
        <TeamModal
          initialMode={teamModalMode}
          targetSessionCode={teamModalTargetCode}
          onClose={() => setIsTeamModalOpen(false)}
        />
      )}

      {isAuthModalOpen && (
        <GoogleAuthModal
          onClose={() => setIsAuthModalOpen(false)}
        />
      )}

      {lightboxImage && (
        <ImageLightboxModal
          imageUrl={lightboxImage}
          onClose={() => setLightboxImage(null)}
        />
      )}

      {isSettingsModalOpen && (
        <SettingsModal
          onClose={() => setIsSettingsModalOpen(false)}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
        />
      )}

      {isAboutModalOpen && (
        <AboutModal
          onClose={() => setIsAboutModalOpen(false)}
        />
      )}

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTask={(task) => setSelectedTask(task)}
      />

      {/* GitHub Auto-Update Notification Banner (Electron Desktop) */}
      <UpdateNotification />
    </div>
  );
};

export default function App() {
  return (
    <SettingsProvider>
      <TaskProvider>
        <MainAppContent />
      </TaskProvider>
    </SettingsProvider>
  );
}
