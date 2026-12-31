import { Moon, Sun } from 'lucide-react';
import type { AppView, ThemeMode } from '../types/studio';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings?: () => void;
  isStudioSessionActive?: boolean;
}

export function Navbar({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenSettings,
  isStudioSessionActive,
}: NavbarProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'instruments', label: 'Instruments' },
  ];

  return (
    <header
      className="sticky top-0 z-40 w-full border-b transition-colors duration-200"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg) 92%, transparent)',
        borderColor: 'var(--border-subtle)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 md:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group flex items-center gap-2.5 text-left"
          aria-label="Symphony home"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.2" opacity="0.3" />
            <path
              d="M5 13.5C7.8 9.5 10.2 15.5 12 10.5C13.8 5.5 16.2 14.5 19 10.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-[1.2rem] leading-none tracking-tight">Symphony</span>
          {isStudioSessionActive && (
            <span
              className="ml-1 hidden items-center gap-1.5 border px-2 py-0.5 sm:inline-flex"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--active-olive)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--active-olive)' }}
              />
              <span className="micro-label !text-[10px]" style={{ color: 'var(--active-olive)' }}>
                Live
              </span>
            </span>
          )}
        </button>

        {/* Primary nav */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative py-1 text-[0.875rem] transition-colors"
                style={{
                  color: active ? 'var(--text)' : 'var(--text-muted)',
                  fontWeight: active ? 500 : 400,
                }}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[1px]"
                    style={{ backgroundColor: 'var(--text)' }}
                  />
                )}
              </button>
            );
          })}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="py-1 text-[0.875rem] transition-colors hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
            >
              Sound settings
            </button>
          )}
        </nav>

        {/* Right utilities */}
        <div className="flex items-center gap-2.5">
          {activeView !== 'studio' && (
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="btn-primary hidden px-3.5 py-1.5 text-[0.8125rem] font-medium sm:inline-flex"
            >
              Enter studio
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-8 w-8 items-center justify-center border transition-colors hover:opacity-80"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--surface)',
            }}
            aria-label={theme === 'light' ? 'Switch to dark studio mode' : 'Switch to light warm mode'}
            title={theme === 'light' ? 'Dark studio mode' : 'Warm ivory mode'}
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" strokeWidth={1.6} /> : <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />}
          </button>
        </div>
      </div>

      {/* Compact mobile sub-nav */}
      <div
        className="flex items-center justify-center gap-6 border-t px-4 py-2 md:hidden"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="text-[0.8125rem]"
            style={{
              color: activeView === item.id ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: activeView === item.id ? 500 : 400,
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
