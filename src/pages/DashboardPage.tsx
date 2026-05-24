import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentTime } from '../hooks/useCurrentTime';
import { useRoutineTracking } from '../hooks/useRoutineTracking';
import { useRoutineStore } from '../stores/routineStore';
import { useTaskStore } from '../stores/taskStore';
import { useInsightsStore } from '../stores/insightsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { formatDateLong, getToday } from '../utils/time';
import { BLOCK_TYPE_CONFIG } from '../types/routine';
import type { BlockStatus } from '../types/routine';
import { db } from '../database/db';
import { generateId } from '../utils/id';
import { useStreakStore } from '../stores/streakStore';
import { useMissionsStore } from '../stores/missionsStore';
import { useGoalStore } from '../stores/useGoalStore';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';
import { useLifeBalanceInsights } from '../hooks/useLifeBalanceInsights';
import { useRoutineAssistant } from '../hooks/useRoutineAssistant';
import { getStreakMessage } from '../utils/compassionateCopy';
import { Heart, Compass, LayoutGrid, Leaf } from 'lucide-react';
import { Icon } from '../components/ui/Icon';


import {
  Play,
  Clock,
  SkipForward,
  Check,
  ChevronRight,
  Timer,
  ListChecks,
  Calendar,
  Sparkles,
  Award,
  Zap,
  Target,
  ArrowRight,
  Smile,
  Battery,
  AlertCircle,
  Flame,
  Shield,
  TrendingUp,
  TrendingDown,
  Trophy,
} from 'lucide-react';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

const getStreakOffset = (val: number, circ: number) => val === 0 ? circ : circ * (1 - ((val % 7) || 7) / 7);

function KineticDigit({ char }: { char: string }) {
  const [displayChar, setDisplayChar] = useState(char);
  const [prevChar, setPrevChar] = useState(char);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (char !== displayChar) {
      setPrevChar(displayChar);
      setDisplayChar(char);
      setAnimating(true);
      const t = setTimeout(() => setAnimating(false), 350);
      return () => clearTimeout(t);
    }
  }, [char, displayChar]);

  const isNumeric = !isNaN(Number(char));

  if (!isNumeric) {
    return <span>{char}</span>;
  }

  return (
    <span className="kinetic-digit-container">
      <span 
        key={`${prevChar}-${displayChar}-${animating}`}
        className={`kinetic-digit ${animating ? 'kinetic-digit--slide' : ''}`}
      >
        <span className="kinetic-digit__item">{prevChar}</span>
        <span className="kinetic-digit__item">{displayChar}</span>
      </span>
    </span>
  );
}

function useTiltEffect() {
  const handleMouseMove = () => {};
  const handleMouseLeave = () => {};
  return { onMouseMove: handleMouseMove, onMouseLeave: handleMouseLeave };
}

export function DashboardPage() {
  const now = useCurrentTime();
  const navigate = useNavigate();
  const { blocks, loadBlocks, updateBlockStatus } = useRoutineStore();
  const { tasks, loadTasks, updateTaskStatus } = useTaskStore();
  const { earnXP } = useInsightsStore();
  const {
    currentStreak,
    longestStreak,
    routineStreak,
    habitStreak,
    focusStreak,
    streakShields,
    activityHistory,
    loadStreak,
    lightWeekSuggested,
    lightWeekActive,
    activateLightWeek,
    dismissLightWeek,
  } = useStreakStore();
  const { missions, loadMissions } = useMissionsStore();
  const { settings, loadSettings } = useSettingsStore();
  const { goals, loadGoals, getGoalProgress } = useGoalStore();
  const { areas, loadAreas, projects, loadProjects } = useLifeAreaStore();

  const tracking = useRoutineTracking(now, blocks);
  const activeToday = activityHistory[getToday()] || false;

  // Week Ribbon helper functions
  const formatToLocalDateStr = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getWeekDates = () => {
    const current = new Date();
    const day = current.getDay();
    const distanceToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(current);
    monday.setDate(current.getDate() + distanceToMonday);

    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const weekDates = getWeekDates();
  const todayStr = formatToLocalDateStr(new Date());

  const getPortugueseDayName = (date: Date) => {
    const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return names[date.getDay()];
  };
  
  const { areaBalances, neglectedAreas } = useLifeBalanceInsights(blocks, areas);
  const {
    suggestions: assistantSuggestions,
    applySuggestion,
    dismissSuggestion,
    refreshSuggestions
  } = useRoutineAssistant();

  // Wizard state
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [selectedFocusTasks, setSelectedFocusTasks] = useState<string[]>([]);
  const [focusGoalMinutes, setFocusGoalMinutes] = useState(50);
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(3);

  // Today Focus state
  const [dailyFocusTaskIds, setDailyFocusTaskIds] = useState<string[]>([]);

  // Weekly Comparison state
  const [weeklyComparison, setWeeklyComparison] = useState<any>(null);

  // Goal progress state
  const [goalsProgress, setGoalsProgress] = useState<Record<string, any>>({});

  useEffect(() => {
    loadBlocks();
    loadTasks();
    loadStreak();
    loadMissions();
    loadSettings();
    loadGoals();
    loadAreas().then(() => {
      const areaStore = useLifeAreaStore.getState();
      if (areaStore.areas.length === 0) {
        areaStore.seedDefaults();
      }
    });
    loadProjects();
    
    const today = getToday();
    const completed = localStorage.getItem(`daily_ritual_completed_${today}`);
    if (!completed) {
      setShowWizard(true);
    }

    // Load saved daily focus tasks
    const savedFocusIds = localStorage.getItem(`daily_focus_tasks_${today}`);
    if (savedFocusIds) {
      try {
        setDailyFocusTaskIds(JSON.parse(savedFocusIds));
      } catch (e) {
        console.error(e);
      }
    }
  }, [loadBlocks, loadTasks, loadStreak, loadMissions, loadSettings, loadGoals, loadAreas, loadProjects]);

  useEffect(() => {
    if (goals.length > 0) {
      const fetchProgress = async () => {
        const progressMap: Record<string, any> = {};
        for (const goal of goals) {
          if (goal.status === 'active') {
            const prog = await getGoalProgress(goal);
            progressMap[goal.id] = prog;
          }
        }
        setGoalsProgress(progressMap);
      };
      fetchProgress();
    }
  }, [goals, getGoalProgress]);

  useEffect(() => {
    useInsightsStore.getState().getWeeklyComparison().then(setWeeklyComparison);
  }, [blocks, tasks]);

  const tilt = useTiltEffect();

  // Scroll Reveal Observer
  useEffect(() => {
    const t = setTimeout(() => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      }, { threshold: 0.01 });
      
      document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
      return () => observer.disconnect();
    }, 150);
    return () => clearTimeout(t);
  }, [blocks, tasks, currentStreak, weeklyComparison, assistantSuggestions, showWizard]);

  const handleStatusChange = (id: string, status: BlockStatus) => {
    updateBlockStatus(id, status);
  };

  const handleCompleteWizard = async () => {
    const today = getToday();
    
    // 1. Create a Check-In record
    const totalBlocksCount = blocks.length;
    const completedBlocksCount = blocks.filter(b => b.status === 'completed').length;
    
    const checkIn = {
      id: generateId(),
      date: today,
      mood,
      energy,
      completedBlocks: completedBlocksCount,
      totalBlocks: totalBlocksCount,
      createdAt: Date.now(),
    };
    
    await db.dailyCheckIns.add(checkIn);

    // 2. Save Daily Focus Tasks
    localStorage.setItem(`daily_focus_tasks_${today}`, JSON.stringify(selectedFocusTasks));
    setDailyFocusTaskIds(selectedFocusTasks);

    // 3. Save target focus goal
    localStorage.setItem(`daily_focus_goal_${today}`, String(focusGoalMinutes));

    // 4. Award XP for completing ritual
    await earnXP(30, 'Ritual Diário concluído! +30 XP');

    // 5. Complete wizard
    localStorage.setItem(`daily_ritual_completed_${today}`, 'true');
    setShowWizard(false);
  };

  const handleSkipWizard = () => {
    const today = getToday();
    localStorage.setItem(`daily_ritual_completed_${today}`, 'true');
    setShowWizard(false);
  };

  const handleToggleDailyTask = (id: string) => {
    setSelectedFocusTasks(prev => 
      prev.includes(id) ? prev.filter(taskId => taskId !== id) : [...prev, id]
    );
  };

  const activeFocusTasks = tasks.filter(t => dailyFocusTaskIds.includes(t.id));

  // Render Wizard View
  if (showWizard) {
    return (
      <div className="page-container" style={{ maxWidth: '640px', margin: '0 auto', padding: '40px 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <Zap size={32} style={{ color: 'var(--accent-primary-light)', marginBottom: '8px' }} />
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Ritual da Manhã</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Planeje seu dia de forma intencional em 3 passos rápidos.
          </p>
        </div>

        {/* Wizard Card */}
        <Card variant="glass" style={{ padding: '32px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
          {/* Step Indicator */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-primary-light)' }}>
              Passo {wizardStep} de 3
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[1, 2, 3].map(step => (
                <div 
                  key={step} 
                  style={{
                    width: '24px',
                    height: '6px',
                    borderRadius: '10px',
                    background: step <= wizardStep ? 'var(--gradient-hero)' : 'rgba(255, 255, 255, 0.1)',
                    transition: 'background 0.3s ease',
                  }}
                />
              ))}
            </div>
          </div>

          {/* STEP 1: Plan (Routine Review) */}
          {wizardStep === 1 && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={20} style={{ color: 'var(--accent-primary)' }} />
                1. Revisar Blocos do Dia
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
                Dê uma olhada na sua rotina programada para hoje. Tudo pronto para começar?
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto', marginBottom: '24px', paddingRight: '4px' }}>
                {blocks.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                    <AlertCircle size={24} style={{ color: 'var(--text-muted)', marginBottom: '8px' }} />
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nenhum bloco de rotina hoje.</div>
                  </div>
                ) : (
                  blocks.map(block => (
                    <div 
                      key={block.id} 
                      style={{
                        padding: '12px 16px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Icon name={BLOCK_TYPE_CONFIG[block.type]?.emoji || 'HelpCircle'} size={18} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{block.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{block.startTime} — {block.endTime}</div>
                        </div>
                      </div>
                      <Badge variant={block.status === 'completed' ? 'completed' : 'primary'} style={{ fontSize: '0.7rem' }}>
                        {BLOCK_TYPE_CONFIG[block.type]?.label}
                      </Badge>
                    </div>
                  ))
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '32px' }}>
                <Button variant="ghost" onClick={handleSkipWizard}>Pular Ritual</Button>
                <Button onClick={() => setWizardStep(2)}>
                  Rotina Confirmada
                  <ArrowRight size={16} />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Select Focus Tasks */}
          {wizardStep === 2 && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Target size={20} style={{ color: 'var(--accent-primary)' }} />
                2. Selecionar Tarefas em Foco
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
                Escolha até 3 tarefas cruciais que você vai priorizar e focar no dia de hoje.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto', marginBottom: '24px', paddingRight: '4px' }}>
                {tasks.filter(t => t.status !== 'completed').length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                    <Check size={24} style={{ color: 'var(--accent-success)', marginBottom: '8px' }} />
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Nenhuma tarefa pendente! Bom trabalho.</div>
                  </div>
                ) : (
                  tasks.filter(t => t.status !== 'completed').map(task => {
                    const isSelected = selectedFocusTasks.includes(task.id);
                    return (
                      <div 
                        key={task.id} 
                        onClick={() => handleToggleDailyTask(task.id)}
                        style={{
                          padding: '12px 16px',
                          background: isSelected ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'rgba(255, 255, 255, 0.02)',
                          border: isSelected ? '1px solid var(--accent-primary-light)' : '1px solid rgba(255,255,255,0.05)',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <div style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: '2px solid var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isSelected ? 'var(--accent-primary)' : 'transparent',
                          borderColor: isSelected ? 'var(--accent-primary)' : 'var(--text-muted)',
                        }}>
                          {isSelected && <Check size={12} strokeWidth={3} style={{ color: '#fff' }} />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isSelected ? 'var(--accent-primary-light)' : 'var(--text-primary)' }}>
                            {task.title}
                          </div>
                          {task.dueDate && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              Prazo: {new Date(task.dueDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                        <Badge variant={task.priority === 'high' ? 'warning' : 'secondary'} style={{ fontSize: '0.65rem' }}>
                          {task.priority}
                        </Badge>
                      </div>
                    );
                  })
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between', marginTop: '32px' }}>
                <Button variant="ghost" onClick={() => setWizardStep(1)}>Voltar</Button>
                <Button onClick={() => setWizardStep(3)}>
                  Definir Metas
                  <ArrowRight size={16} />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Mood, Energy & Goal */}
          {wizardStep === 3 && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Smile size={20} style={{ color: 'var(--accent-primary)' }} />
                3. Meta de Foco e Energia
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px' }}>
                Defina sua meta de tempo de foco para hoje e registre como está se sentindo.
              </p>

              {/* Focus Goal Slider */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>
                  <span>Meta de Foco Hoje</span>
                  <span style={{ color: 'var(--accent-primary-light)' }}>{focusGoalMinutes} minutos</span>
                </label>
                <input 
                  type="range" 
                  min="15" 
                  max="180" 
                  step="5"
                  value={focusGoalMinutes} 
                  onChange={(e) => setFocusGoalMinutes(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                />
              </div>

              {/* Mood selector */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '10px' }}>
                  Como está seu humor hoje?
                </label>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  {([
                    { val: 1, icon: 'Frown' },
                    { val: 2, icon: 'Meh' },
                    { val: 3, icon: 'Smile' },
                    { val: 4, icon: 'SmilePlus' },
                    { val: 5, icon: 'Laugh' },
                  ] as const).map(item => (
                    <button
                      key={item.val}
                      onClick={() => setMood(item.val)}
                      style={{
                        flex: 1,
                        padding: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: mood === item.val ? 'rgba(var(--accent-primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        border: mood === item.val ? '1px solid var(--accent-primary-light)' : '1px solid rgba(255,255,255,0.05)',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <Icon name={item.icon} size={24} style={{ color: mood === item.val ? 'var(--accent-primary-light)' : 'var(--text-secondary)' }} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Energy selector */}
              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '10px' }}>
                  Seu nível de energia/disposição:
                </label>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  {([
                    { val: 1, label: 'Esgotado' },
                    { val: 2, label: 'Baixo' },
                    { val: 3, label: 'Normal' },
                    { val: 4, label: 'Alto' },
                    { val: 5, label: 'Focado' },
                  ] as const).map(item => (
                    <button
                      key={item.val}
                      onClick={() => setEnergy(item.val)}
                      style={{
                        flex: 1,
                        padding: '8px 4px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background: energy === item.val ? 'rgba(var(--accent-primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        border: energy === item.val ? '1px solid var(--accent-primary-light)' : '1px solid rgba(255,255,255,0.05)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between' }}>
                <Button variant="ghost" onClick={() => setWizardStep(2)}>Voltar</Button>
                <Button variant="success" onClick={handleCompleteWizard}>
                  <Sparkles size={16} />
                  Finalizar Ritual
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  const dayProgressPercentage = Math.round(tracking.dayProgress);

  const isMinimal = settings.experienceProfile === 'minimal';
  const isZen = settings.experienceProfile === 'zen';
  const isCorridor = settings.experienceMode === 'corridor';
  const showGamificationStats = !isMinimal && !isZen;
  const showMissions = !isMinimal && !isZen;
  const showComparison = !isMinimal;
  const showGoals = !isMinimal;
  const showDayProgress = !isMinimal;
  const showStreakNudge = !isMinimal && !isZen;

  const renderLifeAreaBadge = (block: any) => {
    if (!block.lifeAreaId) return null;
    const blockArea = areas.find(a => a.id === block.lifeAreaId);
    if (!blockArea) return null;
    return (
      <span style={{ 
        fontSize: '0.7rem', 
        padding: '2px 8px', 
        borderRadius: '4px', 
        backgroundColor: `${blockArea.color}20`, 
        color: blockArea.color,
        border: `1px solid ${blockArea.color}40`,
        fontWeight: 600,
        marginLeft: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        <Icon name={blockArea.icon} size={12} style={{ color: blockArea.color }} />
        <span>{blockArea.name}</span>
      </span>
    );
  };

  return (
    <div className="page-container">
      {/* Light Week Suggestion Banner */}
      {lightWeekSuggested && !lightWeekActive && (
        <Card 
          variant="glass" 
          style={{ 
            marginBottom: '24px', 
            border: '1.5px solid rgba(46, 204, 113, 0.4)', 
            background: 'linear-gradient(135deg, rgba(46, 204, 113, 0.08) 0%, var(--bg-surface) 100%)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '240px' }}>
            <div style={{
              background: 'linear-gradient(135deg, #2ecc71 0%, #27ae60 100%)',
              borderRadius: '12px',
              width: '48px',
              height: '48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
              flexShrink: 0,
            }}>
              <Leaf size={24} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Que tal uma Semana Leve?
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.4' }}>
                Percebemos que os últimos dias foram desafiadores. Ativar a "Semana Leve" reduzirá temporariamente a carga das suas metas para você focar no autocuidado e no essencial.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button size="sm" variant="success" onClick={() => activateLightWeek()}>
              Ativar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => dismissLightWeek()}>
              Ignorar
            </Button>
          </div>
        </Card>
      )}

      {/* Streak Nudge Banner */}
      {showStreakNudge && !activeToday && (
        <Card 
          variant="glass" 
          style={{ 
            marginBottom: '24px', 
            border: '1.5px solid rgba(225, 112, 85, 0.4)', 
            background: 'linear-gradient(135deg, rgba(225, 112, 85, 0.08) 0%, var(--bg-surface) 100%)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '240px' }}>
            <div style={{
              background: 'var(--gradient-warm)',
              borderRadius: '12px',
              width: '48px',
              height: '48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
              flexShrink: 0,
            }}>
              <Flame size={24} color="#fff" fill="#fff" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                {lightWeekActive ? (
                  <>
                    <Icon name="Sprout" size={16} color="#2bcbba" />
                    <span>Semana Leve Ativa</span>
                  </>
                ) : (
                  <>
                    <Icon name="Sparkles" size={16} color="var(--accent-warning)" />
                    <span>Momento de Foco!</span>
                  </>
                )}
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.4' }}>
                {getStreakMessage({ 
                  currentStreak, 
                  longestStreak: longestStreak || currentStreak, 
                  missedDays: activeToday ? 0 : 1, 
                  lightWeekActive 
                })}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button size="sm" onClick={() => navigate('/focus')}>
              <Target size={14} />
              Iniciar Foco
            </Button>
            <Button size="sm" variant="ghost" onClick={async () => {
              const pendingTask = tasks.find(t => t.status !== 'completed');
              if (pendingTask) {
                await updateTaskStatus(pendingTask.id, 'completed');
              } else if (blocks.length > 0) {
                const pendingBlock = blocks.find(b => b.status === 'pending' || b.status === 'active');
                if (pendingBlock) {
                  await updateBlockStatus(pendingBlock.id, 'completed');
                }
              } else {
                // Fallback to directly registering activity if there are no items
                await useStreakStore.getState().registerActivity('task');
              }
            }}>
              Meta Rápida
            </Button>
          </div>
        </Card>
      )}

      {/* Main Layout Grid */}
      {blocks.length === 0 ? (
        <Card>
          <div className="empty-state">
            <div className="empty-state__emoji">
              <Icon name="Calendar" size={48} style={{ color: 'var(--accent-primary-light)' }} />
            </div>
            <div className="empty-state__title">Nenhuma rotina configurada</div>
            <div className="empty-state__text">
              Vá para a aba Rotina e crie seus blocos de tempo para organizar seu dia.
            </div>
            <Button onClick={() => navigate('/routine')}>
              Criar Primeira Rotina
            </Button>
          </div>
        </Card>
      ) : isCorridor ? (
        /* Corridor Mode: Simplified single column layout */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '600px', margin: '0 auto' }}>
          
          {/* Current Activity */}
          <div>
            <div className="dashboard__section-title">
              <Play size={16} style={{ color: 'var(--accent-primary-light)' }} />
              <span>Atividade Atual</span>
            </div>
            {tracking.currentBlock ? (
              <div className="ruled-paper animate-fade-in" style={{ padding: '24px 24px 24px 54px' }}>
                <div style={{ lineHeight: '1.4' }}>
                  <div className="current-task__header">
                    <div className="current-task__type" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="current-task__emoji" style={{ display: 'flex', alignItems: 'center', color: BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color }}>
                        <Icon name={BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.emoji || 'HelpCircle'} size={28} />
                      </span>
                      <Badge variant={tracking.currentBlock.isToleranceWindow ? 'warning' : 'active'} dot>
                        {tracking.currentBlock.isToleranceWindow ? 'Janela de Tolerância' : 'Em andamento'}
                      </Badge>
                      {renderLifeAreaBadge(tracking.currentBlock)}
                    </div>
                  </div>
                  
                  <div 
                    className="current-task__title" 
                    style={{ 
                      fontSize: '1.6rem', 
                      fontWeight: 800, 
                      marginTop: '12px',
                      display: 'inline-block',
                      backgroundColor: `${BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color || 'var(--accent-primary)'}25`,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      color: 'var(--text-primary)'
                    }}
                  >
                    {tracking.currentBlock.title}
                  </div>
                  <div className="current-task__time-range" style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '8px', fontWeight: 500 }}>
                    {tracking.currentBlock.startTime} — {tracking.currentBlock.endTime}
                  </div>
                  
                  <div 
                    className="current-task__remaining" 
                    style={{ 
                      fontSize: '0.9rem', 
                      color: tracking.currentBlock.isToleranceWindow ? 'var(--accent-warning)' : 'var(--accent-primary-light)', 
                      marginTop: '12px', 
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Timer size={16} />
                    {tracking.currentRemaining}
                  </div>

                  {tracking.currentBlock.note && (
                    <div className="current-task__note" style={{ marginTop: '14px', background: 'var(--bg-elevated)', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', borderLeft: `3px solid ${BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color || 'var(--border)'}` }}>
                      {tracking.currentBlock.note}
                    </div>
                  )}

                  <div className="current-task__actions" style={{ marginTop: '24px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Button variant="success" style={{ flex: 1 }} onClick={() => handleStatusChange(tracking.currentBlock!.id, 'completed')}>
                      <Check size={16} />
                      Concluir
                    </Button>
                    <Button variant="secondary" onClick={() => handleStatusChange(tracking.currentBlock!.id, 'postponed')}>
                      <Clock size={16} />
                      Adiar
                    </Button>
                    <Button variant="secondary" onClick={() => handleStatusChange(tracking.currentBlock!.id, 'skipped')}>
                      <SkipForward size={16} />
                      Pular
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="ruled-paper animate-fade-in" style={{ padding: '24px 24px 24px 54px', textAlign: 'center' }}>
                <div style={{ lineHeight: '1.4' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                    <Icon name="Sun" size={32} style={{ color: 'var(--accent-warning)' }} />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '4px' }}>Tempo Livre</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {tracking.nextBlock
                      ? `Próxima atividade começa às ${tracking.nextBlock.startTime}`
                      : 'Nenhuma atividade programada para o resto do dia'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Next Activity */}
          {tracking.nextBlock && (
            <div>
              <div className="dashboard__section-title">
                <SkipForward size={16} style={{ color: 'var(--accent-secondary)' }} />
                <span>A Seguir</span>
              </div>
              <Card variant="next" style={{ padding: '16px 20px', cursor: 'pointer' }} onClick={() => navigate('/routine')}>
                <div className="next-task" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className="next-task__emoji" style={{ display: 'flex', alignItems: 'center' }}>
                      <Icon name={BLOCK_TYPE_CONFIG[tracking.nextBlock.type]?.emoji || 'HelpCircle'} size={24} />
                    </span>
                    <div className="next-task__info">
                      <div className="next-task__title" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {tracking.nextBlock.title}
                      </div>
                      <div className="next-task__time" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {tracking.nextBlock.startTime} — {tracking.nextBlock.endTime} ({BLOCK_TYPE_CONFIG[tracking.nextBlock.type]?.label})
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={20} style={{ color: 'var(--text-muted)' }} />
                </div>
              </Card>
            </div>
          )}

          {activeFocusTasks.length > 0 && (
            <div>
              <div className="dashboard__section-title">
                <Target size={16} style={{ color: 'var(--accent-primary-light)' }} />
                <span>Foco Prioritário de Hoje</span>
              </div>
              <div className="ruled-paper animate-fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
                {activeFocusTasks.slice(0, 3).map(task => (
                  <div 
                    key={task.id}
                    className={`notebook-task-item notebook-task-item--${task.priority} ${task.status === 'completed' ? 'notebook-task-item--completed' : ''}`}
                  >
                    <div
                      className={`notebook-task-item__check ${task.status === 'completed' ? 'notebook-task-item__check--done' : ''}`}
                      onClick={() =>
                        updateTaskStatus(
                          task.id,
                          task.status === 'completed' ? 'pending' : 'completed'
                        )
                      }
                    >
                      {task.status === 'completed' && <Check size={10} style={{ strokeWidth: 3 }} />}
                    </div>
                    <div className="notebook-task-item__content">
                      <span
                        className="notebook-task-item__title"
                        onClick={() => navigate('/focus')}
                        title="Focar na tarefa"
                      >
                        <span className="notebook-task-item__title-text">{task.title}</span>
                      </span>
                    </div>
                    <div className="notebook-task-item__actions" style={{ opacity: 1 }}>
                      <Button size="sm" variant="ghost" onClick={() => navigate('/focus')}>
                        <Play size={12} fill="currentColor" />
                        Focar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Single "Iniciar Foco" Button */}
          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
            <Button size="lg" style={{ width: '100%', padding: '16px' }} onClick={() => navigate('/focus')}>
              <Target size={18} style={{ marginRight: '8px' }} />
              Iniciar Sessão de Foco
            </Button>
          </div>

        </div>
      ) : (
        /* Dashboard Mode: Full grid layout */
        <div className="dashboard-grid">
          {/* 1. Week Ribbon Card (Sua Semana) */}
          <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 3', transitionDelay: '0ms' }}>
            <Card 
              className="bento-card bento-card--week bento-card--tilt wabi-sabi-handdrawn" 
              style={{ padding: '20px' }}
              onMouseMove={tilt.onMouseMove}
              onMouseLeave={tilt.onMouseLeave}
            >
              <div className="bento-card-hologram" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Calendar size={16} style={{ color: 'var(--accent-primary-light)' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Sua Semana</span>
              </div>
              <div className="week-ribbon animate-fade-in" style={{ margin: 0 }}>
                {weekDates.map(date => {
                  const dateStr = formatToLocalDateStr(date);
                  const isToday = dateStr === todayStr;
                  const dayName = getPortugueseDayName(date);
                  const dayNum = date.getDate();
                  const dayTasks = tasks.filter(t => t.dueDate === dateStr);

                  return (
                    <div 
                      key={dateStr}
                      className={`week-ribbon-day ${isToday ? 'week-ribbon-day--active' : ''}`}
                      onClick={() => navigate('/tasks')}
                      title={`Ver tarefas de ${dayName}`}
                    >
                      <span className="week-ribbon-day__name">{dayName}</span>
                      <span className="week-ribbon-day__num">{dayNum}</span>
                      <div className="week-ribbon-day__dots">
                        {dayTasks.slice(0, 5).map(task => (
                          <div 
                            key={task.id} 
                            className={`week-ribbon-day__dot ${task.status === 'completed' ? 'week-ribbon-day__dot--completed' : ''}`}
                            title={task.title}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* 2. Current Activity Card */}
          <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 2', transitionDelay: '50ms' }}>
            <Card 
              className="bento-card bento-card--current bento-card--tilt wabi-sabi-handdrawn" 
              style={{ padding: '20px' }}
              onMouseMove={tilt.onMouseMove}
              onMouseLeave={tilt.onMouseLeave}
            >
              <div className="bento-card-hologram" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Play size={16} style={{ color: 'var(--accent-primary-light)' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Atividade Atual</span>
              </div>
              {tracking.currentBlock ? (
                <div className="ruled-paper animate-fade-in" style={{ padding: '24px 24px 24px 54px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ lineHeight: '1.4' }}>
                    <div className="current-task__header">
                      <div className="current-task__type" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="current-task__emoji" style={{ display: 'flex', alignItems: 'center', color: BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color }}>
                          <Icon name={BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.emoji || 'HelpCircle'} size={28} />
                        </span>
                        <Badge variant={tracking.currentBlock.isToleranceWindow ? 'warning' : 'active'} dot>
                          {tracking.currentBlock.isToleranceWindow ? 'Janela de Tolerância' : 'Em andamento'}
                        </Badge>
                        {renderLifeAreaBadge(tracking.currentBlock)}
                      </div>
                    </div>
                    
                    <div 
                      className="current-task__title" 
                      style={{ 
                        fontSize: '1.6rem', 
                        fontWeight: 800, 
                        marginTop: '12px',
                        display: 'inline-block',
                        backgroundColor: `${BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color || 'var(--accent-primary)'}25`,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        color: 'var(--text-primary)'
                      }}
                    >
                      {tracking.currentBlock.title}
                    </div>
                    <div className="current-task__time-range" style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '8px', fontWeight: 500 }}>
                      {tracking.currentBlock.startTime} — {tracking.currentBlock.endTime}
                    </div>
                    
                    <div 
                      className="current-task__remaining" 
                      style={{ 
                        fontSize: '0.9rem', 
                        color: tracking.currentBlock.isToleranceWindow ? 'var(--accent-warning)' : 'var(--accent-primary-light)', 
                        marginTop: '12px', 
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Timer size={16} />
                      {tracking.currentRemaining}
                    </div>

                    {tracking.currentBlock.note && (
                      <div className="current-task__note" style={{ marginTop: '14px', background: 'var(--bg-elevated)', padding: '10px 14px', borderRadius: '8px', fontSize: '0.85rem', borderLeft: `3px solid ${BLOCK_TYPE_CONFIG[tracking.currentBlock.type]?.color || 'var(--border)'}` }}>
                        {tracking.currentBlock.note}
                      </div>
                    )}

                    <div className="current-task__actions" style={{ marginTop: '24px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <Button variant="success" style={{ flex: 1 }} onClick={() => handleStatusChange(tracking.currentBlock!.id, 'completed')}>
                        <Check size={16} />
                        Concluir
                      </Button>
                      <Button variant="secondary" onClick={() => handleStatusChange(tracking.currentBlock!.id, 'postponed')}>
                        <Clock size={16} />
                        Adiar
                      </Button>
                      <Button variant="secondary" onClick={() => handleStatusChange(tracking.currentBlock!.id, 'skipped')}>
                        <SkipForward size={16} />
                        Pular
                      </Button>
                      <Button variant="ghost" onClick={() => navigate('/focus')}>
                        <Target size={16} />
                        Focar
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="ruled-paper animate-fade-in" style={{ padding: '24px 24px 24px 54px', textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ lineHeight: '1.4' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                      <Icon name="Sun" size={32} style={{ color: 'var(--accent-warning)' }} />
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '4px' }}>Tempo Livre</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {tracking.nextBlock
                        ? `Próxima atividade começa às ${tracking.nextBlock.startTime}`
                        : 'Nenhuma atividade programada para o resto do dia'}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* 3. Next Activity Card (A Seguir) */}
          {tracking.nextBlock && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '100ms' }}>
              <Card 
                className="bento-card bento-card--next bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <SkipForward size={16} style={{ color: 'var(--accent-secondary)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>A Seguir</span>
                </div>
                <div 
                  className="next-task" 
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', flex: 1 }}
                  onClick={() => navigate('/routine')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className="next-task__emoji" style={{ display: 'flex', alignItems: 'center' }}>
                      <Icon name={BLOCK_TYPE_CONFIG[tracking.nextBlock.type]?.emoji || 'HelpCircle'} size={24} />
                    </span>
                    <div className="next-task__info">
                      <div className="next-task__title" style={{ fontSize: '1rem', fontWeight: 700 }}>
                        {tracking.nextBlock.title}
                      </div>
                      <div className="next-task__time" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {tracking.nextBlock.startTime} — {tracking.nextBlock.endTime}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
                </div>
              </Card>
            </div>
          )}

          {/* 4. Daily Focus Card (Foco Prioritário de Hoje) */}
          {activeFocusTasks.length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 2', transitionDelay: '150ms' }}>
              <Card 
                className="bento-card bento-card--focus bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Target size={16} style={{ color: 'var(--accent-primary-light)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Foco Prioritário de Hoje</span>
                </div>
                <div className="ruled-paper animate-fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {activeFocusTasks.map(task => (
                    <div 
                      key={task.id}
                      className={`notebook-task-item notebook-task-item--${task.priority} ${task.status === 'completed' ? 'notebook-task-item--completed' : ''}`}
                    >
                      <div
                        className={`notebook-task-item__check ${task.status === 'completed' ? 'notebook-task-item__check--done' : ''}`}
                        onClick={() =>
                          updateTaskStatus(
                            task.id,
                            task.status === 'completed' ? 'pending' : 'completed'
                          )
                        }
                      >
                        {task.status === 'completed' && <Check size={10} style={{ strokeWidth: 3 }} />}
                      </div>
                      <div className="notebook-task-item__content">
                        <span
                          className="notebook-task-item__title"
                          onClick={() => navigate('/focus')}
                          title="Focar na tarefa"
                        >
                          <span className="notebook-task-item__title-text">{task.title}</span>
                        </span>
                      </div>
                      <div className="notebook-task-item__actions" style={{ opacity: 1 }}>
                        <Button size="sm" variant="ghost" onClick={() => navigate('/focus')}>
                          <Play size={12} fill="currentColor" />
                          Focar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 5. Assistant Card (Assistente) */}
          {assistantSuggestions.length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '200ms' }}>
              <Card 
                className="bento-card bento-card--assistant bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Compass size={16} style={{ color: 'var(--accent-primary-light)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Assistente</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, justifyContent: 'center' }}>
                  {assistantSuggestions.map(sug => {
                    const impactColors = {
                      high: { bg: 'rgba(231, 76, 60, 0.1)', border: 'rgba(231, 76, 60, 0.3)', text: '#e74c3c' },
                      medium: { bg: 'rgba(241, 196, 15, 0.1)', border: 'rgba(241, 196, 15, 0.3)', text: '#f1c40f' },
                      low: { bg: 'rgba(52, 152, 219, 0.1)', border: 'rgba(52, 152, 219, 0.3)', text: '#3498db' },
                    };
                    const colorCfg = impactColors[sug.impact] || impactColors.low;

                    return (
                      <div 
                        key={sug.id} 
                        style={{ 
                          padding: '12px', 
                          background: 'rgba(255,255,255,0.01)',
                          border: '1px solid var(--border)',
                          borderLeft: `4px solid ${colorCfg.text}`,
                          borderRadius: '8px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>{sug.blockTitle}</span>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 10px 0', lineHeight: '1.3' }}>
                          {sug.reason}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <Button size="sm" variant="ghost" onClick={() => dismissSuggestion(sug.id)} style={{ fontSize: '0.7rem', padding: '4px 8px' }}>
                            Ignorar
                          </Button>
                          <Button size="sm" variant="primary" onClick={() => applySuggestion(sug)} style={{ fontSize: '0.7rem', padding: '4px 8px' }}>
                            Aplicar
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* 6. Streak Card */}
          <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '250ms' }}>
            <Card 
              className="bento-card bento-card--streak bento-card--tilt wabi-sabi-handdrawn" 
              style={{ padding: '20px' }}
              onMouseMove={tilt.onMouseMove}
              onMouseLeave={tilt.onMouseLeave}
            >
              <div className="bento-card-hologram" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Flame size={16} style={{ color: 'var(--accent-warning)' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Streaks</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', justifyContent: 'center', flex: 1, padding: '8px 0' }}>
                <div className="streak-blob-container">
                  <div className={`streak-blob ${
                    currentStreak === 0 ? 'streak-blob--none' :
                    currentStreak <= 3 ? 'streak-blob--bronze' :
                    currentStreak <= 7 ? 'streak-blob--silver' : 'streak-blob--gold'
                  }`} />
                  <div className="streak-blob-value">
                    <span>{currentStreak}</span>
                    <span className="streak-blob-label">Dias</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#d4a373' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Rotina: {routineStreak}d</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#8b9a6b' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Hábitos: {habitStreak}d</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#e76f51' }} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Foco: {focusStreak}d</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* 7. Day Progress Card */}
          <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '300ms' }}>
            <Card 
              className="bento-card bento-card--progress bento-card--tilt wabi-sabi-handdrawn" 
              style={{ padding: '20px' }}
              onMouseMove={tilt.onMouseMove}
              onMouseLeave={tilt.onMouseLeave}
            >
              <div className="bento-card-hologram" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Sparkles size={16} style={{ color: 'var(--accent-success)' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Progresso</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '12px' }}>
                <div style={{ position: 'relative', width: '100px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="100" height="100" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="8" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="var(--accent-success)"
                      strokeWidth="8"
                      strokeDasharray="251.33"
                      strokeDashoffset={251.33 * (1 - dayProgressPercentage / 100)}
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                      style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                    />
                  </svg>
                  <div style={{ position: 'absolute', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {dayProgressPercentage}%
                  </div>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                  {tracking.completedCount}/{tracking.totalCount} concluídos
                </div>
              </div>
            </Card>
          </div>

          {/* 8. Goals Card (Metas Ativas) */}
          {showGoals && goals.filter(g => g.status === 'active').length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '350ms' }}>
              <Card 
                className="bento-card bento-card--goals bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Target size={16} style={{ color: 'var(--accent-primary-light)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Metas Ativas</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, justifyContent: 'center' }}>
                  {goals.filter(g => g.status === 'active').slice(0, 2).map(goal => {
                    const prog = goalsProgress[goal.id];
                    if (!prog) return null;
                    
                    const typeLabels: Record<string, string> = {
                      focus_minutes: 'Foco (min)',
                      completed_blocks: 'Blocos',
                      completed_habits: 'Hábitos'
                    };

                    return (
                      <div key={goal.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                            {typeLabels[goal.type] || goal.type} ({goal.period === 'monthly' ? 'Mês' : 'Trim.'})
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {prog.current}/{goal.targetValue} ({prog.percent}%)
                          </span>
                        </div>
                        <ProgressBar progress={prog.percent} size="sm" color={prog.isAhead ? 'success' : 'primary'} />
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}

          {/* 9. Life Balance Card (Equilíbrio de Vida) */}
          {areas.length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '400ms' }}>
              <Card 
                className="bento-card bento-card--balance bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Heart size={16} style={{ color: 'var(--accent-primary-light)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Equilíbrio de Vida</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, justifyContent: 'center' }}>
                  {areaBalances.map(bal => {
                    return (
                      <div key={bal.areaId} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Icon name={bal.areaIcon} size={12} style={{ color: bal.areaColor }} />
                            <span>{bal.areaName}</span>
                          </span>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: bal.areaColor }}>
                            {bal.percentage}%
                          </span>
                        </div>
                        <div className="progress-bar" style={{ height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.03)' }}>
                          <div 
                            className="progress-bar__fill" 
                            style={{ 
                              width: `${bal.percentage}%`, 
                              backgroundColor: bal.areaColor,
                              height: '100%',
                              borderRadius: '2px'
                            }} 
                          />
                        </div>
                      </div>
                    );
                  })}
                  {neglectedAreas.length > 0 && (
                    <div style={{ 
                      marginTop: '12px', 
                      display: 'flex', 
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.75rem',
                      color: 'var(--accent-warning)'
                    }}>
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <div style={{ lineHeight: '1.3' }}>
                        <strong>Atenção:</strong>{' '}
                        {neglectedAreas.map((a, idx) => (
                          <span key={a.areaId} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', margin: '0 2px' }}>
                            <Icon name={a.areaIcon} size={10} style={{ color: a.areaColor }} />
                            <span>{a.areaName}{idx < neglectedAreas.length - 1 ? ', ' : ''}</span>
                          </span>
                        ))}
                        {' '}está negligenciado.
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* 10. Missions Card (Missões) */}
          {showMissions && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '450ms' }}>
              <Card 
                className="bento-card bento-card--missions bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Award size={16} style={{ color: 'var(--accent-warning)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Missões</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, justifyContent: 'center' }}>
                  {missions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '12px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      Carregando...
                    </div>
                  ) : (
                    missions.slice(0, 2).map(mission => {
                      const pct = Math.round((mission.progress / mission.target) * 100);
                      return (
                        <div key={mission.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <div style={{ 
                                fontSize: '0.8rem', 
                                fontWeight: 700, 
                                color: mission.completed ? 'var(--accent-success)' : 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}>
                                {mission.completed && <Check size={12} strokeWidth={3} style={{ color: 'var(--accent-success)' }} />}
                                {mission.title}
                              </div>
                            </div>
                            <Badge variant={mission.completed ? 'completed' : 'secondary'} style={{ fontSize: '0.6rem', padding: '1px 4px' }}>
                              {mission.progress}/{mission.target}
                            </Badge>
                          </div>
                          <ProgressBar progress={pct} size="sm" color={mission.completed ? 'success' : 'primary'} />
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* 11. Comparison Card (Desempenho) */}
          {showComparison && weeklyComparison && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '500ms' }}>
              <Card 
                className="bento-card bento-card--comparison bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <TrendingUp size={16} style={{ color: 'var(--accent-primary-light)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Desempenho</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'center' }}>
                  {/* Focus Minutes */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 600 }}>Foco</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{weeklyComparison.thisWeekFocusMinutes} min</div>
                    </div>
                    <Badge variant={weeklyComparison.focusDelta >= 0 ? 'completed' : 'missed'} style={{ fontSize: '0.65rem' }}>
                      {weeklyComparison.focusDelta >= 0 ? '+' : ''}{weeklyComparison.focusPct}%
                    </Badge>
                  </div>

                  {/* Routine Blocks */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 600 }}>Blocos</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{weeklyComparison.thisWeekBlocks} conc.</div>
                    </div>
                    <Badge variant={weeklyComparison.blocksDelta >= 0 ? 'completed' : 'missed'} style={{ fontSize: '0.65rem' }}>
                      {weeklyComparison.blocksDelta >= 0 ? '+' : ''}{weeklyComparison.blocksPct}%
                    </Badge>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* 12. Remaining Card (Restante do Dia) */}
          {tracking.remainingBlocks.length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '550ms' }}>
              <Card 
                className="bento-card bento-card--remaining bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <ListChecks size={16} style={{ color: 'var(--text-secondary)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Restante do Dia</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', flex: 1 }}>
                  {tracking.remainingBlocks.map((block) => (
                    <div key={block.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 8px', background: 'rgba(255,255,255,0.01)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', color: BLOCK_TYPE_CONFIG[block.type]?.color }}>
                        <Icon name={BLOCK_TYPE_CONFIG[block.type]?.emoji || 'HelpCircle'} size={14} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {block.title}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          {block.startTime} — {block.endTime}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* 13. Completed Card (Concluídas) */}
          {tracking.pastBlocks.length > 0 && (
            <div className="bento-card-tilt-wrapper scroll-reveal" style={{ gridColumn: 'span 1', transitionDelay: '600ms' }}>
              <Card 
                className="bento-card bento-card--completed bento-card--tilt wabi-sabi-handdrawn" 
                style={{ padding: '20px' }}
                onMouseMove={tilt.onMouseMove}
                onMouseLeave={tilt.onMouseLeave}
              >
                <div className="bento-card-hologram" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Clock size={16} style={{ color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Concluídas</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', flex: 1 }}>
                  {tracking.pastBlocks.map((block) => (
                    <div 
                      key={block.id} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        padding: '6px 8px', 
                        background: 'rgba(255,255,255,0.01)', 
                        borderRadius: '6px', 
                        border: '1px solid var(--border)',
                        opacity: block.status === 'completed' ? 0.7 : 0.5 
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        <span style={{ display: 'flex', alignItems: 'center' }}>
                          <Icon name={BLOCK_TYPE_CONFIG[block.type]?.emoji || 'HelpCircle'} size={14} />
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 500, fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {block.title}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {block.startTime}
                          </div>
                        </div>
                      </div>
                      <Badge variant={
                        block.status === 'completed'
                          ? 'completed'
                          : block.status === 'skipped'
                          ? 'skipped'
                          : block.status === 'missed'
                          ? 'missed'
                          : 'postponed'
                      } style={{ fontSize: '0.65rem', padding: '1px 4px' }}>
                        {block.status === 'completed'
                          ? 'Feito'
                          : block.status === 'skipped'
                          ? 'Pulado'
                          : block.status === 'missed'
                          ? 'Perdido'
                          : 'Adiado'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
