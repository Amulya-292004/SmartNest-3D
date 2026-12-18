import { ReactNode, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Dna,
  LayoutDashboard,
  Menu,
  Moon,
  Sliders,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { useHomeStore } from '../../state/homeStore';
import { NavSectionId } from '../../types/smartHome';

export const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'command-center', label: 'Home Command Center', shortLabel: 'Command', icon: LayoutDashboard },
  { id: 'smart-home-3d', label: '3D Smart Home', shortLabel: '3D Home', icon: Box },
  { id: 'appliance-control', label: 'Appliance Control', shortLabel: 'Appliances', icon: Sliders },
  { id: 'energy-monitoring', label: 'Energy Monitoring', shortLabel: 'Energy', icon: Activity },
  { id: 'fuzzy-lab', label: 'Fuzzy Logic Laboratory', shortLabel: 'Fuzzy Lab', icon: Cpu },
  { id: 'genetic-studio', label: 'Genetic Algorithm Studio', shortLabel: 'GA Studio', icon: Dna },
  { id: 'solar-battery', label: 'Solar & Battery', shortLabel: 'Solar', icon: Sun },
  { id: 'challenge-mode', label: 'Challenge Mode', shortLabel: 'Challenges', icon: Trophy },
  { id: 'analytics', label: 'Analytics & Reports', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'learning-center', label: 'Learning Center', shortLabel: 'Learn', icon: BookOpen },
];

function BrandEmblem() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="sn-brand-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="9" fill="url(#sn-brand-grad)" />
      <path
        d="M8.5 16.2 L16 9.8 L23.5 16.2 V22.4 C23.5 23 23 23.5 22.4 23.5 H9.6 C9 23.5 8.5 23 8.5 22.4 Z"
        fill="#FFFFFF"
        fillOpacity="0.94"
      />
      <path
        d="M16.5 13.5 L13.8 18 H16.3 L15.5 21.5 L18.6 16.8 H16.1 Z"
        fill="#0D9488"
      />
    </svg>
  );
}

export function SidebarLayout({ children }: { children: ReactNode }) {
  const {
    activeSection,
    sidebarCollapsed,
    theme,
    setActiveSection,
    toggleSidebar,
    toggleTheme,
    activeMissionLevel,
    toastMessage,
    clearToast,
  } = useHomeStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => clearToast(), 5200);
    return () => window.clearTimeout(timer);
  }, [toastMessage, clearToast]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const isDark = theme === 'dark';

  return (
    <div className="relative flex h-screen w-full overflow-hidden pastel-canvas-bg text-slate-800 dark:text-slate-100">
      {/* Ambient floating pastel architectural orbs behind workspace */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-soft-float absolute -top-24 left-[18%] h-80 w-80 rounded-full bg-teal-200/35 dark:bg-teal-500/12 blur-3xl" />
        <div className="animate-soft-float-alt absolute top-[22%] right-[-4%] h-96 w-96 rounded-full bg-violet-200/40 dark:bg-violet-500/14 blur-3xl" />
        <div className="animate-soft-float absolute bottom-[-10%] left-[42%] h-72 w-72 rounded-full bg-amber-200/35 dark:bg-sky-500/12 blur-3xl" />
      </div>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`relative z-20 hidden md:flex flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/88 dark:bg-[#0F172A]/90 shadow-[4px_0_24px_-16px_rgba(15,23,42,0.12)] dark:shadow-[4px_0_28px_-12px_rgba(2,6,23,0.7)] transition-[width] duration-250 ease-out ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[258px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/75 dark:border-slate-800/80 px-3.5">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setActiveSection('command-center')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap cursor-pointer group"
            >
              <BrandEmblem />
              <div className="leading-tight">
                <div className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  SmartNest <span className="text-teal-600 dark:text-teal-400">3D</span>
                </div>
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Soft Computing Studio
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveSection('command-center')}
              aria-label="SmartNest 3D Home"
              className="mx-auto cursor-pointer"
            >
              <BrandEmblem />
            </button>
          )}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Collapse navigation"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 hover:border-teal-300 dark:hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center pt-2.5">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand navigation"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-300 hover:border-teal-300 dark:hover:border-teal-500/60 hover:bg-teal-50 dark:hover:bg-teal-950/60 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => setActiveSection(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-teal-900 dark:text-teal-200'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-teal-200/90 dark:border-teal-500/35 bg-gradient-to-r from-teal-50 via-emerald-50/70 to-sky-50/60 dark:from-teal-500/20 dark:via-emerald-500/12 dark:to-violet-500/15 shadow-[0_4px_14px_-6px_rgba(13,148,136,0.28)]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 ${
                    isActive ? 'text-teal-600 dark:text-teal-300 scale-105' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                {!sidebarCollapsed && (
                  <span className="relative z-10 truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-slate-200/75 dark:border-slate-800/80 px-4 py-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-900/40">
            Simulated browser Soft Computing model · Mamdani Fuzzy + Genetic Algorithm
          </div>
        )}
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setMobileOpen(false)}
          />
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 flex w-72 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl"
          >
            <div className="flex h-15 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
              <div className="flex items-center gap-2">
                <BrandEmblem />
                <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                  SmartNest <span className="text-teal-600 dark:text-teal-400">3D</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border border-teal-200 dark:border-teal-500/35 bg-teal-50 dark:bg-teal-500/20 text-teal-900 dark:text-teal-200'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-teal-600 dark:text-teal-300' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </motion.aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
        {/* Clean Single-Row Top Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0F172A]/88 px-4 lg:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200/70 dark:border-teal-500/30 text-teal-600 dark:text-teal-300">
                <activeNav.icon className="h-4 w-4" />
              </div>
              <h1 className="truncate font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeMissionLevel !== null && (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setActiveSection('challenge-mode')}
                className="flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Level {activeMissionLevel} Active
              </motion.button>
            )}

            {/* Animated Light / Dark Mode Switcher */}
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Pastel Mode' : 'Switch to Dark Twilight Mode'}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-300 dark:hover:border-teal-500/50 hover:bg-teal-50/70 dark:hover:bg-slate-700/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <motion.span
                key={theme}
                initial={{ rotate: -65, scale: 0.6, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className="flex items-center justify-center"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-violet-600" />
                )}
              </motion.span>
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setActiveSection('smart-home-3d')}
              className="rounded-xl bg-teal-600 dark:bg-teal-500 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-teal-700 dark:hover:bg-teal-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Open 3D House
            </motion.button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="relative flex-1 overflow-y-auto p-4 lg:p-7">
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="mx-auto mb-5 flex max-w-[1440px] items-center justify-between gap-3 rounded-2xl border border-teal-200 dark:border-teal-500/35 bg-teal-50/95 dark:bg-teal-950/90 px-4 py-3 text-xs sm:text-sm font-medium text-teal-900 dark:text-teal-100 shadow-sm"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={clearToast}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
