import React, { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { AppRouter } from './Router';
import { seedDatabase } from './database/seeds';
import { useSettingsStore } from './stores/settingsStore';
import { OnboardingPage } from './pages/OnboardingPage';

export default function App() {
  const [ready, setReady] = useState(false);
  const { settings, loadSettings } = useSettingsStore();

  useEffect(() => {
    const init = async () => {
      await seedDatabase();
      await loadSettings();
      setReady(true);
    };
    init();
  }, [loadSettings]);

  useEffect(() => {
    if (ready) {
      document.documentElement.setAttribute('data-theme', settings.theme || 'dark');
    }
  }, [settings.theme, ready]);

  if (!ready) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          background: 'var(--bg-primary, #1C1C1E)',
          color: 'var(--text-primary, #FFFFFF)',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            overflow: 'hidden',
            margin: '0 auto 16px auto',
            border: '2px solid var(--border-light)',
            background: 'var(--bg-secondary, #2C2C2E)',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <img 
              src="/logo.png" 
              alt="Routining Logo" 
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 600 }}>Routining</div>
          <div style={{ fontSize: '0.85rem', color: '#8b8ba3', marginTop: '8px' }}>
            Carregando...
          </div>
        </div>
      </div>
    );
  }

  // Se o onboarding não foi concluído, exibe a página de onboarding em tela cheia
  if (settings.hasCompletedOnboarding === false) {
    return (
      <BrowserRouter>
        <OnboardingPage />
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <AppLayout>
        <AppRouter />
      </AppLayout>
      {/* SVG Filters for hand-drawn / wabi-sabi organic edges */}
      <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}>
        <defs>
          <filter id="wabi-sabi-border" x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
    </BrowserRouter>
  );
}
