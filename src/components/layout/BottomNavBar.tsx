import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Clock, 
  Target, 
  CheckSquare, 
  BarChart3, 
  Settings,
  Flame
} from 'lucide-react';
import { useResponsive } from '../../hooks/useResponsive';
import { useTaskStore } from '../../stores/taskStore';
import { useStreakStore } from '../../stores/streakStore';
import { useFocusStore } from '../../stores/focusStore';

const NAV_ITEMS = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/routine', icon: Clock, label: 'Rotina' },
  { path: '/focus', icon: Target, label: 'Foco' },
  { path: '/tasks', icon: CheckSquare, label: 'Tarefas' },
  { path: '/reports', icon: BarChart3, label: 'Relatórios' },
  { path: '/settings', icon: Settings, label: 'Ajustes' },
];

export function BottomNavBar() {
  const { isMobile } = useResponsive();
  const [isHovered, setIsHovered] = React.useState(false);

  const { activeSession } = useFocusStore();
  const { tasks } = useTaskStore();
  const { currentStreak } = useStreakStore();

  const isFocusActive = !!activeSession;
  const pendingTasksCount = tasks.filter(t => t.status !== 'completed').length;

  const opacity = isFocusActive ? (isHovered ? 0.98 : 0.15) : 1;
  const filter = isFocusActive && !isHovered ? 'blur(2px)' : 'none';

  const desktopStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'var(--bg-surface)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid var(--border)',
    borderRadius: '24px',
    padding: '8px 24px',
    boxShadow: 'var(--shadow-lg)',
    display: 'flex',
    alignItems: 'center',
    gap: '28px',
    zIndex: 999,
    width: 'auto',
    maxWidth: '90%',
    opacity,
    filter,
    transition: 'opacity 0.3s ease, filter 0.3s ease, transform 0.3s ease',
  };

  const mobileStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '16px',
    left: '16px',
    right: '84px',
    background: 'var(--bg-surface)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid var(--border)',
    borderRadius: '24px',
    padding: '10px 8px',
    boxShadow: 'var(--shadow-lg)',
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    zIndex: 999,
    opacity,
    filter,
    transition: 'opacity 0.3s ease, filter 0.3s ease, transform 0.3s ease',
  };

  return (
    <nav 
      style={isMobile ? mobileStyle : desktopStyle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === '/'}
          style={({ isActive }) => ({
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
            textDecoration: 'none',
            padding: isMobile ? '6px' : '8px 16px',
            borderRadius: '12px',
            fontSize: isMobile ? '0.7rem' : '0.8rem',
            fontWeight: isActive ? 700 : 500,
            gap: '4px',
            position: 'relative',
            cursor: 'pointer',
            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            background: isActive && !isMobile ? 'var(--bg-hover)' : 'transparent',
          })}
          className="bottom-nav-link"
        >
          {({ isActive }) => (
            <>
              <div 
                style={{
                  transition: 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  transform: isActive ? 'scale(1.12) translateY(-1px)' : 'scale(1)',
                  color: isActive ? 'var(--accent-primary-light)' : 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}
              >
                <item.icon size={isMobile ? 20 : 22} />
                
                {/* Global Streak flame badge on Dashboard */}
                {item.path === '/' && currentStreak > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-12px',
                    background: 'var(--gradient-warm)',
                    color: '#fff',
                    fontSize: '0.62rem',
                    fontWeight: 800,
                    padding: '1px 5px',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1px',
                    boxShadow: 'none',
                    pointerEvents: 'none',
                    lineHeight: 1,
                  }}>
                    <Flame size={10} fill="#fff" style={{ marginRight: '1px' }} />
                    <span>{currentStreak}</span>
                  </span>
                )}

                {/* Pending Tasks count badge on Tarefas */}
                {item.path === '/tasks' && pendingTasksCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-10px',
                    background: 'var(--accent-danger)',
                    color: '#fff',
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    minWidth: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'none',
                    pointerEvents: 'none',
                    lineHeight: 1,
                  }}>
                    {pendingTasksCount}
                  </span>
                )}
              </div>
              
              {!isMobile && (
                <span 
                  style={{
                    color: isActive ? 'var(--text-primary)' : 'inherit',
                    transition: 'color 0.25s ease',
                  }}
                >
                  {item.label}
                </span>
              )}
              
              {/* Small glowing indicator dot for active tab on mobile */}
              {isActive && isMobile && (
                <div 
                  style={{
                    position: 'absolute',
                    bottom: '-4px',
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: 'var(--accent-primary)',
                  }} 
                />
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export default BottomNavBar;

