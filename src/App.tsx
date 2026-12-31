import { useEffect, useState } from 'react';
import type { AppView, ThemeMode } from './types/studio';
import type { InstrumentId } from './types/instruments';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { Studio } from './pages/Studio';
import { InstrumentsPage } from './pages/InstrumentsPage';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('symphony-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });

  const [slot1Instrument, setSlot1Instrument] = useState<InstrumentId>('acoustic-piano');
  const [slot2Instrument, setSlot2Instrument] = useState<InstrumentId>('acoustic-guitar');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isStudioSessionActive, setIsStudioSessionActive] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('symphony-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleLaunchWithInstrument = (id: InstrumentId, slot: 'slot-1' | 'slot-2' = 'slot-1') => {
    if (slot === 'slot-1') {
      setSlot1Instrument(id);
    } else {
      setSlot2Instrument(id);
    }
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenSettings={() => {
          setActiveView('studio');
          setSettingsOpen(true);
        }}
        isStudioSessionActive={isStudioSessionActive}
      />

      {activeView === 'home' && (
        <Home
          onNavigate={handleNavigate}
          onLaunchWithInstrument={(id) => handleLaunchWithInstrument(id, 'slot-1')}
        />
      )}

      {activeView === 'instruments' && (
        <InstrumentsPage onLaunchWithInstrument={handleLaunchWithInstrument} />
      )}

      {activeView === 'studio' && (
        <Studio
          slot1Instrument={slot1Instrument}
          slot2Instrument={slot2Instrument}
          onChangeSlot1Instrument={setSlot1Instrument}
          onChangeSlot2Instrument={setSlot2Instrument}
          settingsOpen={settingsOpen}
          onOpenSettings={() => setSettingsOpen(true)}
          onCloseSettings={() => setSettingsOpen(false)}
          onSessionStateChange={setIsStudioSessionActive}
        />
      )}
    </div>
  );
}
