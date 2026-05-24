import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useHabitStore } from '../stores/habitStore';
import { Modal } from '../components/common/Modal';
import { db } from '../database/db';
import type { Habit, HabitFrequency, HabitLog } from '../types/habit';
import { Plus, Flame, Check, Trash2, Calendar, Award } from 'lucide-react';
import { format, subDays, startOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';
import { Icon } from '../components/ui/Icon';

const DAYS_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function HabitsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { habits, todayLogs, loadHabits, loadTodayLogs, addHabit, toggleHabit, incrementHabit, deleteHabit } = useHabitStore();
  const { areas, projects, loadAreas, loadProjects } = useLifeAreaStore();
  const [showForm, setShowForm] = useState(false);
  const [recentLogs, setRecentLogs] = useState<HabitLog[]>([]);

  // Trigger quick creation form if requested via URL search param (?create=true)
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowForm(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('create');
      setSearchParams(newParams);
    }
  }, [searchParams, setSearchParams]);

  // Generate date strings for the last 5 days
  const last5Days = React.useMemo(() => {
    return Array.from({ length: 5 }, (_, i) => {
      const d = subDays(new Date(), 4 - i);
      return {
        dateStr: format(d, 'yyyy-MM-dd'),
        label: format(d, 'd'),
        dayName: format(d, 'EEEEEE', { locale: ptBR }), // short day name (e.g. "S")
      };
    });
  }, []);

  // Last 10 days for both weekly goal calculations and history dots
  const last10Days = React.useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => {
      const d = subDays(new Date(), 9 - i);
      return format(d, 'yyyy-MM-dd');
    });
  }, []);

  useEffect(() => {
    loadHabits();
    loadTodayLogs();
    loadAreas();
    loadProjects();
  }, [loadHabits, loadTodayLogs, loadAreas, loadProjects]);

  // Load actual logs for the last 10 days from Dexie
  useEffect(() => {
    db.habitLogs
      .where('date')
      .anyOf(last10Days)
      .toArray()
      .then((logs) => {
        setRecentLogs(logs);
      })
      .catch((err) => console.error('Erro ao buscar logs de hábitos:', err));
  }, [todayLogs, last10Days]);

  // Helper to count completions for a habit in the current week (Mon-Sun)
  const getWeeklyCompletions = (habitId: string) => {
    const mon = startOfWeek(new Date(), { weekStartsOn: 1 });
    const weekDates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      return format(d, 'yyyy-MM-dd');
    });
    return recentLogs.filter(l => l.habitId === habitId && weekDates.includes(l.date) && l.completed).length;
  };

  const todayDow = new Date().getDay();
  const todayHabits = habits.filter((h) => h.daysOfWeek.includes(todayDow));
  const completedToday = todayHabits.filter((h) => {
    const log = todayLogs.find((l) => l.habitId === h.id);
    return log?.completed;
  }).length;

  const handleSave = async (data: HabitFormData) => {
    await addHabit({
      title: data.title,
      description: data.description,
      frequency: data.frequency,
      daysOfWeek: data.daysOfWeek,
      targetCount: data.targetCount,
      weeklyTarget: data.weeklyTarget,
      color: data.color,
      icon: data.icon,
      lifeAreaId: data.lifeAreaId,
      projectId: data.projectId,
    });
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir este hábito e seu histórico?')) {
      await deleteHabit(id);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-header__title">Hábitos</h1>
          <p className="page-header__subtitle">
            {completedToday} de {todayHabits.length} programados concluídos hoje
          </p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowForm(true)}>
          <Plus size={18} />
          Novo Hábito
        </button>
      </div>

      {/* Progress Bar */}
      {todayHabits.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <div className="progress-bar progress-bar--lg" style={{ marginBottom: '8px' }}>
            <div
              className="progress-bar__fill"
              style={{
                width: `${todayHabits.length > 0 ? (completedToday / todayHabits.length) * 100 : 0}%`,
                background: 'var(--gradient-success)',
              }}
            />
          </div>
        </div>
      )}

      {habits.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state__emoji">
              <Icon name="RefreshCw" size={48} style={{ color: 'var(--accent-primary-light)' }} />
            </div>
            <div className="empty-state__title">Nenhum hábito cadastrado</div>
            <div className="empty-state__text">
              Crie novos hábitos para acompanhar seu progresso diário e construir consistência.
            </div>
          </div>
        </div>
      ) : (
        <div className="habit-grid">
          {habits.map((habit) => {
            const log = todayLogs.find((l) => l.habitId === habit.id);
            const isCompleted = log?.completed || false;
            const currentCount = log?.count || 0;
            const isToday = habit.daysOfWeek.includes(todayDow);

            return (
              <div
                key={habit.id}
                className={`card habit-card ${isCompleted ? 'habit-card--completed' : ''}`}
                style={{ opacity: isToday ? 1 : 0.8 }}
                onClick={() => {
                  if (!isToday) return;
                  if (habit.targetCount > 1) {
                    incrementHabit(habit.id);
                  } else {
                    toggleHabit(habit.id);
                  }
                }}
              >
                <div className="habit-card__header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div className="habit-card__icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.05)', color: 'var(--accent-primary-light)' }}>
                    <Icon name={habit.icon || 'Pin'} size={22} />
                  </div>
                  <span
                    className="habit-card__streak"
                    style={{
                      color: habit.currentStreak > 0 ? 'var(--accent-warning)' : 'var(--text-muted)',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Flame
                      size={18}
                      style={{
                        fill: habit.currentStreak > 0 ? 'var(--accent-warning)' : 'transparent',
                        animation: habit.currentStreak > 0 ? 'pulse-dot 1.5s infinite' : 'none',
                      }}
                    />
                    {habit.currentStreak} {habit.frequency === 'weekly' ? 'sem' : 'dias'}
                  </span>
                </div>

                <div className="habit-card__title" style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '8px' }}>
                  {habit.title}
                </div>
                
                {habit.frequency === 'weekly' && habit.weeklyTarget && (
                  <div style={{ marginTop: '8px', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      <span>Progresso Semanal</span>
                      <span style={{ fontWeight: 700 }}>
                        {getWeeklyCompletions(habit.id)}/{habit.weeklyTarget}
                      </span>
                    </div>
                    <div className="progress-bar" style={{ height: '6px' }}>
                      <div
                        className="progress-bar__fill"
                        style={{
                          width: `${Math.min((getWeeklyCompletions(habit.id) / habit.weeklyTarget) * 100, 100)}%`,
                          background: getWeeklyCompletions(habit.id) >= habit.weeklyTarget ? 'var(--gradient-success)' : 'var(--gradient-hero)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Life Area & Project Badges */}
                {(habit.lifeAreaId || habit.projectId) && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                    {habit.lifeAreaId && (() => {
                      const area = areas.find(a => a.id === habit.lifeAreaId);
                      if (!area) return null;
                      return (
                        <span style={{ 
                          fontSize: '0.65rem', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          backgroundColor: `${area.color}20`, 
                          color: area.color,
                          border: `1px solid ${area.color}40`,
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}>
                          <Icon name={area.icon || 'HelpCircle'} size={10} />
                          <span>{area.name}</span>
                        </span>
                      );
                    })()}
                    {habit.projectId && (() => {
                      const proj = projects.find(p => p.id === habit.projectId);
                      if (!proj) return null;
                      return (
                        <span style={{ 
                          fontSize: '0.65rem', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          backgroundColor: 'rgba(255, 255, 255, 0.05)', 
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border)',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}>
                          <span>{proj.name}</span>
                        </span>
                      );
                    })()}
                  </div>
                )}

                {/* Progress bar for count habit */}
                {habit.targetCount > 1 && (
                  <div className="habit-card__progress" style={{ margin: '12px 0' }}>
                    <div className="progress-bar" style={{ flex: 1, height: '6px' }}>
                      <div
                        className="progress-bar__fill"
                        style={{
                          width: `${Math.min((currentCount / habit.targetCount) * 100, 100)}%`,
                          background: isCompleted ? 'var(--gradient-success)' : 'var(--gradient-hero)',
                        }}
                      />
                    </div>
                    <span className="habit-card__count" style={{ fontWeight: 700 }}>
                      {currentCount}/{habit.targetCount}
                    </span>
                  </div>
                )}

                {/* 5-Day Gamification Dot Grid */}
                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Últimos 5 dias:
                  </div>
                  <div className="habit-history">
                    {last5Days.map((day) => {
                      const dayLog = recentLogs.find((l) => l.habitId === habit.id && l.date === day.dateStr);
                      const done = dayLog?.completed || false;
                      const hasLogs = !!dayLog;

                      return (
                        <div
                          key={day.dateStr}
                          className={`habit-history__dot ${
                            done ? 'habit-history__dot--done' : hasLogs ? 'habit-history__dot--missed' : 'habit-history__dot--pending'
                          }`}
                          title={`${day.dateStr} ${done ? '(Concluído)' : '(Não feito)'}`}
                        >
                          <span style={{ fontSize: '0.6rem' }}>{day.dayName}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Scheduled Days Badge Row */}
                <div style={{ display: 'flex', gap: '4px', marginTop: '16px' }}>
                  {DAYS_LABELS.map((label, i) => (
                    <span
                      key={i}
                      style={{
                        fontSize: '0.6rem',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: habit.daysOfWeek.includes(i)
                          ? 'var(--accent-primary-glow)'
                          : 'transparent',
                        color: habit.daysOfWeek.includes(i)
                          ? 'var(--accent-primary-light)'
                          : 'var(--text-muted)',
                        fontWeight: 700,
                      }}
                    >
                      {label}
                    </span>
                  ))}
                </div>

                {/* Delete button overlay on hover */}
                <button
                  className="btn btn--ghost btn--icon-sm"
                  style={{ position: 'absolute', top: '12px', right: '12px', color: 'var(--accent-danger)' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(habit.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <HabitFormModal isOpen={showForm} onClose={() => setShowForm(false)} onSave={handleSave} />
    </div>
  );
}

interface HabitFormData {
  title: string;
  description: string;
  frequency: HabitFrequency;
  daysOfWeek: number[];
  targetCount: number;
  weeklyTarget?: number;
  color: string;
  icon: string;
  lifeAreaId?: string;
  projectId?: string;
}

function HabitFormModal({ isOpen, onClose, onSave }: { isOpen: boolean; onClose: () => void; onSave: (d: HabitFormData) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [targetCount, setTargetCount] = useState(1);
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [icon, setIcon] = useState('Pin');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [projectId, setProjectId] = useState('');

  const { areas, loadAreas, projects, loadProjects } = useLifeAreaStore();

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setFrequency('daily');
      setDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
      setTargetCount(1);
      setWeeklyTarget(3);
      setIcon('Pin');
      setLifeAreaId('');
      setProjectId('');
      loadAreas();
      loadProjects();
    }
  }, [isOpen, loadAreas, loadProjects]);

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLifeAreaId(e.target.value);
    setProjectId('');
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = () => {
    if (!title.trim()) return;
    onSave({ 
      title, 
      description, 
      frequency, 
      daysOfWeek: frequency === 'weekly' ? [0, 1, 2, 3, 4, 5, 6] : daysOfWeek, 
      targetCount, 
      weeklyTarget: frequency === 'weekly' ? weeklyTarget : undefined,
      color: '#d4a373', 
      icon,
      lifeAreaId: lifeAreaId || undefined,
      projectId: projectId || undefined,
    });
  };

  const ICONS = ['Pin', 'Droplet', 'BookOpen', 'Heart', 'Dumbbell', 'Target', 'Pill', 'Leaf', 'Palette', 'Laptop', 'Flame', 'Moon', 'Coins', 'Smile', 'Coffee', 'Users'];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Novo Hábito"
      footer={
        <>
          <button className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" onClick={handleSubmit}>Criar Hábito</button>
        </>
      }
    >
      <div className="form-group">
        <label className="form-label">Escolha um Ícone</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '8px' }}>
          {ICONS.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIcon(i)}
              style={{
                padding: '10px',
                borderRadius: '10px',
                border: icon === i ? '2px solid var(--accent-primary)' : '2px solid var(--border)',
                background: icon === i ? 'var(--accent-primary-glow)' : 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: icon === i ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                transition: 'all 0.2s ease',
              }}
              title={i}
            >
              <Icon name={i} size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Título</label>
        <input className="form-input" type="text" placeholder="Ex: Ler 10 páginas de livro" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </div>
      
      <div className="form-group">
        <label className="form-label">Frequência</label>
        <select
          className="form-input"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
        >
          <option value="daily">Dias específicos da semana</option>
          <option value="weekly">Meta semanal flexível (ex: 3x na semana)</option>
        </select>
      </div>

      {frequency === 'weekly' ? (
        <div className="form-group">
          <label className="form-label">Meta Semanal (quantas vezes na semana?)</label>
          <input
            className="form-input"
            type="number"
            min={1}
            max={7}
            value={weeklyTarget}
            onChange={(e) => setWeeklyTarget(Math.min(7, Math.max(1, parseInt(e.target.value) || 1)))}
          />
        </div>
      ) : null}

      <div className="form-group">
        <label className="form-label">Meta Diária por execução (repetições no mesmo dia)</label>
        <input className="form-input" type="number" min={1} max={100} value={targetCount} onChange={(e) => setTargetCount(parseInt(e.target.value) || 1)} />
      </div>

      <div className="form-row" style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Área de Vida (opcional)</label>
          <select
            className="form-input"
            value={lifeAreaId}
            onChange={handleAreaChange}
          >
            <option value="">-- Nenhuma --</option>
            {areas.map(a => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Projeto (opcional)</label>
          <select
            className="form-input"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            disabled={!lifeAreaId}
          >
            <option value="">-- Nenhum --</option>
            {projects.filter(p => p.lifeAreaId === lifeAreaId).map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {frequency !== 'weekly' && (
        <div className="form-group">
          <label className="form-label">Dias da Semana Programados</label>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {DAYS_LABELS.map((label, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleDay(i)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  border: daysOfWeek.includes(i)
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border)',
                  background: daysOfWeek.includes(i)
                    ? 'var(--accent-primary-glow)'
                    : 'transparent',
                  color: daysOfWeek.includes(i) ? 'var(--accent-primary-light)' : 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
