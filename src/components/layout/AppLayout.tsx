import React, { useEffect, useState } from 'react';
import { Award, Check, Plus, CheckSquare, Clock, Repeat } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useResponsive } from '../../hooks/useResponsive';
import { useInsightsStore } from '../../stores/insightsStore';
import { useFocusStore } from '../../stores/focusStore';
import { useRoutineStore } from '../../stores/routineStore';
import { useHabitStore } from '../../stores/habitStore';
import { Modal } from '../common/Modal';
import { Header } from './Header';
import { BottomNavBar } from './BottomNavBar';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const { isMobile } = useResponsive();
  const { xpNotification, dismissXPNotification, loadInsights } = useInsightsStore();
  const [showActionSheet, setShowActionSheet] = useState(false);

  const activeSession = useFocusStore((state) => state.activeSession);
  const incrementDistractionCount = useFocusStore((state) => state.incrementDistractionCount);

  const activeHabitPrompt = useRoutineStore((state) => state.activeHabitPrompt);
  const setActiveHabitPrompt = useRoutineStore((state) => state.setActiveHabitPrompt);
  const toggleHabit = useHabitStore((state) => state.toggleHabit);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && activeSession && activeSession.status === 'active') {
        incrementDistractionCount();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeSession, incrementDistractionCount]);

  useEffect(() => {
    if (xpNotification?.show) {
      const timer = setTimeout(() => {
        dismissXPNotification();
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [xpNotification, dismissXPNotification]);

  const handleCompleteStackedHabit = async () => {
    if (activeHabitPrompt) {
      await toggleHabit(activeHabitPrompt.habitId);
      setActiveHabitPrompt(null);
    }
  };

  return (
    <div 
      className="app-layout" 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        minHeight: '100vh',
        background: 'transparent',
        color: 'var(--text-primary)',
      }}
    >
      {/* Unified Top Header Bar */}
      <Header />
      
      {/* Content wrapper */}
      <main 
        className="app-main" 
        style={{
          marginLeft: 0,
          flex: 1,
          width: '100%',
          paddingBottom: isMobile ? '24px' : '48px',
        }}
      >
        {children}
        
        {/* Floating XP/Level Up Notification Toast */}
        {xpNotification?.show && (
          <div 
            style={{
              position: 'fixed',
              top: '80px', // offset down past header
              right: '24px',
              zIndex: 9999,
              background: 'var(--bg-elevated)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '16px 20px',
              boxShadow: 'var(--shadow-lg)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              maxWidth: '350px',
              animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          >
            <div style={{
              background: 'var(--gradient-hero)',
              borderRadius: '10px',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}>
              <Award size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Progresso Routining
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                {xpNotification.message}
              </div>
            </div>
          </div>
        )}

        {/* Habit Stacking Completion Modal */}
        {activeHabitPrompt && (
          <Modal
            isOpen={!!activeHabitPrompt}
            onClose={() => setActiveHabitPrompt(null)}
            title="Hábito Empilhado!"
            footer={
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', width: '100%' }}>
                <button
                  className="btn btn--secondary"
                  onClick={() => setActiveHabitPrompt(null)}
                >
                  Pular
                </button>
                <button
                  className="btn btn--primary"
                  onClick={handleCompleteStackedHabit}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Check size={16} />
                  Sim, marcar como feito
                </button>
              </div>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', color: 'var(--text-primary)' }}>
              <p>
                Você concluiu o bloco <strong>{activeHabitPrompt.blockTitle}</strong>! Que tal completar o hábito empilhado <strong>{activeHabitPrompt.habitTitle}</strong> agora para manter seu ritmo?
              </p>
            </div>
          </Modal>
        )}
      </main>

      {/* Floating Plus Action Button */}
      <button
        onClick={() => setShowActionSheet(true)}
        style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          background: 'var(--accent-primary)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'none',
          boxShadow: 'var(--shadow-md)',
          cursor: 'pointer',
          zIndex: 1001,
          transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        }}
        className="hover-scale"
        title="Criar novo item"
      >
        <Plus size={24} />
      </button>

      {/* Bottom Action Sheet for creation options */}
      {showActionSheet && (
        <div 
          onClick={() => setShowActionSheet(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            zIndex: 1002,
            display: 'flex',
            alignItems: 'flex-end',
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              background: 'var(--bg-elevated)',
              borderTop: '1px solid var(--border)',
              borderTopLeftRadius: '24px',
              borderTopRightRadius: '24px',
              padding: '24px 20px calc(24px + env(safe-area-inset-bottom, 0px)) 20px',
              boxShadow: 'var(--shadow-lg)',
              animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              O que você deseja criar?
            </div>
            
            <button 
              onClick={() => { setShowActionSheet(false); navigate('/routine?create=true'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                width: '100%',
                padding: '14px 16px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              className="hover-bg"
            >
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'var(--accent-primary-glow)', color: 'var(--accent-primary-light)' }}>
                <Clock size={20} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>Bloco de Rotina</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Planeje um momento do seu dia</div>
              </div>
            </button>

            <button 
              onClick={() => { setShowActionSheet(false); navigate('/tasks?create=true'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                width: '100%',
                padding: '14px 16px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              className="hover-bg"
            >
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'rgba(231, 111, 81, 0.1)', color: '#e76f51' }}>
                <CheckSquare size={20} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>Nova Tarefa</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Adicione algo à sua caixa de entrada</div>
              </div>
            </button>

            <button 
              onClick={() => { setShowActionSheet(false); navigate('/habits?create=true'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                width: '100%',
                padding: '14px 16px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              className="hover-bg"
            >
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'rgba(125, 184, 142, 0.1)', color: '#7db88e' }}>
                <Repeat size={20} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>Novo Hábito</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Crie um novo comportamento diário</div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Global Bottom Navigation Bar */}
      <BottomNavBar />

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
export default AppLayout;
