import React, { useEffect, useState, useRef } from 'react';
import { useFocusStore } from '../stores/focusStore';
import { useRoutineStore } from '../stores/routineStore';
import { useTaskStore } from '../stores/taskStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useTimer } from '../hooks/useTimer';
import { formatSeconds } from '../utils/time';
import { FOCUS_TYPE_CONFIG, type FocusType } from '../types/focus';
import { Play, Pause, Square, RotateCcw, Flame, Link, Check, AlertCircle, Coffee, Brain, Zap, Compass, Palmtree, Target, History, Clock, Timer, Maximize2, Minimize2, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';

// Subcomponente individual para animar cada dígito do FlipClock
function FlipDigit({ digit }: { digit: string | number }) {
  const [currentVal, setCurrentVal] = useState(digit);
  const [prevVal, setPrevVal] = useState(digit);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (digit !== currentVal) {
      setPrevVal(currentVal);
      setIsFlipping(true);
      setCurrentVal(digit);

      const timer = setTimeout(() => {
        setIsFlipping(false);
        setPrevVal(digit);
      }, 450); // Deve bater com o tempo de transição definido no CSS (0.45s)
      return () => clearTimeout(timer);
    }
  }, [digit, currentVal]);

  return (
    <div className={`flip-digit-card ${isFlipping ? 'flipping' : ''}`}>
      <div className="notch-left" />
      <div className="notch-right" />

      {/* Metades de fundo estáticas */}
      <div className="digit-half top static">
        <div className="digit-num-wrapper">{currentVal}</div>
      </div>
      <div className="digit-half bottom static">
        <div className="digit-num-wrapper">{prevVal}</div>
      </div>

      {/* Metades em movimento (flipping) */}
      <div className="digit-half top flip-panel">
        <div className="digit-num-wrapper">{prevVal}</div>
      </div>
      <div className="digit-half bottom flip-panel">
        <div className="digit-num-wrapper">{currentVal}</div>
      </div>
    </div>
  );
}

// Lida com o agrupamento de dígitos e formatação de tempo
interface FlipClockProps {
  seconds: number;
  showHours?: boolean;
  isRunning?: boolean;
  isFullscreen?: boolean;
}

function FlipClock({ seconds, showHours = false, isRunning = true, isFullscreen = false }: FlipClockProps) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const hStr = String(hrs).padStart(2, '0');
  const mStr = String(mins).padStart(2, '0');
  const sStr = String(secs).padStart(2, '0');

  return (
    <div className={`flip-clock-container ${isFullscreen ? 'flip-clock-container--fullscreen' : ''}`}>
      {showHours && (
        <>
          <FlipDigit digit={hStr[0]} />
          <FlipDigit digit={hStr[1]} />
          <div className="flip-clock-colon">
            <div className={`colon-dot ${isRunning ? 'colon-dot--blinking' : ''}`} />
            <div className={`colon-dot ${isRunning ? 'colon-dot--blinking' : ''}`} />
          </div>
        </>
      )}
      <FlipDigit digit={mStr[0]} />
      <FlipDigit digit={mStr[1]} />
      <div className="flip-clock-colon">
        <div className={`colon-dot ${isRunning ? 'colon-dot--blinking' : ''}`} />
        <div className={`colon-dot ${isRunning ? 'colon-dot--blinking' : ''}`} />
      </div>
      <FlipDigit digit={sStr[0]} />
      <FlipDigit digit={sStr[1]} />
    </div>
  );
}

export function FocusPage() {
  const {
    sessions,
    activeSession,
    currentPhase,
    completedCycles,
    linkedTaskId,
    linkedBlockId,
    loadSessions,
    startSession,
    completeSession,
    cancelSession,
    updateSession,
    startPomodoroCycle,
    completePomodoroPhase,
    skipPomodoroPhase,
    resetPomodoroCycle,
  } = useFocusStore();

  const { blocks, loadBlocks } = useRoutineStore();
  const { tasks, loadTasks } = useTaskStore();
  const { settings, loadSettings } = useSettingsStore();

  // Estados dos Modos (Tabs)
  const [selectedTab, setSelectedTab] = useState<'pomodoro' | 'timer' | 'clock'>('pomodoro');
  const [customDuration, setCustomDuration] = useState<number>(25); // minutos customizados para o temporizador
  const [currentTimeSeconds, setCurrentTimeSeconds] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [mouseActive, setMouseActive] = useState<boolean>(true);
  
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');

  useEffect(() => {
    loadSessions();
    loadBlocks();
    loadTasks();
    loadSettings();
  }, [loadSessions, loadBlocks, loadTasks, loadSettings]);

  // Sincroniza a aba selecionada se uma sessão já estiver ativa
  useEffect(() => {
    if (activeSession) {
      if (
        activeSession.type === 'pomodoro' ||
        activeSession.type === 'short_break' ||
        activeSession.type === 'long_break'
      ) {
        setSelectedTab('pomodoro');
      } else {
        setSelectedTab('timer');
      }
    }
  }, [activeSession]);

  // Atualiza o relógio em tempo real quando no modo relógio
  useEffect(() => {
    if (selectedTab !== 'clock') return;

    const update = () => {
      const now = new Date();
      setCurrentTimeSeconds(
        now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
      );
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [selectedTab]);

  // Gerenciamento de tela cheia do HTML5
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Monitora ociosidade do mouse para ocultar os controles na tela cheia
  useEffect(() => {
    if (!isFullscreen) {
      setMouseActive(true);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;

    const handleMouseMove = () => {
      setMouseActive(true);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setMouseActive(false);
      }, 3000); // 3 segundos de ociosidade
    };

    window.addEventListener('mousemove', handleMouseMove);
    handleMouseMove(); // ativa inicialmente

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeoutId);
    };
  }, [isFullscreen]);

  // Atalho de Esc para segurança extra
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen().catch(() => {
        setIsFullscreen(false);
      });
    }
  };

  const getSelectedTypeDuration = () => {
    const plan = settings.focusPlan;
    if (currentPhase === 'short_break') {
      return (plan?.shortBreakMinutes || settings.pomodoroBreakMinutes || 5) * 60;
    }
    if (currentPhase === 'long_break') {
      return (plan?.longBreakMinutes || settings.pomodoroLongBreakMinutes || 15) * 60;
    }
    return (plan?.focusMinutesPerSession || settings.pomodoroWorkMinutes || 25) * 60;
  };

  const getTargetSeconds = () => {
    if (activeSession) {
      return activeSession.duration;
    }
    if (selectedTab === 'pomodoro') {
      return getSelectedTypeDuration();
    }
    if (selectedTab === 'timer') {
      return customDuration * 60;
    }
    return currentTimeSeconds;
  };

  const targetSeconds = getTargetSeconds();
  const timer = useTimer(targetSeconds);

  // Auto-complete ao zerar o timer
  useEffect(() => {
    if (activeSession && timer.elapsed >= targetSeconds && !timer.isRunning && !timer.isPaused) {
      if (currentPhase !== 'idle') {
        completePomodoroPhase(timer.elapsed);
      } else {
        completeSession(activeSession.id, timer.elapsed);
      }
      timer.reset();
    }
  }, [
    timer.elapsed,
    timer.isRunning,
    timer.isPaused,
    activeSession,
    targetSeconds,
    currentPhase,
    completePomodoroPhase,
    completeSession,
    timer,
  ]);

  // Início automático no Pomodoro
  useEffect(() => {
    if (activeSession && !timer.isRunning && !timer.isPaused && timer.elapsed === 0) {
      if (currentPhase !== 'idle') {
        timer.start();
      }
    }
  }, [activeSession?.id, currentPhase, timer, activeSession]);

  const handleStartStandalone = async () => {
    const duration = getSelectedTypeDuration();
    await startSession(
      'pomodoro',
      duration,
      'Foco Pomodoro',
      selectedTaskId || undefined,
      selectedBlockId || undefined
    );
    timer.start();
  };

  const handleStartTimerMode = async () => {
    const duration = customDuration * 60;
    const type = customDuration < 25 ? 'quick' : 'deep';
    await startSession(
      type,
      duration,
      'Foco Temporizado',
      selectedTaskId || undefined,
      selectedBlockId || undefined
    );
    timer.start();
  };

  const handleStartCycle = async () => {
    await startPomodoroCycle(selectedTaskId || undefined, selectedBlockId || undefined);
  };

  const handlePause = () => {
    if (timer.isPaused) {
      timer.resume();
      if (activeSession) updateSession(activeSession.id, { status: 'active' });
    } else {
      timer.pause();
      if (activeSession) updateSession(activeSession.id, { status: 'paused' });
    }
  };

  const handleStop = () => {
    if (activeSession) {
      if (currentPhase !== 'idle') {
        completePomodoroPhase(timer.elapsed);
      } else {
        completeSession(activeSession.id, timer.elapsed);
      }
    }
    timer.stop();
  };

  const handleCancel = () => {
    if (currentPhase !== 'idle') {
      resetPomodoroCycle();
    } else if (activeSession) {
      cancelSession(activeSession.id);
    }
    timer.reset();
  };

  const handleSkip = () => {
    skipPomodoroPhase();
    timer.reset();
  };

  // Tempo para exibição
  const getDisplaySeconds = () => {
    if (selectedTab === 'clock') {
      return currentTimeSeconds;
    }
    if (activeSession) {
      return Math.max(0, activeSession.duration - timer.elapsed);
    }
    if (selectedTab === 'pomodoro') {
      return getSelectedTypeDuration();
    }
    return customDuration * 60;
  };

  const displaySeconds = getDisplaySeconds();
  const recentSessions = sessions.filter((s) => s.status === 'completed').slice(0, 5);

  const totalMinutesToday = sessions
    .filter((s) => s.status === 'completed')
    .reduce((acc, s) => {
      const today = new Date().toDateString();
      const sessionDate = new Date(s.startedAt).toDateString();
      if (sessionDate === today) return acc + Math.round(s.elapsed / 60);
      return acc;
    }, 0);

  const sessionsBeforeLong = settings.pomodoroSessionsBeforeLongBreak || 4;

  const activeTask = tasks.find((t) => t.id === (activeSession?.linkedTaskId || linkedTaskId));
  const activeBlock = blocks.find((b) => b.id === (activeSession?.linkedBlockId || linkedBlockId));

  // Renderizador do overlay de tela cheia
  if (isFullscreen) {
    return (
      <div
        className={`fullscreen-clock-overlay ${!mouseActive ? 'fullscreen-cursor-none' : ''}`}
        onMouseMove={() => {
          setMouseActive(true);
        }}
      >
        {/* Breathing Aura */}
        {(selectedTab === 'clock' || timer.isRunning) && (
          <div className="focus-timer-aura focus-timer-aura--pomodoro" style={{ transform: 'scale(2.5)', opacity: 0.15 }} />
        )}

        <div className={`fullscreen-clock-title ${!mouseActive ? 'fullscreen-clock-title--hidden' : ''}`}>
          {selectedTab === 'clock'
            ? 'Relógio de Mesa'
            : activeSession
            ? `${activeSession.type === 'short_break' || activeSession.type === 'long_break' ? 'Intervalo' : 'Foco Ativo'}`
            : 'Temporizador'}
        </div>

        <FlipClock
          seconds={displaySeconds}
          showHours={selectedTab === 'clock' || displaySeconds >= 3600}
          isRunning={selectedTab === 'clock' || timer.isRunning}
          isFullscreen={true}
        />

        <div className={`fullscreen-controls-bar ${!mouseActive ? 'fullscreen-controls-bar--hidden' : ''}`}>
          {selectedTab !== 'clock' && activeSession && (
            <>
              <button
                onClick={handlePause}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: 'var(--accent-primary-glow)',
                  border: '1px solid var(--accent-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary-light)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {timer.isPaused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
              </button>
              <button
                onClick={handleStop}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: 'rgba(125, 184, 142, 0.1)',
                  border: '1px solid var(--accent-success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-success)',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                <Square size={14} fill="currentColor" />
              </button>
            </>
          )}
          <button
            onClick={handleToggleFullscreen}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            title="Sair da Tela Cheia"
          >
            <Minimize2 size={18} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1
          className="page-header__title"
          style={{
            fontSize: '2rem',
            background: 'var(--gradient-hero)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'inline-block',
          }}
        >
          Temporizador de Foco
        </h1>
        <p
          className="page-header__subtitle"
          style={{
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {totalMinutesToday > 0 ? (
            <>
              <Flame size={18} className="animate-flame" style={{ color: 'var(--accent-danger)' }} />
              <strong>{totalMinutesToday} minutos</strong> focados hoje! Continue assim.
            </>
          ) : (
            'Selecione um modo de foco e evite distrações.'
          )}
        </p>
      </div>

      <div className="focus-page">
        {/* Pomodoro Cycle Stage Banner */}
        {currentPhase !== 'idle' && (
          <Card
            variant="glass"
            style={{
              marginBottom: '32px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              border: '1px solid var(--accent-primary-glow)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.05)' }}>
                {currentPhase === 'focus' ? (
                  <Icon name="Flame" size={20} style={{ color: 'var(--accent-primary)' }} />
                ) : currentPhase === 'short_break' ? (
                  <Icon name="Coffee" size={20} style={{ color: 'var(--accent-success)' }} />
                ) : (
                  <Icon name="Compass" size={20} style={{ color: 'var(--accent-info)' }} />
                )}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {currentPhase === 'focus'
                    ? 'Ciclo Pomodoro: Foco Ativo'
                    : currentPhase === 'short_break'
                    ? 'Intervalo Curto'
                    : 'Intervalo Longo'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Pomodoro {completedCycles} de {sessionsBeforeLong} concluídos
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              {Array.from({ length: sessionsBeforeLong }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    background: i < completedCycles ? 'var(--gradient-hero)' : 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                  }}
                />
              ))}
            </div>
          </Card>
        )}

        {/* Selected Link Context */}
        {(activeTask || activeBlock) && (
          <div
            style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              marginBottom: '24px',
              flexWrap: 'wrap',
            }}
          >
            {activeBlock && (
              <Badge variant="active" dot>
                Rotina: {activeBlock.title}
              </Badge>
            )}
            {activeTask && (
              <Badge variant="info">
                Tarefa: {activeTask.title}
              </Badge>
            )}
          </div>
        )}

        {/* Tab selector (Only if no active session) */}
        {!activeSession && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '12px',
              marginBottom: '32px',
            }}
          >
            {[
              { id: 'pomodoro', label: 'Pomodoro', icon: Flame },
              { id: 'timer', label: 'Temporizador', icon: Timer },
              { id: 'clock', label: 'Relógio', icon: Clock },
            ].map((tab) => {
              const IconComponent = tab.icon;
              const isActive = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTab(tab.id as any)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 20px',
                    borderRadius: 'var(--radius-md)',
                    background: isActive ? 'var(--accent-primary-glow)' : 'var(--bg-surface)',
                    border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border)'}`,
                    color: isActive ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                    fontWeight: 600,
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <IconComponent size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Custom duration select for TIMER tab */}
        {!activeSession && selectedTab === 'timer' && (
          <Card
            variant="glass"
            style={{
              maxWidth: '480px',
              margin: '0 auto 32px auto',
              padding: '24px',
              textAlign: 'center',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Selecionar Duração
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
              {[10, 15, 25, 30, 45, 60, 90, 120].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setCustomDuration(preset)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 'var(--radius-sm)',
                    background: customDuration === preset ? 'var(--accent-primary-glow)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${customDuration === preset ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)'}`,
                    color: customDuration === preset ? 'var(--accent-primary-light)' : 'var(--text-primary)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  {preset}m
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <button
                onClick={() => setCustomDuration(prev => Math.max(1, prev - 5))}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="-5 minutos"
              >
                -5
              </button>
              <button
                onClick={() => setCustomDuration(prev => Math.max(1, prev - 1))}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
                title="-1 minuto"
              >
                -1
              </button>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, minWidth: '120px' }}>
                {customDuration} minutos
              </div>
              <button
                onClick={() => setCustomDuration(prev => Math.min(240, prev + 1))}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
                title="+1 minuto"
              >
                +1
              </button>
              <button
                onClick={() => setCustomDuration(prev => Math.min(240, prev + 5))}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="+5 minutos"
              >
                +5
              </button>
            </div>
          </Card>
        )}

        {/* Flip Clock Display */}
        <div style={{ position: 'relative', margin: '0 auto 32px auto', width: 'fit-content' }}>
          {/* Breathing Aura */}
          {(selectedTab === 'clock' || timer.isRunning) && (
            <div className="focus-timer-aura focus-timer-aura--pomodoro" style={{ opacity: 0.1 }} />
          )}

          <FlipClock
            seconds={displaySeconds}
            showHours={selectedTab === 'clock' || displaySeconds >= 3600}
            isRunning={selectedTab === 'clock' || timer.isRunning}
            isFullscreen={false}
          />

          {/* Fullscreen Button */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '-8px', marginBottom: '20px' }}>
            <button
              onClick={handleToggleFullscreen}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
              className="hover-card-trigger"
            >
              <Maximize2 size={12} />
              <span>Tela Cheia</span>
            </button>
          </div>

          {/* Active Session Stats */}
          {activeSession && (
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--accent-warning)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  justifyContent: 'center',
                  background: 'rgba(253, 203, 110, 0.1)',
                  padding: '4px 8px',
                  borderRadius: '12px',
                  border: '1px solid rgba(253, 203, 110, 0.2)',
                }}
                title="Distrações detectadas quando a aba do app perdeu foco"
              >
                <AlertCircle size={12} />
                <span>{activeSession.distractionCount || 0} distrações</span>
              </div>
            </div>
          )}
        </div>

        {/* Linking configuration (Only if no active session and NOT clock mode) */}
        {!activeSession && selectedTab !== 'clock' && (
          <Card
            variant="glass"
            style={{
              maxWidth: '480px',
              margin: '0 auto 32px auto',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              <Link size={14} />
              <span>VINCULAR SESSÃO (OPCIONAL)</span>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Bloco de Rotina
                </label>
                <select
                  value={selectedBlockId}
                  onChange={(e) => setSelectedBlockId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.05)',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                  }}
                >
                  <option value="">Nenhum bloco</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.startTime})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Tarefa Pendente
                </label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(255,255,255,0.05)',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                  }}
                >
                  <option value="">Nenhuma tarefa</option>
                  {tasks
                    .filter((t) => t.status !== 'completed')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </Card>
        )}

        {/* Controls */}
        <div
          className="focus-timer__controls"
          style={{ gap: '16px', display: 'flex', justifyContent: 'center', marginTop: '24px' }}
        >
          {!activeSession ? (
            selectedTab !== 'clock' && (
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {selectedTab === 'pomodoro' ? (
                  <>
                    <Button size="lg" onClick={handleStartStandalone}>
                      <Play size={20} fill="currentColor" style={{ marginRight: '6px' }} />
                      Iniciar Foco Simples
                    </Button>
                    <Button size="lg" variant="success" onClick={handleStartCycle}>
                      <Flame size={20} style={{ marginRight: '6px' }} />
                      Iniciar Ciclo Pomodoro
                    </Button>
                  </>
                ) : (
                  <Button size="lg" onClick={handleStartTimerMode}>
                    <Play size={20} fill="currentColor" style={{ marginRight: '6px' }} />
                    Iniciar Temporizador
                  </Button>
                )}
              </div>
            )
          ) : (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button variant="secondary" size="lg" onClick={handlePause} style={{ minWidth: '140px' }}>
                {timer.isPaused ? (
                  <Play size={20} fill="currentColor" style={{ marginRight: '6px' }} />
                ) : (
                  <Pause size={20} fill="currentColor" style={{ marginRight: '6px' }} />
                )}
                {timer.isPaused ? 'Continuar' : 'Pausar'}
              </Button>
              <Button variant="success" size="lg" onClick={handleStop} style={{ minWidth: '140px' }}>
                <Square size={16} fill="currentColor" style={{ marginRight: '6px' }} />
                Concluir
              </Button>
              {currentPhase !== 'idle' && (
                <Button variant="secondary" size="lg" onClick={handleSkip}>
                  Pular Fase
                </Button>
              )}
              <Button variant="ghost" size="lg" onClick={handleCancel}>
                <RotateCcw size={16} style={{ marginRight: '6px' }} />
                Resetar/Parar
              </Button>
            </div>
          )}
        </div>

        {/* Recent Sessions */}
        {recentSessions.length > 0 && (
          <div className="focus-history" style={{ marginTop: '56px' }}>
            <h3
              style={{
                fontSize: '1.1rem',
                fontWeight: 600,
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--text-primary)',
              }}
            >
              <Icon name="History" size={18} style={{ color: 'var(--accent-primary)' }} /> Histórico Recente
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentSessions.map((session) => (
                <div
                  key={session.id}
                  className="focus-session-card"
                  style={{
                    padding: '16px 20px',
                    transition: 'transform var(--transition-fast)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="focus-session-card__emoji" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.05)' }}>
                    <Icon name={FOCUS_TYPE_CONFIG[session.type]?.emoji || 'Target'} size={18} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div className="focus-session-card__info" style={{ textAlign: 'left' }}>
                    <div className="focus-session-card__title" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {session.title || FOCUS_TYPE_CONFIG[session.type]?.label}
                    </div>
                    <div className="focus-session-card__meta" style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      {new Date(session.startedAt).toLocaleDateString('pt-BR')} às{' '}
                      {new Date(session.startedAt).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  <span
                    className="focus-session-card__duration"
                    style={{
                      background: 'var(--bg-elevated)',
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.85rem',
                    }}
                  >
                    {Math.round(session.elapsed / 60)} min
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* Vinheta Focus Overlay (Tunnel Vision) */}
      <div className={`focus-active-overlay ${timer.isRunning ? 'focus-active-overlay--active' : ''}`} />
    </div>
  );
}

