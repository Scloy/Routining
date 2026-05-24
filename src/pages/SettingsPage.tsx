import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettingsStore } from '../stores/settingsStore';
import { useAutomationStore } from '../stores/useAutomationStore';
import { useHabitStore } from '../stores/habitStore';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';
import { useRoutineBuildStore } from '../stores/useRoutineBuildStore';
import type { AppTheme, ExperienceProfile, FocusPlanSettings } from '../types/settings';
import type { AutomationEvent, AutomationAction } from '../types/automation';
import { 
  Settings, 
  Moon, 
  Sun, 
  Bell, 
  Volume2, 
  Clock, 
  Database, 
  Trash2, 
  Coffee, 
  Shield, 
  Sliders, 
  Plus, 
  Zap, 
  ArrowRight, 
  Play, 
  Check,
  BookOpen,
  Briefcase,
  Layers,
  Sparkles,
  GitBranch,
  Activity,
  FolderPlus,
  Trash,
  Trophy,
  Flower2,
  LayoutDashboard,
  RefreshCw
} from 'lucide-react';
import { db } from '../database/db';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';


export function SettingsPage() {
  const navigate = useNavigate();
  const { settings, loadSettings, updateSettings, updateFocusPlan, updateExperienceProfile } = useSettingsStore();
  const { habits, loadHabits } = useHabitStore();
  const { rules, loadRules, addRule, toggleRule, deleteRule } = useAutomationStore();
  const { areas, projects, loadAreas, loadProjects, addArea, deleteArea, addProject, deleteProject } = useLifeAreaStore();
  const { builds, loadBuilds, createBuildFromCurrent, activateBuild, deleteBuild, cloneBuild } = useRoutineBuildStore();

  const [activeTab, setActiveTab] = useState<'general' | 'focus' | 'automations' | 'areas_projects' | 'routine_builds'>('general');

  // New Automation Rule Builder states
  const [ruleName, setRuleName] = useState('');
  const [eventType, setEventType] = useState<AutomationEvent['type']>('focus_session_completed');
  const [eventMinMinutes, setEventMinMinutes] = useState(25);
  const [eventBlockType, setEventBlockType] = useState('work');
  const [eventHabitId, setEventHabitId] = useState('');
  const [actionType, setActionType] = useState<AutomationAction['type']>('complete_habit');
  const [actionHabitId, setActionHabitId] = useState('');
  const [actionTaskTitle, setActionTaskTitle] = useState('');
  const [actionTaskPriority, setActionTaskPriority] = useState('medium');

  // DND window temporary states
  const [dndStart, setDndStart] = useState('22:00');
  const [dndEnd, setDndEnd] = useState('07:00');

  // New Life Area / Projects states
  const [areaName, setAreaName] = useState('');
  const [areaColor, setAreaColor] = useState('#d4a373');
  const [areaIcon, setAreaIcon] = useState('BookOpen');

  const [projectAreaId, setProjectAreaId] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');

  // Routine Builds states
  const [buildName, setBuildName] = useState('');
  const [buildDesc, setBuildDesc] = useState('');

  useEffect(() => {
    loadSettings();
    loadRules();
    loadHabits();
    loadAreas();
    loadProjects();
    loadBuilds();
  }, [loadSettings, loadRules, loadHabits, loadAreas, loadProjects, loadBuilds]);

  const handleClearData = async () => {
    if (confirm('Tem certeza que deseja apagar todos os dados? Esta ação não pode ser desfeita.')) {
      await db.delete();
      window.location.reload();
    }
  };

  const handleResetOnboarding = async () => {
    if (confirm('Tem certeza que deseja reiniciar o onboarding inteligente? Seu nome e perfil serão redefinidos, mas suas tarefas/hábitos atuais serão preservados.')) {
      await updateSettings({ 
        hasCompletedOnboarding: false,
        userName: ''
      });
      navigate('/');
    }
  };

  const focusPlan: FocusPlanSettings = settings.focusPlan || {
    sessionsPerDayTarget: 4,
    focusMinutesPerSession: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesUntilLongBreak: 4,
    doNotDisturbWindows: []
  };

  const handleUpdateFocusPlan = (key: keyof FocusPlanSettings, value: any) => {
    updateFocusPlan({ [key]: value });
  };

  const handleAddDnd = () => {
    const updatedWindows = [...focusPlan.doNotDisturbWindows, { start: dndStart, end: dndEnd }];
    handleUpdateFocusPlan('doNotDisturbWindows', updatedWindows);
  };

  const handleRemoveDnd = (index: number) => {
    const updatedWindows = focusPlan.doNotDisturbWindows.filter((_, i) => i !== index);
    handleUpdateFocusPlan('doNotDisturbWindows', updatedWindows);
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;

    let event: AutomationEvent;
    if (eventType === 'focus_session_completed') {
      event = { type: 'focus_session_completed', minMinutes: eventMinMinutes };
    } else if (eventType === 'block_completed') {
      event = { type: 'block_completed', blockType: eventBlockType };
    } else {
      event = { type: 'habit_completed', habitId: eventHabitId || undefined };
    }

    let action: AutomationAction;
    if (actionType === 'complete_habit') {
      if (!actionHabitId) return alert('Selecione um hábito para a ação.');
      action = { type: 'complete_habit', habitId: actionHabitId };
    } else if (actionType === 'increment_habit') {
      if (!actionHabitId) return alert('Selecione um hábito para a ação.');
      action = { type: 'increment_habit', habitId: actionHabitId, amount: 1 };
    } else {
      if (!actionTaskTitle.trim()) return alert('Digite o título da tarefa.');
      action = { type: 'create_task', title: actionTaskTitle, defaultPriority: actionTaskPriority };
    }

    await addRule({
      name: ruleName,
      event,
      action,
      enabled: true
    });

    setRuleName('');
    setActionTaskTitle('');
  };

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <h1 className="page-header__title" style={{ fontSize: '1.75rem', fontWeight: 700 }}>Configurações</h1>
        <p className="page-header__subtitle">Personalize sua experiência no Routining</p>
      </div>

      {/* Tabs Selector */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '12px', flexWrap: 'wrap' }}>
        {(['general', 'focus', 'automations', 'areas_projects', 'routine_builds'] as const).map((tab) => {
          const labels = {
            general: 'Geral & Perfil',
            focus: 'Plano de Foco',
            automations: 'Automações IFTTT',
            areas_projects: 'Áreas & Projetos',
            routine_builds: 'Builds de Rotina'
          };
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: active ? 'rgba(var(--accent-primary-rgb), 0.12)' : 'transparent',
                color: active ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.9rem',
                transition: 'all 0.2s ease',
              }}
            >
              {labels[tab]}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        
        {/* ==================== TAB GENERAL ==================== */}
        {activeTab === 'general' && (
          <>

            {/* Aparência */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Aparência
            </h3>
            <div className="settings-group" style={{ marginBottom: '24px' }}>
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'var(--gradient-hero)' }}>
                    {settings.theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Tema Escuro</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Fundo escuro otimizado para o Routining</div>
                  </div>
                </div>
                <div
                  className={`toggle ${settings.theme === 'dark' ? 'toggle--active' : ''}`}
                  onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
                  style={{ flexShrink: 0 }}
                >
                  <div className="toggle__thumb" />
                </div>
              </div>
            </div>

            {/* Notificações */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Notificações & Sons
            </h3>
            <div className="settings-group" style={{ marginBottom: '24px' }}>
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #ff9f43, #ff6b6b)' }}>
                    <Bell size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Lembretes e Alertas</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Receba notificações para blocos e tarefas do dia</div>
                  </div>
                </div>
                <div
                  className={`toggle ${settings.notifications ? 'toggle--active' : ''}`}
                  onClick={() => updateSettings({ notifications: !settings.notifications })}
                  style={{ flexShrink: 0 }}
                >
                  <div className="toggle__thumb" />
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #00d2d3, #00cec9)' }}>
                    <Volume2 size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Efeitos Sonoros</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Som ao concluir blocos ou terminar cronômetros</div>
                  </div>
                </div>
                <div
                  className={`toggle ${settings.soundEnabled ? 'toggle--active' : ''}`}
                  onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                  style={{ flexShrink: 0 }}
                >
                  <div className="toggle__thumb" />
                </div>
              </div>
            </div>

            {/* Gamificação */}
            {settings.experienceProfile === 'competitive' && (
              <>
                <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
                  Gamificação & Ofensiva
                </h3>
                <div className="settings-group" style={{ marginBottom: '24px' }}>
                  <div className="settings-row">
                    <div className="settings-row__title">
                      <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #0984e3, #74b9ff)' }}>
                        <Shield size={18} />
                      </div>
                      <div className="settings-item__info">
                        <div className="settings-item__label" style={{ fontWeight: 600 }}>Escudos de Ofensiva</div>
                        <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Protege suas ofensivas se você esquecer de usar o app por um dia</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="status-badge" style={{ padding: '6px 12px', background: 'rgba(9, 132, 227, 0.2)', color: '#74b9ff', border: '1px solid rgba(9, 132, 227, 0.3)', borderRadius: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Icon name="Shield" size={14} /> {settings.streakShields || 0} Ativo(s)
                      </span>
                    </div>
                  </div>

                  <div className="settings-row">
                    <div className="settings-row__title">
                      <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #d63031, #ff7675)' }}>
                        <Clock size={18} />
                      </div>
                      <div className="settings-item__info">
                        <div className="settings-item__label" style={{ fontWeight: 600 }}>Redução de Ofensiva (Ramp-Down)</div>
                        <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Como o streak é reduzido ao perder um dia sem escudos</div>
                      </div>
                    </div>
                    <select
                      className="form-input"
                      style={{ width: '135px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                      value={settings.streakRampDownMode || 'soft'}
                      onChange={(e) => updateSettings({ streakRampDownMode: e.target.value as 'soft' | 'medium' | 'hard' })}
                    >
                      <option value="soft">Suave (-20%)</option>
                      <option value="medium">Média (-50%)</option>
                      <option value="hard">Reset (Zero)</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Onboarding e Templates */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Onboarding e Templates
            </h3>
            <div className="settings-group" style={{ marginBottom: '24px' }}>
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #fdcb6e, #e17055)' }}>
                    <Layers size={18} style={{ color: '#fff' }} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Galeria de Templates</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Explore presets de rotina (Dev, Fitness, Estudante) e configure com escalonamento de horários</div>
                  </div>
                </div>
                <button className="btn btn--primary btn--sm" onClick={() => navigate('/settings/templates')} style={{ borderRadius: 'var(--radius-sm)' }}>
                  Acessar Galeria
                </button>
              </div>

              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'var(--gradient-hero)' }}>
                    <RefreshCw size={18} style={{ color: '#fff' }} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Reiniciar Onboarding</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Retorne ao assistente de configuração inicial para criar uma nova rotina base do zero</div>
                  </div>
                </div>
                <button className="btn btn--secondary btn--sm" onClick={handleResetOnboarding} style={{ borderRadius: 'var(--radius-sm)' }}>
                  Reiniciar
                </button>
              </div>
            </div>

            {/* Dados */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Gerenciamento de Dados
            </h3>
            <div className="settings-group">
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #54a0ff, #0984e3)' }}>
                    <Database size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Armazenamento Local</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Seus dados estão protegidos localmente neste dispositivo</div>
                  </div>
                </div>
                <span className="status-badge status-badge--completed" style={{ padding: '4px 12px' }}>
                  <span className="status-badge__dot" />
                  Dexie DB
                </span>
              </div>

              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #ee5253, #ff4757)' }}>
                    <Trash2 size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600, color: 'var(--accent-danger)' }}>Apagar Todos os Dados</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Apaga permanentemente rotinas, hábitos, tarefas e histórico</div>
                  </div>
                </div>
                <button className="btn btn--danger btn--sm" onClick={handleClearData} style={{ borderRadius: 'var(--radius-sm)' }}>
                  Redefinir
                </button>
              </div>
            </div>
          </>
        )}

        {/* ==================== TAB FOCUS PLAN ==================== */}
        {activeTab === 'focus' && (
          <>
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Plano de Foco Customizado
            </h3>
            
            <div className="settings-group" style={{ marginBottom: '24px' }}>
              {/* Target Sessions */}
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #10ac84, #00b894)' }}>
                    <Shield size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Sessões por Dia (Meta)</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Sessões de foco planejadas por dia</div>
                  </div>
                </div>
                <select
                  className="form-input"
                  style={{ width: '110px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  value={focusPlan.sessionsPerDayTarget}
                  onChange={(e) => handleUpdateFocusPlan('sessionsPerDayTarget', parseInt(e.target.value))}
                >
                  {[2, 3, 4, 5, 6, 8, 10].map((s) => (
                    <option key={s} value={s}>{s} sessões</option>
                  ))}
                </select>
              </div>

              {/* Work Minutes */}
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'var(--gradient-hero)' }}>
                    <Clock size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Duração do Trabalho</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Minutos por ciclo Pomodoro</div>
                  </div>
                </div>
                <select
                  className="form-input"
                  style={{ width: '110px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  value={focusPlan.focusMinutesPerSession}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    handleUpdateFocusPlan('focusMinutesPerSession', val);
                    // Sync with old pomodoro settings as fallback
                    updateSettings({ pomodoroWorkMinutes: val });
                  }}
                >
                  {[15, 20, 25, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </div>

              {/* Short Break */}
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #00cec9, #00b894)' }}>
                    <Coffee size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Pausa Curta</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Intervalo entre ciclos regulares</div>
                  </div>
                </div>
                <select
                  className="form-input"
                  style={{ width: '110px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  value={focusPlan.shortBreakMinutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    handleUpdateFocusPlan('shortBreakMinutes', val);
                    updateSettings({ pomodoroBreakMinutes: val });
                  }}
                >
                  {[3, 5, 8, 10, 12, 15].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </div>

              {/* Long Break */}
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #ff7675, #d63031)' }}>
                    <Coffee size={18} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Pausa Longa</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Intervalo estendido após completar a meta de ciclos</div>
                  </div>
                </div>
                <select
                  className="form-input"
                  style={{ width: '110px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  value={focusPlan.longBreakMinutes}
                  onChange={(e) => handleUpdateFocusPlan('longBreakMinutes', parseInt(e.target.value))}
                >
                  {[10, 15, 20, 25, 30, 45].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </div>

              {/* Cycles Until Long Break */}
              <div className="settings-row">
                <div className="settings-row__title">
                  <div className="settings-row__icon-wrapper" style={{ background: 'linear-gradient(135deg, #ffeaa7, #fdcb6e)' }}>
                    <Sliders size={18} style={{ color: '#000' }} />
                  </div>
                  <div className="settings-item__info">
                    <div className="settings-item__label" style={{ fontWeight: 600 }}>Ciclos para Pausa Longa</div>
                    <div className="settings-item__desc" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Quantos ciclos de trabalho antes de um intervalo longo</div>
                  </div>
                </div>
                <select
                  className="form-input"
                  style={{ width: '110px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  value={focusPlan.cyclesUntilLongBreak}
                  onChange={(e) => handleUpdateFocusPlan('cyclesUntilLongBreak', parseInt(e.target.value))}
                >
                  {[2, 3, 4, 5, 6].map((c) => (
                    <option key={c} value={c}>{c} ciclos</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Janelas Não Perturbe */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Janelas "Não Perturbe" (DND)
            </h3>
            
            <Card variant="glass" style={{ padding: '20px', marginBottom: '16px' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: '1.4', marginBottom: '16px' }}>
                Defina janelas de tempo onde o app não emitirá lembretes ou notificações.
              </p>

              {/* Windows list */}
              {focusPlan.doNotDisturbWindows.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: '0 0 16px 0' }}>
                  Nenhuma janela de DND ativa.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                  {focusPlan.doNotDisturbWindows.map((win, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        background: 'rgba(255,255,255,0.02)',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-light)'
                      }}
                    >
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Icon name="Ban" size={14} style={{ color: 'var(--accent-danger)' }} /> {win.start} até {win.end}
                      </span>
                      <button 
                        onClick={() => handleRemoveDnd(idx)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Form to add */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Início</label>
                  <input 
                    type="time" 
                    value={dndStart} 
                    onChange={e => setDndStart(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', padding: '6px' }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Fim</label>
                  <input 
                    type="time" 
                    value={dndEnd} 
                    onChange={e => setDndEnd(e.target.value)}
                    style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', padding: '6px' }}
                  />
                </div>
                <Button size="sm" onClick={handleAddDnd} style={{ height: '38px' }}>
                  <Plus size={14} />
                  Adicionar
                </Button>
              </div>
            </Card>
          </>
        )}

        {/* ==================== TAB AUTOMATIONS ==================== */}
        {activeTab === 'automations' && (
          <>
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px', paddingLeft: '4px' }}>
              Automações Internas Estilo IFTTT
            </h3>

            {/* Nova Regra Builder */}
            <Card variant="glass" style={{ padding: '24px', marginBottom: '24px', border: '1.5px solid rgba(var(--accent-primary-rgb), 0.15)' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
                <Zap size={16} style={{ color: 'var(--accent-warning)' }} />
                Criar Nova Regra de Automação
              </h4>

              <form onSubmit={handleAddRule} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Nome */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>Nome da Regra</label>
                  <input 
                    type="text" 
                    value={ruleName}
                    onChange={e => setRuleName(e.target.value)}
                    placeholder="Ex: Foco Completo -> Log de Leitura"
                    required
                    style={{ width: '100%', padding: '10px 14px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)' }}
                  />
                </div>

                {/* Event (Trigger) */}
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border)', padding: '16px', borderRadius: '10px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent-primary-light)', marginBottom: '12px' }}>
                    SE ACONTECER (Gatilho)
                  </div>
                  
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <div style={{ flex: 1, minWidth: '180px' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Tipo de Evento</label>
                      <select 
                        className="form-input"
                        value={eventType}
                        onChange={e => setEventType(e.target.value as any)}
                        style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                      >
                        <option value="focus_session_completed">Sessão de Foco Concluída</option>
                        <option value="block_completed">Bloco de Rotina Concluído</option>
                        <option value="habit_completed">Hábito Registrado</option>
                      </select>
                    </div>

                    {/* Conditional params for event */}
                    {eventType === 'focus_session_completed' && (
                      <div style={{ width: '140px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Mínimo Minutos</label>
                        <input 
                          type="number" 
                          min="1" 
                          max="180"
                          value={eventMinMinutes}
                          onChange={e => setEventMinMinutes(parseInt(e.target.value))}
                          style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', padding: '8px' }}
                        />
                      </div>
                    )}

                    {eventType === 'block_completed' && (
                      <div style={{ flex: 1, minWidth: '150px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Tipo de Bloco</label>
                        <select 
                          className="form-input"
                          value={eventBlockType}
                          onChange={e => setEventBlockType(e.target.value)}
                          style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                        >
                          <option value="work">Trabalho (Work)</option>
                          <option value="study">Estudo (Study)</option>
                          <option value="exercise">Exercício (Exercise)</option>
                          <option value="health">Saúde (Health)</option>
                          <option value="chore">Tarefas (Chore)</option>
                          <option value="creative">Criativo (Creative)</option>
                          <option value="rest">Descanso (Rest)</option>
                        </select>
                      </div>
                    )}

                    {eventType === 'habit_completed' && (
                      <div style={{ flex: 1, minWidth: '150px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Hábito Específico</label>
                        <select 
                          className="form-input"
                          value={eventHabitId}
                          onChange={e => setEventHabitId(e.target.value)}
                          style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                        >
                          <option value="">Qualquer Hábito</option>
                          {habits.map(h => (
                            <option key={h.id} value={h.id}>{h.title}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action */}
                <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border)', padding: '16px', borderRadius: '10px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent-success)', marginBottom: '12px' }}>
                    ENTÃO FAZER (Ação)
                  </div>
                  
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '180px' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Tipo de Ação</label>
                      <select 
                        className="form-input"
                        value={actionType}
                        onChange={e => setActionType(e.target.value as any)}
                        style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                      >
                        <option value="complete_habit">Marcar Hábito Concluído</option>
                        <option value="increment_habit">Incrementar Contagem de Hábito (+1)</option>
                        <option value="create_task">Criar Nova Tarefa Pendente</option>
                      </select>
                    </div>

                    {/* Conditional params for action */}
                    {(actionType === 'complete_habit' || actionType === 'increment_habit') && (
                      <div style={{ flex: 1, minWidth: '180px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Hábito Alvo</label>
                        <select 
                          className="form-input"
                          value={actionHabitId}
                          onChange={e => setActionHabitId(e.target.value)}
                          style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                          required
                        >
                          <option value="">-- Selecione Hábito --</option>
                          {habits.map(h => (
                            <option key={h.id} value={h.id}>{h.title}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {actionType === 'create_task' && (
                      <>
                        <div style={{ flex: 1, minWidth: '180px' }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Título da Tarefa</label>
                          <input 
                            type="text" 
                            value={actionTaskTitle}
                            onChange={e => setActionTaskTitle(e.target.value)}
                            placeholder="Ex: Fazer revisão do conteúdo"
                            required
                            style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', padding: '8px' }}
                          />
                        </div>
                        <div style={{ width: '120px' }}>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Prioridade</label>
                          <select 
                            className="form-input"
                            value={actionTaskPriority}
                            onChange={e => setActionTaskPriority(e.target.value)}
                            style={{ width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                          >
                            <option value="low">Baixa</option>
                            <option value="medium">Média</option>
                            <option value="high">Alta</option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <Button type="submit" style={{ alignSelf: 'flex-end', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Plus size={16} />
                  Criar Regra
                </Button>
              </form>
            </Card>

            {/* Listagem de Regras Existentes */}
            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '12px', paddingLeft: '4px' }}>
              Suas Regras Ativas
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {rules.length === 0 ? (
                <Card>
                  <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0 }}>
                    Nenhuma regra de automação criada.
                  </p>
                </Card>
              ) : (
                rules.map(rule => (
                  <Card key={rule.id} style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: rule.enabled ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                          {rule.name}
                        </span>
                        <Badge variant={rule.enabled ? 'completed' : 'secondary'} style={{ fontSize: '0.65rem' }}>
                          {rule.enabled ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </div>
                      
                      {/* Descritivo técnico visual de IFTTT */}
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600 }}>Gatilho:</span> 
                        <span>{rule.event.type}</span>
                        {rule.event.type === 'focus_session_completed' && (rule.event as any).minMinutes && <span>(≥ {(rule.event as any).minMinutes} min)</span>}
                        {rule.event.type === 'block_completed' && (rule.event as any).blockType && <span>(bloco: {(rule.event as any).blockType})</span>}
                        
                        <ArrowRight size={10} style={{ margin: '0 4px' }} />
                        
                        <span style={{ fontWeight: 600 }}>Ação:</span>
                        <span>{rule.action.type}</span>
                        {rule.action.type === 'create_task' && (rule.action as any).title && <span>("{(rule.action as any).title}")</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                      {/* Toggle status */}
                      <div
                        className={`toggle ${rule.enabled ? 'toggle--active' : ''}`}
                        onClick={() => toggleRule(rule.id)}
                      >
                        <div className="toggle__thumb" />
                      </div>
                      
                      {/* Delete */}
                      <button
                        onClick={() => deleteRule(rule.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Apagar regra"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}

        {/* ==================== TAB AREAS & PROJECTS ==================== */}
        {activeTab === 'areas_projects' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
              
              {/* Áreas de Vida */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Layers size={18} style={{ color: 'var(--accent-primary-light)' }} />
                  Áreas de Vida
                </h3>

                <Card variant="glass" style={{ padding: '20px', marginBottom: '20px' }}>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-secondary)' }}>
                    Nova Área de Vida
                  </h4>
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (!areaName.trim()) return;
                    await addArea({ name: areaName, color: areaColor, icon: areaIcon });
                    setAreaName('');
                  }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>Nome</label>
                      <input 
                        type="text" 
                        value={areaName}
                        onChange={e => setAreaName(e.target.value)}
                        placeholder="Ex: Saúde, Trabalho..."
                        required
                        style={{ width: '100%', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>Cor</label>
                        <input 
                          type="color" 
                          value={areaColor}
                          onChange={e => setAreaColor(e.target.value)}
                          style={{ width: '100%', height: '36px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', padding: '2px' }}
                        />
                      </div>
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Selecionado:</span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: areaColor }}>
                          <Icon name={areaIcon} size={16} />
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: '4px' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>Escolha um Ícone</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '6px' }}>
                        {['BookOpen', 'Briefcase', 'Heart', 'Dumbbell', 'Coins', 'Smile', 'Users', 'Compass', 'Sparkles', 'Activity', 'Award', 'Brain', 'Home', 'Target', 'Coffee', 'Globe'].map((i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setAreaIcon(i)}
                            style={{
                              padding: '8px',
                              borderRadius: '8px',
                              border: areaIcon === i ? '2px solid var(--accent-primary)' : '1px solid var(--border)',
                              background: areaIcon === i ? 'var(--accent-primary-glow)' : 'transparent',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: areaIcon === i ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                              transition: 'all 0.2s ease',
                            }}
                            title={i}
                          >
                            <Icon name={i} size={14} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button type="submit" size="sm" style={{ marginTop: '8px', alignSelf: 'flex-end' }}>
                      <Plus size={14} /> Adicionar Área
                    </Button>
                  </form>
                </Card>

                {/* List areas */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {areas.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center' }}>Nenhuma área de vida cadastrada.</p>
                  ) : (
                    areas.map(area => (
                      <div key={area.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', borderRadius: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255,255,255,0.05)', color: area.color || '#d4a373' }}>
                            <Icon name={area.icon || 'BookOpen'} size={15} />
                          </div>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{area.name}</span>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: area.color || '#d4a373', display: 'inline-block' }} />
                        </div>
                        <button 
                          type="button"
                          onClick={() => {
                            if (confirm(`Excluir a área "${area.name}" apagará também todos os projetos associados a ela. Confirmar?`)) {
                              deleteArea(area.id);
                            }
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer' }}
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
 
              {/* Projetos */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Briefcase size={18} style={{ color: 'var(--accent-success)' }} />
                  Projetos
                </h3>
 
                <Card variant="glass" style={{ padding: '20px', marginBottom: '20px' }}>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-secondary)' }}>
                    Novo Projeto
                  </h4>
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (!projectName.trim() || !projectAreaId) return alert('Selecione uma área e insira o nome.');
                    await addProject({ name: projectName, lifeAreaId: projectAreaId, description: projectDesc, active: true });
                    setProjectName('');
                    setProjectDesc('');
                  }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>Área de Vida Relacionada</label>
                      <select 
                        value={projectAreaId}
                        onChange={e => setProjectAreaId(e.target.value)}
                        required
                        style={{ width: '100%', padding: '8px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                      >
                        <option value="">-- Selecione a Área --</option>
                        {areas.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>Nome do Projeto</label>
                      <input 
                        type="text" 
                        value={projectName}
                        onChange={e => setProjectName(e.target.value)}
                        placeholder="Ex: TCC, Academia, Reforma..."
                        required
                        style={{ width: '100%', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>Descrição (Opcional)</label>
                      <input 
                        type="text" 
                        value={projectDesc}
                        onChange={e => setProjectDesc(e.target.value)}
                        placeholder="Breve resumo sobre o projeto..."
                        style={{ width: '100%', padding: '8px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                      />
                    </div>
                    <Button type="submit" size="sm" style={{ marginTop: '8px', alignSelf: 'flex-end' }}>
                      <Plus size={14} /> Adicionar Projeto
                    </Button>
                  </form>
                </Card>
 
                {/* List projects grouped by area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {areas.length === 0 ? (
                    null
                  ) : (
                    areas.map(area => {
                      const areaProjects = projects.filter(p => p.lifeAreaId === area.id);
                      if (areaProjects.length === 0) return null;
                      return (
                        <div key={area.id} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '12px' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: area.color || 'var(--text-secondary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Icon name={area.icon || 'BookOpen'} size={12} style={{ color: area.color }} />
                            <span>{area.name.toUpperCase()}</span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {areaProjects.map(proj => (
                              <div key={proj.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(0,0,0,0.15)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{proj.name}</div>
                                  {proj.description && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{proj.description}</div>}
                                </div>
                                <button 
                                  type="button"
                                  onClick={() => deleteProject(proj.id)}
                                  style={{ background: 'transparent', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer' }}
                                >
                                  <Trash size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          </>
        )}

        {/* ==================== TAB ROUTINE BUILDS ==================== */}
        {activeTab === 'routine_builds' && (
          <>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <GitBranch size={18} style={{ color: 'var(--accent-primary-light)' }} />
              Snapshots de Rotina (Builds)
            </h3>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '20px', lineHeight: '1.4' }}>
              Uma <strong>Build de Rotina</strong> permite capturar um snapshot da sua rotina atual (blocos configurados hoje) para que você possa alternar entre diferentes rotinas (ex: Rotina de Férias vs Rotina de Trabalho Intenso) e comparar a performance delas na aba de Relatórios.
            </p>

            <Card variant="glass" style={{ padding: '24px', marginBottom: '24px', border: '1.5px solid rgba(var(--accent-primary-rgb), 0.15)' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
                Criar Nova Build a partir do Dia de Hoje
              </h4>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!buildName.trim()) return;
                await createBuildFromCurrent(buildName, buildDesc || undefined);
                setBuildName('');
                setBuildDesc('');
                alert('Build criada com sucesso com base nos blocos do dia de hoje!');
              }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>Nome da Build</label>
                    <input 
                      type="text" 
                      value={buildName}
                      onChange={e => setBuildName(e.target.value)}
                      placeholder="Ex: Foco Máximo Semestre 1"
                      required
                      style={{ width: '100%', padding: '10px 14px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div style={{ flex: 2, minWidth: '300px' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>Descrição / Notas</label>
                    <input 
                      type="text" 
                      value={buildDesc}
                      onChange={e => setBuildDesc(e.target.value)}
                      placeholder="Ex: Foco em estudos no período da manhã e exercícios à tarde"
                      style={{ width: '100%', padding: '10px 14px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    />
                  </div>
                </div>
                <Button type="submit" style={{ alignSelf: 'flex-end', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <GitBranch size={16} /> Capturar Rotina Atual
                </Button>
              </form>
            </Card>

            <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '12px', paddingLeft: '4px' }}>
              Suas Builds de Rotina Salvas
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {builds.length === 0 ? (
                <Card>
                  <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0 }}>
                    Nenhuma build de rotina salva no momento.
                  </p>
                </Card>
              ) : (
                builds.map(build => (
                  <Card key={build.id} style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', border: build.active ? '1.5px solid var(--accent-primary-light)' : '1px solid var(--border-light)' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                          {build.name}
                        </span>
                        {build.active && (
                          <Badge variant="completed" style={{ fontSize: '0.65rem' }}>
                            Ativa Atualmente
                          </Badge>
                        )}
                      </div>
                      {build.description && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', margin: '4px 0 0 0' }}>
                          {build.description}
                        </p>
                      )}
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '6px', margin: '6px 0 0 0' }}>
                        Criada em: {build.createdAt}
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {build.active ? (
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => db.routineBuilds.update(build.id, { active: false }).then(loadBuilds)}
                        >
                          Desativar
                        </Button>
                      ) : (
                        <Button 
                          variant="primary" 
                          size="sm" 
                          onClick={() => activateBuild(build.id)}
                        >
                          Ativar
                        </Button>
                      )}

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const newName = prompt('Novo nome para a build clonada:', `${build.name} (Cópia)`);
                          if (newName) cloneBuild(build.id, newName);
                        }}
                      >
                        Clonar
                      </Button>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Tem certeza que deseja apagar a build "${build.name}"?`)) {
                            deleteBuild(build.id);
                          }
                        }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Excluir Build"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* App Info Footer */}
      <div style={{ textAlign: 'center', marginTop: '56px', paddingBottom: '24px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          <strong style={{ background: 'var(--gradient-hero)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>Routining</strong> 
          <span>v2.0.0</span>
        </p>
        <p style={{ marginTop: '6px', fontSize: '0.75rem' }}>Criado com foco em desempenho, privacidade e produtividade real.</p>
      </div>
    </div>
  );
}
