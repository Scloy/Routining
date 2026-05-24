import React, { useEffect, useMemo, useState } from 'react';
import { useRoutineStore } from '../stores/routineStore';
import { useTaskStore } from '../stores/taskStore';
import { useHabitStore } from '../stores/habitStore';
import { useFocusStore } from '../stores/focusStore';
import { useInsightsStore } from '../stores/insightsStore';
import { useGoalStore } from '../stores/useGoalStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useRoutineBuildStore } from '../stores/useRoutineBuildStore';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';
import { useStreakStore } from '../stores/streakStore';
import { useLifeBalanceInsights } from '../hooks/useLifeBalanceInsights';
import { generateRecommendations } from '../utils/recommendations';
import { db } from '../database/db';
import type { HabitLog } from '../types/habit';
import type { BuildComparison } from '../types/routineBuild';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  BarChart3, 
  Clock, 
  Target, 
  Flame, 
  Lightbulb, 
  Award, 
  Lock, 
  Zap,
  Sparkles,
  BookOpen,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Compass,
  LayoutGrid,
  Check
} from 'lucide-react';
import { Icon } from '../components/ui/Icon';

const DAYS_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function ReportsPage() {
  const { blocks, loadBlocks } = useRoutineStore();
  const { tasks, loadTasks } = useTaskStore();
  const { habits, loadHabits } = useHabitStore();
  const { sessions, loadSessions } = useFocusStore();
  const { goals, loadGoals, updateGoal } = useGoalStore();
  const { 
    totalXP, 
    currentLevel, 
    nextLevelXP, 
    achievements, 
    loadInsights,
    earnXP
  } = useInsightsStore();

  const { settings, loadSettings } = useSettingsStore();
  const { builds, loadBuilds, compareTwoBuilds } = useRoutineBuildStore();
  const { areas, loadAreas } = useLifeAreaStore();
  const { currentStreak, loadStreak } = useStreakStore();

  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);

  // Build comparison states
  const [buildAId, setBuildAId] = useState<string>('');
  const [buildBId, setBuildBId] = useState<string>('');
  const [comparisonResults, setComparisonResults] = useState<BuildComparison[]>([]);

  // Guided Review states
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewPace, setReviewPace] = useState<'slow' | 'balanced' | 'fast'>('balanced');
  const [reviewEnergy, setReviewEnergy] = useState<'low' | 'normal' | 'high'>('normal');
  const [reviewThoughts, setReviewThoughts] = useState('');
  const [goalAdjustment, setGoalAdjustment] = useState<'increase' | 'decrease' | 'keep'>('keep');
  const [lastReviewDate, setLastReviewDate] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Hook for life balance insights
  const { areaBalances, neglectedAreas } = useLifeBalanceInsights(blocks, areas);

  useEffect(() => {
    const reflections = JSON.parse(localStorage.getItem('guided_reflections') || '[]');
    if (reflections.length > 0) {
      setLastReviewDate(reflections[reflections.length - 1].date);
    }
  }, [showReviewModal]);

  useEffect(() => {
    if (buildAId && buildBId) {
      compareTwoBuilds(buildAId, buildBId).then(setComparisonResults);
    } else {
      setComparisonResults([]);
    }
  }, [buildAId, buildBId, compareTwoBuilds]);

  useEffect(() => {
    loadBlocks();
    loadTasks();
    loadHabits();
    loadSessions();
    loadInsights();
    loadGoals();
    loadSettings();
    loadBuilds();
    loadAreas();
    loadStreak();
    
    db.habitLogs.toArray().then(logs => {
      setHabitLogs(logs);
    });
  }, [loadBlocks, loadTasks, loadHabits, loadSessions, loadInsights, loadGoals, loadSettings, loadBuilds, loadAreas, loadStreak]);

  const handleSaveReview = async () => {
    // 1. Adjust active goals
    const activeGoals = goals.filter(g => g.status === 'active');
    for (const goal of activeGoals) {
      let newVal = goal.targetValue;
      if (goalAdjustment === 'increase') {
        newVal = Math.round(goal.targetValue * 1.1);
      } else if (goalAdjustment === 'decrease') {
        newVal = Math.round(goal.targetValue * 0.9);
      }
      await updateGoal(goal.id, { targetValue: newVal });
    }

    // 2. Save reflection
    const savedReviews = JSON.parse(localStorage.getItem('guided_reflections') || '[]');
    const newReview = {
      date: new Date().toISOString().split('T')[0],
      pace: reviewPace,
      energy: reviewEnergy,
      thoughts: reviewThoughts,
      adjusted: goalAdjustment
    };
    localStorage.setItem('guided_reflections', JSON.stringify([...savedReviews, newReview]));

    // 3. Award XP
    await earnXP(50, 'Revisão Mensal Guiada concluída! +50 XP');

    // 4. Success state & reset
    setSuccessMessage('Sua revisão foi registrada com sucesso e suas metas foram ajustadas!');
    setReviewThoughts('');
    setReviewPace('balanced');
    setReviewEnergy('normal');
    setGoalAdjustment('keep');
    
    // Auto hide success message and close modal
    setTimeout(() => {
      setSuccessMessage(null);
      setShowReviewModal(false);
    }, 2500);
  };

  const stats = useMemo(() => {
    const completedBlocks = blocks.filter((b) => b.status === 'completed').length;
    const totalBlocks = blocks.length;
    const completionRate = totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;

    const completedTasks = tasks.filter((t) => t.status === 'completed').length;
    const totalTasks = tasks.length;

    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const totalFocusMinutes = completedSessions.reduce((acc, s) => acc + Math.round(s.elapsed / 60), 0);

    // Distractions
    const distractionFreeSessions = completedSessions.filter(s => !s.distractionCount || s.distractionCount === 0).length;
    const totalDistractions = completedSessions.reduce((acc, s) => acc + (s.distractionCount || 0), 0);
    const avgDistractions = completedSessions.length > 0 ? (totalDistractions / completedSessions.length).toFixed(1) : '0.0';

    return {
      completedBlocks,
      totalBlocks,
      completionRate,
      completedTasks,
      totalTasks,
      totalFocusMinutes,
      totalHabits: habits.length,
      totalSessions: completedSessions.length,
      distractionFreeSessions,
      avgDistractions,
    };
  }, [blocks, tasks, habits, sessions]);

  // Simulate weekly data for the chart
  const weeklyData = useMemo(() => {
    return DAYS_LABELS.map((label, i) => {
      const dayBlocks = blocks.filter((b) => {
        const d = new Date(b.date);
        return d.getDay() === i;
      });
      const completed = dayBlocks.filter((b) => b.status === 'completed').length;
      return { label, completed, total: dayBlocks.length };
    });
  }, [blocks]);

  // Find habit with highest streak
  const bestHabit = useMemo(() => {
    if (habits.length === 0) return null;
    return habits.reduce((prev, current) => (prev.currentStreak > current.currentStreak) ? prev : current);
  }, [habits]);

  // Generate recommendations using the algorithm
  const recommendations = useMemo(() => {
    return generateRecommendations(
      blocks,
      habits,
      habitLogs,
      sessions.filter(s => s.status === 'completed').length
    );
  }, [blocks, habits, habitLogs, sessions]);

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'routine':
        return <Clock size={18} style={{ color: 'var(--accent-primary-light)' }} />;
      case 'habit':
        return <Flame size={18} style={{ color: 'var(--accent-danger)' }} />;
      case 'focus':
        return <Target size={18} style={{ color: 'var(--accent-secondary-light)' }} />;
      default:
        return <Sparkles size={18} style={{ color: 'var(--accent-warning)' }} />;
    }
  };

  const getRecommendationTypeLabel = (type: string) => {
    switch (type) {
      case 'routine': return 'Rotina';
      case 'habit': return 'Hábito';
      case 'focus': return 'Foco';
      default: return 'Produtividade';
    }
  };

  const getImpactBadgeVariant = (impact: 'high' | 'medium' | 'low') => {
    switch (impact) {
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'secondary';
    }
  };

  const getImpactLabel = (impact: 'high' | 'medium' | 'low') => {
    switch (impact) {
      case 'high': return 'Alto Impacto';
      case 'medium': return 'Médio Impacto';
      case 'low': return 'Baixo Impacto';
    }
  };

  const isCorridor = settings.experienceMode === 'corridor';

  if (isCorridor) {
    return (
      <div className="page-container">
        <div className="page-header" style={{ marginBottom: '32px' }}>
          <h1 className="page-header__title" style={{ fontSize: '1.75rem', fontWeight: 700 }}>Resumo Semanal</h1>
          <p className="page-header__subtitle">Visualização simplificada da sua consistência e foco</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Main Grid for Compact mode */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
            {/* Completed Blocks */}
            <Card variant="glass" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                background: 'var(--gradient-hero)',
                borderRadius: '12px',
                padding: '12px',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Check size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Blocos Concluídos</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{stats.completedBlocks}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary-light)' }}>De {stats.totalBlocks} totais nesta semana</div>
              </div>
            </Card>

            {/* Focus Minutes */}
            <Card variant="glass" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #2bcbba 0%, #0fb9b1 100%)',
                borderRadius: '12px',
                padding: '12px',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Clock size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tempo de Foco</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{stats.totalFocusMinutes} min</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary-light)' }}>Em {stats.totalSessions} sessões concluídas</div>
              </div>
            </Card>

            {/* Streak */}
            <Card variant="glass" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                background: 'var(--gradient-warm)',
                borderRadius: '12px',
                padding: '12px',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Flame size={24} fill="#fff" />
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Sequência Atual</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{currentStreak} dias</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-warning)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Icon name="Flame" size={12} color="var(--accent-warning)" />
                  <span>Consistência inabalável</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Simple Weekly Bar chart in Compact mode */}
          <Card className="report-chart" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <BarChart3 size={18} style={{ color: 'var(--accent-primary-light)' }} />
                Consistência Diária
              </h3>
            </div>
            
            <div className="report-chart__bars" style={{ height: '180px', display: 'flex', alignItems: 'flex-end', gap: '12px', padding: '0 8px' }}>
              {weeklyData.map((day, i) => (
                <div key={i} className="report-chart__bar" style={{ height: '100%' }}>
                  <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                    {day.completed}/{day.total}
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '30px',
                      height: '120px',
                      background: 'var(--bg-elevated)',
                      borderRadius: 'var(--radius-sm)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      position: 'relative',
                      border: '1px solid var(--border)'
                    }}
                  >
                    {day.total > 0 && (
                      <div
                        className="report-chart__bar-fill"
                        style={{
                          height: `${(day.completed / day.total) * 100}%`,
                          width: '100%',
                          background: day.completed === day.total && day.total > 0
                            ? 'var(--gradient-success)'
                            : 'var(--gradient-hero)',
                          transition: 'height 0.6s ease'
                        }}
                      />
                    )}
                  </div>
                  <span className="report-chart__bar-label" style={{ marginTop: '6px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <h1 className="page-header__title" style={{ fontSize: '1.75rem', fontWeight: 700 }}>Relatórios & Progresso</h1>
        <p className="page-header__subtitle">Acompanhe suas estatísticas, nível de foco e conquistas desbloqueadas</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* Card de Nível & XP */}
        <Card variant="glass" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                background: 'var(--gradient-hero)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: 'var(--shadow-sm)',
              }}>
                <Award size={36} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Nível {currentLevel}</h2>
                  <Badge variant="primary">Explorador de Rotina</Badge>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px', margin: 0 }}>
                  Ganha XP concluindo tarefas, hábitos e sessões de foco!
                </p>
              </div>
            </div>
            <div style={{ flex: '1 1 300px', maxWidth: '400px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Progresso do Nível</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{totalXP} / {nextLevelXP} XP</span>
              </div>
              <ProgressBar progress={Math.round((totalXP / nextLevelXP) * 100)} size="lg" color="primary" />
            </div>
          </div>
        </Card>

        {/* Card da Revisão Mensal Guiada */}
        <Card variant="glass" style={{ 
          padding: '24px', 
          background: 'linear-gradient(135deg, rgba(var(--accent-primary-rgb), 0.08) 0%, var(--bg-surface) 100%)',
          border: '1.5px solid rgba(var(--accent-primary-rgb), 0.25)',
          boxShadow: 'var(--shadow-md)',
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 300px' }}>
              <div style={{
                background: 'var(--gradient-hero)',
                borderRadius: '12px',
                width: '48px',
                height: '48px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: 'var(--shadow-sm)',
                flexShrink: 0,
              }}>
                <BookOpen size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Revisão Guiada</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px', margin: 0, lineHeight: 1.4 }}>
                  Avalie seu ritmo de produtividade e energia. Ajuste automaticamente suas metas de foco, hábitos e rotinas em +/- 10% para otimizar seus resultados.
                </p>
                {lastReviewDate && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--accent-success)', display: 'block', marginTop: '4px', fontWeight: 600 }}>
                    ✓ Última revisão registrada em: {new Date(lastReviewDate).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            <div>
              <Button onClick={() => setShowReviewModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                Iniciar Revisão
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </Card>

        {/* Grid de Seções de Estatísticas */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          
          <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Consistência Geral
              </h3>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '16px 0' }}>
                <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{stats.completionRate}%</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>de conclusão</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Blocos Concluídos:</span>
                <span style={{ fontWeight: 600 }}>{stats.completedBlocks} / {stats.totalBlocks}</span>
              </div>
              <ProgressBar progress={stats.completionRate} size="sm" color={stats.completionRate >= 80 ? 'success' : 'warning'} />
            </div>
          </Card>

          <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Foco & Produtividade
              </h3>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '16px 0' }}>
                <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{stats.totalFocusMinutes}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>minutos de foco</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Sessões de Foco:</span>
                <span style={{ fontWeight: 600 }}>{stats.totalSessions} sessões</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tarefas Concluídas:</span>
                <span style={{ fontWeight: 600 }}>{stats.completedTasks} / {stats.totalTasks}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Média de Distrações:</span>
                <span style={{ fontWeight: 600, color: Number(stats.avgDistractions) > 2 ? 'var(--accent-warning)' : 'var(--accent-success)' }}>
                  {stats.avgDistractions} / sess
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Foco Sem Distrações:</span>
                <span style={{ fontWeight: 600, color: 'var(--accent-success)' }}>
                  {stats.distractionFreeSessions} ({stats.totalSessions > 0 ? Math.round((stats.distractionFreeSessions / stats.totalSessions) * 100) : 0}%)
                </span>
              </div>
            </div>
          </Card>

          <Card style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Sequência de Hábitos
              </h3>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '16px 0' }}>
                <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                  {bestHabit ? bestHabit.currentStreak : 0}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>dias seguidos</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Melhor Hábito:</span>
                <span style={{ fontWeight: 600, color: bestHabit ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {bestHabit ? bestHabit.title : 'Nenhum ativo'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Hábitos Cadastrados:</span>
                <span style={{ fontWeight: 600 }}>{stats.totalHabits} hábitos</span>
              </div>
            </div>
          </Card>

        </div>

        {/* Mapa de Equilíbrio de Vida */}
        <Card style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Compass size={18} style={{ color: 'var(--accent-primary-light)' }} />
              Mapa de Equilíbrio de Vida
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Tempo investido por área de vida
            </span>
          </div>

          {areaBalances.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', textAlign: 'center', padding: '16px 0', margin: 0 }}>
              Defina áreas de vida nas configurações e conclua blocos de rotina para ver a distribuição do seu tempo.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Stacked bar representing the time distribution */}
              <div style={{ 
                height: '6px', 
                width: '100%', 
                backgroundColor: 'rgba(255,255,255,0.03)', 
                borderRadius: '3px', 
                overflow: 'hidden', 
                display: 'flex',
                border: 'none'
              }}>
                {areaBalances.map((entry) => {
                  if (entry.totalMinutes === 0) return null;
                  return (
                    <div 
                      key={entry.areaId} 
                      style={{ 
                        height: '100%', 
                        width: `${entry.percentage}%`, 
                        backgroundColor: entry.areaColor,
                        transition: 'width 0.5s ease',
                      }}
                      title={`${entry.areaName}: ${entry.percentage}% (${Math.round(entry.totalMinutes / 60)}h)`}
                    />
                  );
                })}
              </div>

              {/* Area Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                {areaBalances.map((entry) => {
                  const hours = (entry.totalMinutes / 60).toFixed(1);
                  const isNeglected = neglectedAreas.some(n => n.areaId === entry.areaId);
                  const completionRate = entry.totalBlocks > 0 
                    ? Math.round((entry.completedBlocks / entry.totalBlocks) * 100)
                    : 0;
                  
                  // Show trend icon based on completion rate
                  const isHighPerformance = completionRate >= 70;

                  return (
                    <div 
                      key={entry.areaId} 
                      style={{ 
                        padding: '16px', 
                        background: 'transparent', 
                        borderRadius: 'var(--radius-md)', 
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        transition: 'all 0.3s ease',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Icon name={entry.areaIcon} size={20} style={{ color: entry.areaColor }} />
                          <div>
                            <h4 style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0, color: 'var(--text-primary)' }}>
                              {entry.areaName}
                            </h4>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {entry.totalBlocks} bloco(s) planejado(s)
                            </span>
                          </div>
                        </div>

                        {entry.totalBlocks > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: isHighPerformance ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                            {isHighPerformance ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                            <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{completionRate}%</span>
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '4px' }}>
                        <div>
                          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{hours}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginLeft: '4px' }}>horas</span>
                        </div>
                        <span 
                          style={{ 
                            fontSize: '0.75rem', 
                            fontWeight: 600,
                            color: isNeglected ? 'var(--accent-danger)' : entry.areaColor
                          }}
                        >
                          {isNeglected ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Icon name="AlertTriangle" size={12} color="var(--accent-danger)" />
                              <span>Negligenciado</span>
                            </span>
                          ) : `${entry.percentage}% do tempo`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>


        {/* Card Gráfico Semanal */}
        <Card className="report-chart" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <BarChart3 size={18} style={{ color: 'var(--accent-primary-light)' }} />
              Blocos Concluídos por Dia
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--bg-elevated)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>
              Últimos 7 dias
            </span>
          </div>
          
          <div className="report-chart__bars" style={{ height: '200px', display: 'flex', alignItems: 'flex-end', gap: '16px', padding: '0 8px' }}>
            {weeklyData.map((day, i) => (
              <div key={i} className="report-chart__bar" style={{ height: '100%' }}>
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', marginBottom: '6px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  {day.completed}/{day.total}
                </div>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '40px',
                    height: '140px',
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    position: 'relative',
                    border: '1px solid var(--border)'
                  }}
                >
                  {day.total > 0 && (
                    <div
                      className="report-chart__bar-fill"
                      style={{
                        height: `${(day.completed / day.total) * 100}%`,
                        width: '100%',
                        maxWidth: 'none',
                        borderRadius: 'var(--radius-sm)',
                        background: day.completed === day.total && day.total > 0
                          ? 'var(--gradient-success)'
                          : 'var(--gradient-hero)',
                        transition: 'height 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
                      }}
                    />
                  )}
                </div>
                <span className="report-chart__bar-label" style={{ marginTop: '8px', fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Comparar Builds de Rotina */}
        <Card style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <LayoutGrid size={18} style={{ color: 'var(--accent-secondary)' }} />
              Comparar Builds de Rotina
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Compare duas versões de rotina para analisar a carga de tempo
            </span>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px', lineHeight: 1.4, margin: 0 }}>
            Selecione duas "Builds" (versões da sua rotina) criadas nas configurações para comparar o tempo planejado de foco e a quantidade de blocos entre elas.
          </p>

          {builds.length < 2 ? (
            <div style={{ 
              padding: '24px', 
              textAlign: 'center', 
              background: 'var(--bg-elevated)', 
              borderRadius: 'var(--radius-md)', 
              border: '1px solid var(--border)',
              marginTop: '16px'
            }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                Crie pelo menos duas builds de rotina na aba "Builds" das Configurações para habilitar a comparação.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
              {/* Build Selectors */}
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    Versão A
                  </label>
                  <select
                    value={buildAId}
                    onChange={(e) => setBuildAId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <option value="">Selecione uma build...</option>
                    {builds.map(b => (
                      <option key={b.id} value={b.id}>{b.name} {b.active ? '(Ativa)' : ''}</option>
                    ))}
                  </select>
                </div>

                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    Versão B
                  </label>
                  <select
                    value={buildBId}
                    onChange={(e) => setBuildBId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <option value="">Selecione uma build...</option>
                    {builds.map(b => (
                      <option key={b.id} value={b.id}>{b.name} {b.active ? '(Ativa)' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Comparison Results */}
              {comparisonResults.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                  {comparisonResults.map((result) => {
                    const isFocus = result.metric === 'focusMinutes';
                    const title = isFocus ? 'Tempo Total de Foco Planejado' : 'Total de Blocos de Rotina';
                    const unit = isFocus ? ' min' : ' blocos';
                    const deltaLabel = result.delta > 0 
                      ? `+${result.delta}${unit}` 
                      : `${result.delta}${unit}`;
                    const deltaColor = result.delta > 0 
                      ? 'var(--accent-success)' 
                      : result.delta < 0 
                        ? 'var(--accent-danger)' 
                        : 'var(--text-muted)';

                    return (
                      <Card 
                        key={result.metric} 
                        variant="glass" 
                        style={{ 
                          padding: '20px', 
                          display: 'flex', 
                          flexDirection: 'column', 
                          gap: '12px',
                          border: '1px solid var(--border-light)' 
                        }}
                      >
                        <h4 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
                          {title}
                        </h4>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Versão A</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{result.buildAValue}{unit}</div>
                          </div>
                          
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4px 10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                            <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Diferença</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: deltaColor }}>{deltaLabel}</span>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Versão B</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{result.buildBValue}{unit}</div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Card Insights & Melhorias */}
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Lightbulb size={18} style={{ color: 'var(--accent-warning)' }} />
            Insights & Sugestões IA
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {recommendations.length > 0 ? (
              recommendations.map((recommendation) => (
                <div 
                  key={recommendation.id} 
                  style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    padding: '16px', 
                    background: 'var(--bg-elevated)', 
                    borderRadius: 'var(--radius-md)', 
                    border: '1px solid var(--border)',
                    alignItems: 'flex-start'
                  }}
                >
                  <div style={{ 
                    background: 'var(--bg-primary)', 
                    padding: '8px', 
                    borderRadius: 'var(--radius-sm)', 
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '2px'
                  }}>
                    {getRecommendationIcon(recommendation.type)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', margin: 0 }}>
                          {recommendation.title}
                        </h4>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                          • {getRecommendationTypeLabel(recommendation.type)}
                        </span>
                      </div>
                      <Badge variant={getImpactBadgeVariant(recommendation.impact)}>
                        {getImpactLabel(recommendation.impact)}
                      </Badge>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5, margin: 0 }}>
                      {recommendation.description}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', textAlign: 'center', padding: '16px 0', margin: 0 }}>
                Complete tarefas, blocos de rotina e sessões de foco para gerar insights sobre seu desempenho.
              </p>
            )}
          </div>
        </Card>

        {/* Conquistas (Achievements) */}
        <Card style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Award size={18} style={{ color: 'var(--accent-secondary)' }} />
            Conquistas ({achievements.filter(a => a.unlockedAt).length} / {achievements.length})
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
            {achievements.map((ach) => {
              const isUnlocked = !!ach.unlockedAt;
              return (
                <div 
                  key={ach.id} 
                  style={{ 
                    display: 'flex', 
                    gap: '12px', 
                    padding: '16px', 
                    background: isUnlocked ? 'rgba(0, 184, 148, 0.03)' : 'rgba(255, 255, 255, 0.01)', 
                    borderRadius: 'var(--radius-md)', 
                    border: isUnlocked ? '1px solid rgba(0, 184, 148, 0.15)' : '1px solid var(--border)',
                    alignItems: 'center',
                    opacity: isUnlocked ? 1 : 0.5,
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <div style={{ 
                    filter: isUnlocked ? 'none' : 'grayscale(100%)',
                    zIndex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '40px',
                    height: '40px',
                  }}>
                    <Icon name={ach.icon} size={28} color={isUnlocked ? 'var(--accent-primary-light)' : 'var(--text-muted)'} />
                  </div>
                  
                  <div style={{ flex: 1, zIndex: 1 }}>
                    <h4 style={{ 
                      fontWeight: 600, 
                      fontSize: '0.9rem', 
                      color: isUnlocked ? 'var(--text-primary)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      margin: 0
                    }}>
                      {ach.title}
                      {!isUnlocked && <Lock size={12} style={{ color: 'var(--text-muted)' }} />}
                    </h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px', lineHeight: 1.3, margin: 0 }}>
                      {ach.description}
                    </p>
                    <span style={{ 
                      fontSize: '0.75rem', 
                      fontWeight: 700, 
                      color: isUnlocked ? 'var(--accent-success)' : 'var(--text-muted)',
                      display: 'inline-block',
                      marginTop: '4px'
                    }}>
                      +{ach.xpReward} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

      </div>

      {showReviewModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px',
        }}>
          <Card variant="glass" style={{ 
            maxWidth: '560px', 
            width: '100%', 
            padding: '32px', 
            border: '1px solid rgba(255, 255, 255, 0.1)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={20} style={{ color: 'var(--accent-primary-light)' }} />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Revisão Periódica Guiada</h2>
              </div>
              <button 
                onClick={() => setShowReviewModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem' }}
              >
                ✕
              </button>
            </div>

            {successMessage ? (
              <div style={{ textAlign: 'center', padding: '32px 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                 <div style={{ 
                   background: 'rgba(255, 165, 0, 0.1)', 
                   borderRadius: '50%', 
                   padding: '16px', 
                   marginBottom: '16px',
                   display: 'inline-flex',
                   alignItems: 'center',
                   justifyContent: 'center',
                   boxShadow: 'none'
                 }}>
                   <Icon name="Trophy" size={48} color="var(--accent-warning)" />
                 </div>
                 <h3 style={{ color: 'var(--accent-success)', marginBottom: '8px', fontSize: '1.2rem', fontWeight: 700 }}>Parabéns!</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                  {successMessage}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.4', margin: 0 }}>
                  Dedique alguns minutos para refletir sobre sua jornada recente e calibrar seus objetivos.
                </p>

                {/* 1. Ritmo */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>
                    Como você se sentiu em relação ao ritmo das suas metas?
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {([
                      { val: 'slow', label: 'Muito Lento', icon: 'Snail' },
                      { val: 'balanced', label: 'Equilibrado', icon: 'Scale' },
                      { val: 'fast', label: 'Muito Acelerado', icon: 'Zap' },
                    ] as const).map(item => (
                      <button
                        key={item.val}
                        onClick={() => setReviewPace(item.val)}
                        style={{
                          flex: 1,
                          padding: '10px 4px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          background: reviewPace === item.val ? 'rgba(var(--accent-primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.02)',
                          border: reviewPace === item.val ? '1px solid var(--accent-primary-light)' : '1px solid rgba(255,255,255,0.05)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          color: reviewPace === item.val ? 'var(--accent-primary-light)' : 'var(--text-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <Icon name={item.icon} size={14} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Energia */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>
                    Qual foi o seu nível médio de energia e disposição?
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {([
                      { val: 'low', label: 'Baixo/Esgotado', icon: 'BatteryLow' },
                      { val: 'normal', label: 'Estável', icon: 'Battery' },
                      { val: 'high', label: 'Produtivo/Focado', icon: 'Flame' },
                    ] as const).map(item => (
                      <button
                        key={item.val}
                        onClick={() => setReviewEnergy(item.val)}
                        style={{
                          flex: 1,
                          padding: '10px 4px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          background: reviewEnergy === item.val ? 'rgba(var(--accent-primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.02)',
                          border: reviewEnergy === item.val ? '1px solid var(--accent-primary-light)' : '1px solid rgba(255,255,255,0.05)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          color: reviewEnergy === item.val ? 'var(--accent-primary-light)' : 'var(--text-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <Icon name={item.icon} size={14} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Reflexão Livre */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>
                    Reflexão livre: O que funcionou e o que pode melhorar?
                  </label>
                  <textarea
                    rows={3}
                    value={reviewThoughts}
                    onChange={(e) => setReviewThoughts(e.target.value)}
                    placeholder="Escreva aqui suas percepções..."
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: 'rgba(0,0,0,0.2)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                  />
                </div>

                {/* 4. Ajuste das Metas */}
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border)', padding: '16px', borderRadius: '12px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                    Recalibrar Metas Ativas (+/- 10%)
                  </label>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', lineHeight: '1.4', marginBottom: '12px' }}>
                    Selecione como quer ajustar os valores-alvo de todas as suas metas ativas com base no seu desempenho atual.
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {([
                      { val: 'increase', label: 'Desafio (+10% nos alvos)', desc: 'Ideal se você achou fácil atingir as metas', icon: 'TrendingUp', color: 'var(--accent-success)' },
                      { val: 'decrease', label: 'Consistência (-10% nos alvos)', desc: 'Recomendado se sentiu cansaço ou sobrecarga', icon: 'TrendingDown', color: 'var(--accent-danger)' },
                      { val: 'keep', label: 'Manter como está', desc: 'Preservar os valores-alvo atuais', icon: 'Minus', color: 'var(--text-muted)' },
                    ] as const).map(item => (
                      <div 
                        key={item.val}
                        onClick={() => setGoalAdjustment(item.val)}
                        style={{
                          padding: '10px 12px',
                          background: goalAdjustment === item.val ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'transparent',
                          border: '1px solid',
                          borderColor: goalAdjustment === item.val ? 'var(--accent-primary-light)' : 'rgba(255,255,255,0.05)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px'
                        }}
                      >
                        <div style={{
                          background: goalAdjustment === item.val ? 'rgba(255, 255, 255, 0.05)' : 'var(--bg-elevated)',
                          borderRadius: '8px',
                          width: '36px',
                          height: '36px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid var(--border)',
                          flexShrink: 0
                        }}>
                          <Icon name={item.icon} size={16} color={item.color} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: goalAdjustment === item.val ? 'var(--accent-primary-light)' : 'var(--text-primary)' }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {item.desc}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ações */}
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                  <Button variant="ghost" onClick={() => setShowReviewModal(false)}>Cancelar</Button>
                  <Button variant="success" onClick={handleSaveReview}>
                    Concluir Revisão (+50 XP)
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

