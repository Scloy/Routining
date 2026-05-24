import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { 
  Flame, 
  Zap, 
  User, 
  Settings, 
  Sparkles, 
  Repeat, 
  Bell, 
  BellOff, 
  Volume2, 
  VolumeX, 
  LogOut,
  Award,
  ChevronDown,
  LayoutDashboard, 
  Clock, 
  Target, 
  CheckSquare, 
  BarChart3,
  Flower2
} from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { useInsightsStore } from '../../stores/insightsStore';
import { useStreakStore } from '../../stores/streakStore';
import { useResponsive } from '../../hooks/useResponsive';
import { useTaskStore } from '../../stores/taskStore';
import { useFocusStore } from '../../stores/focusStore';
import { getToday, formatDate } from '../../utils/time';

const NAV_ITEMS = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/routine', icon: Clock, label: 'Rotina' },
  { path: '/focus', icon: Target, label: 'Foco' },
  { path: '/tasks', icon: CheckSquare, label: 'Tarefas' },
  { path: '/reports', icon: BarChart3, label: 'Relatórios' },
];

export function Header() {
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettingsStore();
  const { currentLevel, totalXP, nextLevelXP } = useInsightsStore();
  const { currentStreak, longestStreak, activityHistory, loadStreak } = useStreakStore();
  const showGamification = settings.experienceProfile !== 'zen' && settings.experienceProfile !== 'minimal';

  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [isNavHovered, setIsNavHovered] = useState(false);

  const { isMobile } = useResponsive();
  const { activeSession } = useFocusStore();
  const { tasks } = useTaskStore();

  const isFocusActive = !!activeSession;
  const pendingTasksCount = tasks.filter(t => t.status !== 'completed').length;

  const navOpacity = isFocusActive ? (isNavHovered ? 0.98 : 0.15) : 1;
  const navFilter = isFocusActive && !isNavHovered ? 'blur(2px)' : 'none';

  const streakRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadStreak();
  }, [loadStreak]);

  // Click outside listener to close dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (streakRef.current && !streakRef.current.contains(event.target as Node)) {
        setShowStreakPopover(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModeToggle = async () => {
    const nextMode = settings.mode === 'basic' ? 'pro' : 'basic';
    await updateSettings({ mode: nextMode });
  };

  const handleSoundToggle = async () => {
    await updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  const handleNotificationsToggle = async () => {
    await updateSettings({ notifications: !settings.notifications });
  };

  const xpPercentage = Math.min(100, Math.round((totalXP / nextLevelXP) * 100));

  // Determine if user has logged any activity today
  const activeToday = activityHistory[getToday()] || false;

  // Generate last 7 days list for the calendar
  const today = new Date();
  const last7Days = [];
  const ptWeekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const enWeekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdays = settings.language === 'pt-BR' ? ptWeekdays : enWeekdays;

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = formatDate(d);
    last7Days.push({
      date: d,
      dateStr,
      dayInitial: weekdays[d.getDay()][0],
      dayName: weekdays[d.getDay()],
      isActive: activityHistory[dateStr] || false,
      isToday: dateStr === getToday()
    });
  }

  const renderNavLink = (item: typeof NAV_ITEMS[0], isMobileView: boolean) => {
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.path === '/'}
        className={({ isActive }) => 
          isMobileView 
            ? `header-nav-link-mobile ${isActive ? 'active' : ''}` 
            : `header-nav-link ${isActive ? 'active' : ''}`
        }
      >
        <item.icon size={isMobileView ? 18 : 16} style={{ color: 'inherit' }} />
        <span className="header-nav-link__label">{item.label}</span>
        
        {/* Flame badge for Dashboard */}
        {item.label === 'Dashboard' && currentStreak > 0 && (
            <span className="header-nav-link__streak-badge">
              <Flame size={10} fill="#fff" />
              <span>{currentStreak}</span>
            </span>
        )}

        {/* Pending Tasks badge for Tarefas */}
        {item.label === 'Tarefas' && pendingTasksCount > 0 && (
          <span className="header-nav-link__tasks-badge">
            {pendingTasksCount}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <header className={`app-header ${isMobile ? 'app-header--mobile' : ''}`}>
      {/* Top Main Row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        height: isMobile ? 'auto' : 'var(--header-height)',
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => navigate('/')} 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: isMobile ? '8px' : '10px',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <span style={{
            fontSize: isMobile ? '1.1rem' : '1.25rem',
            fontWeight: 800,
            background: 'linear-gradient(135deg, var(--text-primary) 40%, var(--text-secondary) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.025em',
          }}>
            Routining
          </span>
          {settings.mode === 'pro' && (
            <span style={{
              background: 'var(--gradient-secondary)',
              color: '#fff',
              fontSize: isMobile ? '0.55rem' : '0.65rem',
              fontWeight: 700,
              padding: isMobile ? '1px 4px' : '2px 6px',
              borderRadius: isMobile ? '4px' : '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              boxShadow: 'none',
            }}>
              PRO
            </span>
          )}
        </div>

        {/* Desktop Navigation links removed - relocated to BottomNavBar */}

        {/* Navigation Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
        
        {/* Streak Indicator (Duolingo-style) */}
        {showGamification && (
          <div ref={streakRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowStreakPopover(!showStreakPopover)}
            style={{
              background: activeToday ? 'rgba(225, 112, 85, 0.1)' : 'var(--glass-bg)',
              border: `1px solid ${activeToday ? 'rgba(225, 112, 85, 0.3)' : 'var(--glass-border)'}`,
              borderRadius: '20px',
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              color: activeToday ? '#e17055' : 'var(--text-secondary)',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: 'none',
            }}
            className="hover-scale"
          >
            <Flame 
              size={18} 
              fill={activeToday ? '#e17055' : 'none'} 
              style={{
                filter: 'none',
                animation: 'none'
              }}
            />
            <span>{currentStreak}</span>
          </button>

          {/* Streak Popover Menu */}
          {showStreakPopover && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 12px)',
              right: 0,
              width: '320px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 1000,
              animation: 'slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{
                  background: activeToday ? 'var(--gradient-warm)' : 'var(--bg-secondary)',
                  borderRadius: '12px',
                  width: '44px',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Flame size={24} color="#fff" fill="#fff" />
                </div>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    {currentStreak} {currentStreak === 1 ? 'Dia' : 'Dias'} de Ofensiva
                  </h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                    Recorde atual: {longestStreak} {longestStreak === 1 ? 'dia' : 'dias'}
                  </p>
                </div>
              </div>

              {/* 7-day calendar row */}
              <div style={{
                background: 'var(--bg-secondary)',
                borderRadius: '12px',
                padding: '12px 8px',
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '16px',
                border: '1px solid var(--border)'
              }}>
                {last7Days.map((day, idx) => (
                  <div key={idx} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    width: '32px'
                  }}>
                    <span style={{ 
                      fontSize: '0.65rem', 
                      fontWeight: 600, 
                      color: day.isToday ? 'var(--accent-primary)' : 'var(--text-muted)' 
                    }}>
                      {day.dayInitial}
                    </span>
                    <div style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      background: day.isActive 
                        ? 'var(--gradient-warm)' 
                        : day.isToday 
                          ? 'var(--accent-primary-glow)' 
                          : 'var(--bg-primary)',
                      border: day.isToday
                        ? '1.5px solid var(--accent-primary)'
                        : day.isActive
                          ? 'none'
                          : '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: day.isActive ? '#fff' : 'var(--text-secondary)',
                      fontSize: '0.75rem',
                      fontWeight: 750,
                      boxShadow: 'none'
                    }}>
                      {day.isActive ? '✓' : ''}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action reminder text */}
              <div style={{
                fontSize: '0.8rem',
                color: activeToday ? 'var(--accent-success)' : 'var(--text-secondary)',
                lineHeight: '1.4',
                textAlign: 'center',
                padding: '4px 8px',
                background: activeToday ? 'var(--accent-success-glow)' : 'var(--bg-secondary)',
                borderRadius: '8px',
                border: activeToday ? '1px solid rgba(0, 184, 148, 0.15)' : '1px solid var(--border)'
              }}>
                {activeToday 
                  ? 'Sua ofensiva está protegida hoje! Excelente trabalho!' 
                  : 'Complete uma tarefa, hábito, rotina ou sessão de foco hoje para manter sua ofensiva!'
                }
              </div>
            </div>
          )}
        </div>
        )}

        {/* Level & XP Progress Pill (Desktop only) */}
        {showGamification && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            borderRadius: '20px',
            padding: '4px 12px 4px 6px',
            gap: '8px',
          }} className="hide-on-mobile">
            <div style={{
              background: 'var(--gradient-hero)',
              borderRadius: '50%',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 800,
              color: '#fff',
              boxShadow: 'none',
            }}>
              {currentLevel}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '80px', fontSize: '0.65rem', fontWeight: 650, color: 'var(--text-secondary)' }}>
                <span>XP</span>
                <span>{totalXP}/{nextLevelXP}</span>
              </div>
              <div style={{ width: '80px', height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ width: `${xpPercentage}%`, height: '100%', background: 'var(--gradient-hero)', borderRadius: '2px' }} />
              </div>
            </div>
          </div>
        )}

        {/* Profile / Overflow Menu */}
        <div ref={profileRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              transition: 'all 0.2s ease',
            }}
            className="hover-scale"
          >
            <User size={18} />
          </button>

          {/* Profile Dropdown Menu */}
          {showProfileDropdown && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 12px)',
              right: 0,
              width: '260px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '12px',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 1000,
              animation: 'slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}>
              
              {/* User summary */}
              <div style={{ padding: '8px 12px 12px 12px', borderBottom: '1px solid var(--border)', marginBottom: '8px' }}>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {settings.userName || 'Explorador'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Award size={12} color="var(--accent-warning)" />
                  <span>Nível {currentLevel} • {totalXP} XP</span>
                </div>
              </div>

              {/* Audio and notification quick toggles */}
              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                <button
                  onClick={handleNotificationsToggle}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '8px',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                  className="hover-bg"
                >
                  {settings.notifications ? (
                    <>
                      <Bell size={14} color="var(--accent-success)" />
                      <span>Alertas On</span>
                    </>
                  ) : (
                    <>
                      <BellOff size={14} />
                      <span>Alertas Off</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleSoundToggle}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '8px',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                  className="hover-bg"
                >
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 size={14} color="var(--accent-primary)" />
                      <span>Sons On</span>
                    </>
                  ) : (
                    <>
                      <VolumeX size={14} />
                      <span>Sons Off</span>
                    </>
                  )}
                </button>
              </div>

              {/* Menu items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <button
                  onClick={() => { setShowProfileDropdown(false); navigate('/habits'); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    background: 'none',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                  className="hover-bg"
                >
                  <Repeat size={14} color="var(--text-secondary)" />
                  <span>Gerenciar Hábitos</span>
                </button>
                <button
                  onClick={() => { setShowProfileDropdown(false); navigate('/settings'); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    background: 'none',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                  className="hover-bg"
                >
                  <Settings size={14} color="var(--text-secondary)" />
                  <span>Configurações</span>
                </button>
                <button
                  onClick={() => { setShowProfileDropdown(false); navigate('/pro'); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    background: 'none',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                  className="hover-bg"
                >
                  <Sparkles size={14} color="var(--accent-warning)" />
                  <span>Atualizar para Pro</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Mobile Navigation links removed in favor of floating BottomNavBar */}
    </header>
  );
}
