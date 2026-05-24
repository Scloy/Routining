import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useRoutineStore } from '../stores/routineStore';
import { useCurrentTime } from '../hooks/useCurrentTime';
import { parseTimeToMinutes, formatDate } from '../utils/time';
import { generateId } from '../utils/id';
import { getToday } from '../utils/time';
import { Modal } from '../components/common/Modal';
import { db } from '../database/db';
import {
  BLOCK_TYPE_CONFIG,
  BLOCK_STATUS_CONFIG,
  type RoutineBlock,
  type RoutineBlockType,
  type BlockStatus,
} from '../types/routine';
import { Plus, Edit2, Trash2, Check, Clock, GripVertical, Info, Mic, ChevronLeft, ChevronRight, RefreshCw, CalendarRange, ListChecks } from 'lucide-react';
import { useHabitStore } from '../stores/habitStore';
import { useTaskStore } from '../stores/taskStore';
import { Icon } from '../components/ui/Icon';
import { type BlockHabitLink } from '../types/routine';
import { VoiceRoutineCreator } from '../components/voice/VoiceRoutineCreator';
import { useLifeAreaStore } from '../stores/useLifeAreaStore';

export function RoutinePage() {
  const now = useCurrentTime();
  const [searchParams, setSearchParams] = useSearchParams();
  const { blocks, loadBlocks, addBlock, updateBlock, updateBlockStatus, deleteBlock } =
    useRoutineStore();
  const { habits, loadHabits, todayLogs, loadTodayLogs, toggleHabit, incrementHabit } = useHabitStore();
  const { areas, projects, loadAreas, loadProjects } = useLifeAreaStore();
  const { tasks, loadTasks, updateTaskStatus } = useTaskStore();
  
  // Custom navigation & layout states
  const [selectedDate, setSelectedDate] = useState<string>(getToday());
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [weeklyBlocks, setWeeklyBlocks] = useState<RoutineBlock[]>([]);
  const [showRecurrenceSaveModal, setShowRecurrenceSaveModal] = useState(false);
  const [pendingSaveData, setPendingSaveData] = useState<any>(null);
  
  const baseDate = new Date(selectedDate + 'T12:00:00');
  const currentDay = baseDate.getDay();
  
  const [showForm, setShowForm] = useState(false);
  const [showVoiceCreator, setShowVoiceCreator] = useState(false);
  const [editingBlock, setEditingBlock] = useState<RoutineBlock | null>(null);
  
  const weeklyScrollContainerRef = React.useRef<HTMLDivElement>(null);

  // States for right column quick habit linking
  const [linkingBlockId, setLinkingBlockId] = useState('');
  const [linkingHabitId, setLinkingHabitId] = useState('');
  const [linkingTrigger, setLinkingTrigger] = useState<'on_block_completed' | 'start_of_block' | 'end_of_block'>('on_block_completed');

  // Trigger quick creation form if requested via URL search param (?create=true)
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setEditingBlock(null);
      setShowForm(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('create');
      setSearchParams(newParams);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    loadBlocks(selectedDate);
    loadHabits();
    loadTodayLogs();
    loadAreas();
    loadProjects();
    loadTasks();
  }, [selectedDate, loadBlocks, loadHabits, loadTodayLogs, loadAreas, loadProjects, loadTasks]);

  // Load weekly blocks whenever selected date or blocks store updates
  useEffect(() => {
    const fetchWeeklyBlocks = async () => {
      const baseDate = new Date(selectedDate + 'T12:00:00');
      const currentDay = baseDate.getDay();
      const sunday = new Date(baseDate);
      sunday.setDate(baseDate.getDate() - currentDay);
      
      const dates = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(sunday);
        d.setDate(sunday.getDate() + i);
        dates.push(formatDate(d));
      }
      
      const list = await db.routineBlocks
        .where('date')
        .anyOf(dates)
        .toArray();
      setWeeklyBlocks(list);
    };
    fetchWeeklyBlocks();
  }, [selectedDate, blocks]);

  const sortedBlocks = [...blocks].sort(
    (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
  );

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const handleUnlinkHabit = async (blockId: string, habitLinkId: string) => {
    const block = blocks.find((b) => b.id === blockId);
    if (!block || !block.linkedHabits) return;
    const updatedLinks = block.linkedHabits.filter((l) => l.id !== habitLinkId);
    await updateBlock(blockId, { linkedHabits: updatedLinks });
  };

  const handleLinkHabitDirectly = async () => {
    if (!linkingBlockId || !linkingHabitId) return;
    const block = blocks.find((b) => b.id === linkingBlockId);
    if (!block) return;
    
    const currentLinks = block.linkedHabits || [];
    if (currentLinks.some(l => l.habitId === linkingHabitId)) {
      alert('Este hábito já está vinculado a este bloco!');
      return;
    }
    
    const updatedLinks = [
      ...currentLinks,
      { id: generateId(), habitId: linkingHabitId, triggerType: linkingTrigger }
    ];
    await updateBlock(linkingBlockId, { linkedHabits: updatedLinks });
    
    setLinkingHabitId('');
  };

  const handleSave = async (data: any) => {
    if (editingBlock && editingBlock.groupId) {
      // Se for edição de bloco recorrente, interrompe e mostra o modal de escolha
      setPendingSaveData(data);
      setShowRecurrenceSaveModal(true);
    } else {
      await executeSave(data, false);
    }
  };

  const executeSave = async (data: any, applyToAll: boolean) => {
    if (editingBlock) {
      if (applyToAll && editingBlock.groupId) {
        // Query all blocks with same groupId
        const matchingBlocks = await db.routineBlocks
          .where('groupId')
          .equals(editingBlock.groupId)
          .toArray();
        // Update all instances on or after current block date
        const futureBlocks = matchingBlocks.filter(b => b.date >= editingBlock.date);
        for (const block of futureBlocks) {
          await db.routineBlocks.update(block.id, {
            title: data.title,
            startTime: data.startTime,
            endTime: data.endTime,
            type: data.type,
            note: data.note,
            lifeAreaId: data.lifeAreaId,
            projectId: data.projectId,
            updatedAt: Date.now(),
          });
        }
        await loadBlocks(selectedDate);
      } else {
        // Edit only this block
        await updateBlock(editingBlock.id, {
          title: data.title,
          startTime: data.startTime,
          endTime: data.endTime,
          type: data.type,
          note: data.note,
          lifeAreaId: data.lifeAreaId,
          projectId: data.projectId,
        });
      }
    } else {
      // New block creation
      const recurrenceType = data.recurrence || 'none';
      const targetDaysOfWeek = recurrenceType === 'none' 
        ? [baseDate.getDay()] 
        : recurrenceType === 'daily' 
          ? [0, 1, 2, 3, 4, 5, 6] 
          : data.customDays || [];
          
      const groupId = recurrenceType !== 'none' ? generateId() : undefined;
      const nowTime = Date.now();
      const datesToCreate: string[] = [];
      
      if (recurrenceType === 'none') {
        datesToCreate.push(selectedDate);
      } else {
        // Generate dates for current week + next 4 weeks
        const startOfWeekDate = new Date(baseDate);
        startOfWeekDate.setDate(baseDate.getDate() - currentDay); // Start at Sunday
        
        for (let i = 0; i < 35; i++) {
          const d = new Date(startOfWeekDate);
          d.setDate(startOfWeekDate.getDate() + i);
          const dayOfWeekNum = d.getDay();
          if (targetDaysOfWeek.includes(dayOfWeekNum)) {
            datesToCreate.push(formatDate(d));
          }
        }
      }
      
      const blocksToAdd: RoutineBlock[] = datesToCreate.map(dateStr => ({
        id: generateId(),
        title: data.title,
        startTime: data.startTime,
        endTime: data.endTime,
        type: data.type,
        status: 'pending',
        dayOfWeek: targetDaysOfWeek,
        date: dateStr,
        createdAt: nowTime,
        updatedAt: nowTime,
        lifeAreaId: data.lifeAreaId,
        projectId: data.projectId,
        note: data.note,
        groupId,
      }));
      
      await db.routineBlocks.bulkAdd(blocksToAdd);
      await loadBlocks(selectedDate);
    }
    setShowForm(false);
    setEditingBlock(null);
  };

  const handleEdit = (block: RoutineBlock) => {
    setEditingBlock(block);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const block = blocks.find(b => b.id === id) || (await db.routineBlocks.get(id));
    if (!block) return;
    
    let deleted = false;
    if (block.groupId) {
      const deleteGroup = confirm('Este é um bloco recorrente. Clique em OK para excluir todas as repetições futuras ou em Cancelar para excluir apenas este bloco específico.');
      if (deleteGroup) {
        const matchingBlocks = await db.routineBlocks
          .where('groupId')
          .equals(block.groupId)
          .toArray();
        const futureBlocks = matchingBlocks.filter(b => b.date >= block.date);
        for (const b of futureBlocks) {
          await db.routineBlocks.delete(b.id);
        }
        await loadBlocks(selectedDate);
        deleted = true;
      } else {
        await deleteBlock(id);
        deleted = true;
      }
    } else {
      if (confirm('Deseja realmente excluir este bloco de rotina?')) {
        await deleteBlock(id);
        deleted = true;
      }
    }
    
    if (deleted) {
      setShowForm(false);
      setEditingBlock(null);
    }
  };

  // Get all linked habits from today's blocks
  const linkedHabitsData = sortedBlocks.reduce((acc, block) => {
    if (block.linkedHabits) {
      block.linkedHabits.forEach((link) => {
        const habit = habits.find((h) => h.id === link.habitId);
        if (habit) {
          acc.push({
            block,
            link,
            habit,
          });
        }
      });
    }
    return acc;
  }, [] as Array<{ block: RoutineBlock; link: BlockHabitLink; habit: any }>);

  // Week navigation calculation
  const sunday = new Date(baseDate);
  sunday.setDate(baseDate.getDate() - currentDay);
  
  const weekDays: Array<{ date: Date; dateStr: string; dayNum: number; dayLabel: string; isToday: boolean }> = [];
  const ptDays = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    weekDays.push({
      date: d,
      dateStr: formatDate(d),
      dayNum: d.getDate(),
      dayLabel: ptDays[i],
      isToday: formatDate(d) === getToday(),
    });
  }

  const formatMonthYearLong = (date: Date) => {
    const meses = [
      'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];
    return `${date.getDate()} de ${meses[date.getMonth()]} de ${date.getFullYear()}`;
  };

  const handlePrevWeek = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() - 7);
    setSelectedDate(formatDate(d));
  };

  const handleNextWeek = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + 7);
    setSelectedDate(formatDate(d));
  };

  const handlePrevDay = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(formatDate(d));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    setSelectedDate(formatDate(d));
  };

  // Auto-scroll horizontal weekly planner to focus on selectedDate
  useEffect(() => {
    if (viewMode === 'weekly' && weeklyScrollContainerRef.current) {
      const selectedIndex = weekDays.findIndex((day) => day.dateStr === selectedDate);
      if (selectedIndex !== -1) {
        const container = weeklyScrollContainerRef.current;
        const colWidth = (container.scrollWidth - 60) / 7;
        const targetScrollLeft = Math.max(0, selectedIndex * colWidth - 20);
        
        const timer = setTimeout(() => {
          container.scrollTo({
            left: targetScrollLeft,
            behavior: 'smooth'
          });
        }, 120);
        return () => clearTimeout(timer);
      }
    }
  }, [selectedDate, viewMode, weekDays]);

  return (
    <div className="page-container">
      {/* Native App Header & Week Selection Calendar */}
      <div 
        style={{ 
          background: 'var(--bg-secondary)', 
          border: '1px solid var(--border)', 
          borderRadius: '24px', 
          padding: '20px', 
          marginBottom: '24px',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          {/* Calendar title with chevrons & Day navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <button 
                onClick={handlePrevWeek} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
                title="Semana Anterior"
              >
                <ChevronLeft size={18} />
              </button>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {formatMonthYearLong(baseDate)}
              </span>
              <button 
                onClick={handleNextWeek} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
                title="Próxima Semana"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Day Navigation Pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border)', borderRadius: '12px', padding: '3px' }}>
              <button 
                onClick={handlePrevDay}
                className="btn btn--ghost"
                style={{ padding: '4px 8px', height: 'auto', borderRadius: '8px', fontSize: '0.7rem', gap: '4px', color: 'var(--text-secondary)' }}
                title="Dia Anterior"
              >
                <ChevronLeft size={12} />
                <span>Voltar</span>
              </button>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>|</span>
              <button 
                onClick={handleNextDay}
                className="btn btn--ghost"
                style={{ padding: '4px 8px', height: 'auto', borderRadius: '8px', fontSize: '0.7rem', gap: '4px', color: 'var(--text-secondary)' }}
                title="Próximo Dia"
              >
                <span>Avançar</span>
                <ChevronRight size={12} />
              </button>
            </div>
          </div>

          {/* View toggle (Diário vs Semanal) */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border)', borderRadius: '12px', padding: '3px', gap: '3px' }}>
              <button 
                className={`btn ${viewMode === 'daily' ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setViewMode('daily')}
                style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px', height: 'auto' }}
              >
                <ListChecks size={14} style={{ marginRight: '4px' }} />
                Diário
              </button>
              <button 
                className={`btn ${viewMode === 'weekly' ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setViewMode('weekly')}
                style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px', height: 'auto' }}
              >
                <CalendarRange size={14} style={{ marginRight: '4px' }} />
                Semanal
              </button>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                className="btn btn--secondary btn--icon-sm"
                onClick={() => setShowVoiceCreator(true)}
                title="Criar por Voz"
              >
                <Mic size={16} />
              </button>
              <button
                className="btn btn--primary btn--icon-sm"
                onClick={() => {
                  setEditingBlock(null);
                  setShowForm(true);
                }}
                title="Novo Bloco"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Calendar Day Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px' }}>
          {weekDays.map((day) => {
            const isSelected = selectedDate === day.dateStr;
            const dayBlocks = weeklyBlocks.filter(b => b.date === day.dateStr);

            return (
              <div 
                key={day.dateStr} 
                onClick={() => setSelectedDate(day.dateStr)}
                style={{ 
                  flex: 1, 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  cursor: 'pointer',
                  padding: '8px 4px',
                  borderRadius: '16px',
                  backgroundColor: isSelected ? 'var(--text-primary)' : 'transparent',
                  color: isSelected ? 'var(--bg-primary)' : 'inherit',
                  transition: 'all 0.2s ease',
                }}
              >
                <span style={{ fontSize: '0.7rem', opacity: isSelected ? 0.8 : 0.6, fontWeight: 600, textTransform: 'lowercase', marginBottom: '4px' }}>
                  {day.dayLabel}
                </span>
                <span style={{ fontSize: '1rem', fontWeight: 800, lineHeight: 1 }}>
                  {day.dayNum}
                </span>
                
                {/* Micro Category Icons / Status Circles */}
                <div style={{ display: 'flex', gap: '2px', justifyContent: 'center', marginTop: '6px', minHeight: '12px', flexWrap: 'wrap' }}>
                  {dayBlocks.slice(0, 3).map((b) => {
                    const cfg = BLOCK_TYPE_CONFIG[b.type];
                    return (
                      <div
                        key={b.id}
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          backgroundColor: isSelected ? 'var(--bg-primary)' : (cfg?.color || 'var(--border-light)'),
                          opacity: isSelected ? 0.6 : 0.9,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {viewMode === 'daily' ? (
        /* Modo Diário: Linha do Tempo e Painel de Hábitos */
        <div className="dashboard-grid">
          {/* Coluna Esquerda: Linha do Tempo Estilo App Nativo */}
          <div>
            {sortedBlocks.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <div className="empty-state__emoji">
                    <Icon name="Calendar" size={48} style={{ color: 'var(--accent-primary-light)' }} />
                  </div>
                  <div className="empty-state__title">Nenhum bloco criado</div>
                  <div className="empty-state__text">
                    Nenhum bloco de tempo programado para {selectedDate === getToday() ? 'hoje' : 'este dia'}.
                  </div>
                  <button
                    className="btn btn--primary"
                    style={{ marginTop: '16px' }}
                    onClick={() => {
                      setEditingBlock(null);
                      setShowForm(true);
                    }}
                  >
                    Criar Bloco
                  </button>
                </div>
              </div>
            ) : (
              <div className="premium-timeline" style={{ padding: '24px 16px' }}>
                {sortedBlocks.map((block, idx) => {
                  const start = parseTimeToMinutes(block.startTime);
                  const end = parseTimeToMinutes(block.endTime);
                  const duration = end - start;
                  const isActive =
                    selectedDate === getToday() &&
                    currentMinutes >= start &&
                    currentMinutes < end &&
                    block.status !== 'completed' &&
                    block.status !== 'skipped';
                  
                  let uiStatus: 'active' | 'completed' | 'skipped' | 'missed' | 'pending' = 'pending';
                  if (block.status === 'completed') {
                    uiStatus = 'completed';
                  } else if (block.status === 'skipped') {
                    uiStatus = 'skipped';
                  } else if (isActive) {
                    uiStatus = 'active';
                  } else if (block.status === 'postponed' || block.status === 'missed') {
                    uiStatus = 'missed';
                  } else {
                    uiStatus = 'pending';
                  }

                  const config = BLOCK_TYPE_CONFIG[block.type];
                  const isLast = idx === sortedBlocks.length - 1;

                  // Compute dynamic capsule node height based on duration
                  const capsuleHeight = Math.max(48, Math.min(110, 48 + (duration - 15) * 1.0));

                  return (
                    <div
                      key={block.id}
                      className="premium-timeline__item"
                      style={{ marginBottom: '24px' }}
                    >
                      {/* Left Side: Time Axis Column */}
                      <div className="premium-timeline__time-col" style={{ width: '70px', paddingRight: '12px', paddingTop: '10px' }}>
                        <span className="premium-timeline__time-start" style={{ fontSize: '0.85rem' }}>{block.startTime}</span>
                        <span className="premium-timeline__time-end" style={{ fontSize: '0.65rem', marginTop: '2px' }}>({duration}m)</span>
                      </div>

                      {/* Center Track: Elongated Node & Connector */}
                      <div className="premium-timeline__bar-col" style={{ width: '56px' }}>
                        <div 
                          style={{
                            width: '44px',
                            height: `${capsuleHeight}px`,
                            borderRadius: '22px',
                            backgroundColor: config?.color || 'var(--accent-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            border: uiStatus === 'active' ? '2px solid var(--text-primary)' : 'none',
                            boxShadow: 'none',
                            transition: 'all 0.2s ease',
                            zIndex: 3,
                            marginTop: '2px',
                          }}
                        >
                          <Icon name={config?.emoji || 'HelpCircle'} size={20} color="#fff" />
                        </div>
                        {!isLast && (
                          <div 
                            style={{
                              position: 'absolute',
                              top: `${capsuleHeight / 2 + 12}px`,
                              bottom: `-${28}px`,
                              width: '4px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              backgroundColor: block.status === 'completed' ? 'var(--accent-success)' : 'var(--border-light)',
                              zIndex: 1,
                            }}
                          />
                        )}
                      </div>

                      {/* Right Side: Description and Checkbox */}
                      <div
                        className="premium-timeline__card"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          background: 'transparent',
                          border: 'none',
                          boxShadow: 'none',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                              {block.startTime} — {block.endTime}
                              <RefreshCw size={10} style={{ marginLeft: '4px', display: 'inline', opacity: 0.5 }} />
                            </span>
                            {uiStatus === 'active' && (
                              <span style={{ 
                                fontSize: '0.6rem', 
                                padding: '2px 6px', 
                                borderRadius: '4px', 
                                backgroundColor: 'var(--accent-primary-glow)', 
                                color: 'var(--accent-primary-light)',
                                border: '1px solid var(--accent-primary-light)',
                                fontWeight: 700,
                              }}>
                                Agora
                              </span>
                            )}
                          </div>

                          <div 
                            style={{ 
                              fontSize: '0.95rem', 
                              fontWeight: 700, 
                              marginTop: '2px', 
                              color: 'var(--text-primary)', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '8px', 
                              flexWrap: 'wrap',
                              textDecoration: block.status === 'completed' ? 'line-through' : 'none',
                              opacity: block.status === 'completed' ? 0.5 : 1,
                            }}
                          >
                            <span>{block.title}</span>
                          </div>

                          {/* Habits Links */}
                          {block.linkedHabits && block.linkedHabits.length > 0 && (
                            <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap', marginTop: '6px' }} onClick={(e) => e.stopPropagation()}>
                              {block.linkedHabits.map((link) => {
                                const habit = habits.find((h) => h.id === link.habitId);
                                if (!habit) return null;
                                
                                const log = todayLogs.find((l) => l.habitId === habit.id);
                                const isCompleted = !!log?.completed;
                                const currentCount = log?.count || 0;
                                const displayProgress = habit.targetCount > 1 ? ` (${currentCount}/${habit.targetCount})` : '';

                                return (
                                  <button
                                    key={link.id}
                                    onClick={async () => {
                                      if (habit.targetCount > 1) {
                                        await incrementHabit(habit.id);
                                      } else {
                                        await toggleHabit(habit.id);
                                      }
                                    }}
                                    style={{
                                      padding: '2px 8px',
                                      fontSize: '0.65rem',
                                      background: isCompleted ? 'rgba(46, 213, 115, 0.12)' : 'rgba(var(--accent-primary-rgb), 0.08)',
                                      border: isCompleted ? '1px solid rgba(46, 213, 115, 0.35)' : '1px solid rgba(var(--accent-primary-rgb), 0.25)',
                                      borderRadius: '10px',
                                      color: isCompleted ? 'var(--accent-success)' : 'var(--accent-primary-light)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {isCompleted ? <Check size={10} strokeWidth={3} /> : <Icon name={habit.icon || 'Target'} size={10} />}
                                    <span style={{ fontSize: '0.6rem', fontWeight: 650 }}>
                                      {habit.title}{displayProgress}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Linked Tasks Checklist */}
                          {(() => {
                            const blockTasks = tasks.filter(t => t.linkedBlockId === block.id);
                            if (blockTasks.length === 0) return null;
                            return (
                              <div 
                                style={{ 
                                  display: 'flex', 
                                  flexDirection: 'column', 
                                  gap: '6px', 
                                  marginTop: '8px', 
                                  background: 'rgba(255, 255, 255, 0.02)', 
                                  border: '1px solid rgba(255, 255, 255, 0.05)', 
                                  borderRadius: '10px', 
                                  padding: '8px',
                                  width: '100%',
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <Icon name="CheckSquare" size={10} style={{ color: 'var(--accent-primary-light)' }} />
                                  <span>Tarefas Vinculadas</span>
                                </div>
                                {blockTasks.map((task) => {
                                  const isCompleted = task.status === 'completed';
                                  const priorityColors = {
                                    low: '#636e72',
                                    medium: '#fdcb6e',
                                    high: '#e17055',
                                    urgent: '#d63031',
                                  };
                                  return (
                                    <div
                                      key={task.id}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '0.75rem',
                                        color: isCompleted ? 'var(--text-muted)' : 'var(--text-primary)',
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await updateTaskStatus(task.id, isCompleted ? 'pending' : 'completed');
                                        }}
                                        style={{
                                          width: '14px',
                                          height: '14px',
                                          borderRadius: '3px',
                                          border: isCompleted ? '1.5px solid var(--accent-success)' : '1.5px solid rgba(255, 255, 255, 0.3)',
                                          backgroundColor: isCompleted ? 'var(--accent-success)' : 'transparent',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: '#fff',
                                          cursor: 'pointer',
                                          padding: 0,
                                        }}
                                      >
                                        {isCompleted && <Check size={8} strokeWidth={4} />}
                                      </button>
                                      <span style={{ textDecoration: isCompleted ? 'line-through' : 'none', flex: 1 }}>
                                        {task.title}
                                      </span>
                                      <span
                                        style={{
                                          width: '5px',
                                          height: '5px',
                                          borderRadius: '50%',
                                          backgroundColor: priorityColors[task.priority] || '#ccc',
                                        }}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}

                          {block.note && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              <span style={{ fontStyle: 'italic' }}>{block.note}</span>
                            </div>
                          )}
                        </div>

                        {/* Far Right Checklist Button & Edit Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '12px' }}>
                          <button
                            className="btn btn--ghost btn--icon-sm"
                            title="Editar Bloco"
                            onClick={() => handleEdit(block)}
                            style={{ opacity: 0.5 }}
                          >
                            <Edit2 size={14} />
                          </button>
                          
                          <button
                            onClick={() => updateBlockStatus(block.id, block.status === 'completed' ? 'pending' : 'completed')}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              border: '2px solid',
                              borderColor: block.status === 'completed' ? 'var(--accent-success)' : 'rgba(255, 255, 255, 0.25)',
                              backgroundColor: block.status === 'completed' ? 'var(--accent-success)' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: block.status === 'completed' ? '#fff' : 'transparent',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              flexShrink: 0,
                            }}
                          >
                            <Check size={14} strokeWidth={3.5} color={block.status === 'completed' ? '#fff' : 'transparent'} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coluna Direita: Painel Lateral de Hábitos */}
          <div className="card glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'sticky', top: '24px' }}>
            {/* Header do Painel */}
            <div style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '12px' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Icon name="Link2" size={18} style={{ color: 'var(--accent-primary-light)' }} />
                <span>Hábitos da Rotina</span>
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', marginBottom: 0 }}>
                Gerencie e registre hábitos vinculados aos blocos selecionados.
              </p>
            </div>

            {/* Lista de Hábitos Vinculados */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {linkedHabitsData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', background: 'rgba(255, 255, 255, 0.01)', borderRadius: '12px', border: '1px dashed rgba(255, 255, 255, 0.08)' }}>
                  <Icon name="Link" size={24} style={{ color: 'var(--text-muted)', marginBottom: '8px', opacity: 0.5 }} />
                  <div>Nenhum hábito vinculado.</div>
                  <div style={{ fontSize: '0.75rem', marginTop: '4px' }}>Vincule um hábito abaixo ou editando um bloco.</div>
                </div>
              ) : (
                linkedHabitsData.map(({ block, link, habit }) => {
                  const log = todayLogs.find((l) => l.habitId === habit.id);
                  const isCompleted = !!log?.completed;
                  const currentCount = log?.count || 0;
                  const displayProgress = habit.targetCount > 1 ? ` (${currentCount}/${habit.targetCount})` : '';
                  const triggerLabel = link.triggerType === 'on_block_completed' ? 'Ao Concluir' : link.triggerType === 'start_of_block' ? 'Ao Iniciar' : 'Ao Terminar';

                  return (
                    <div
                      key={link.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '12px',
                        background: isCompleted ? 'rgba(46, 213, 115, 0.04)' : 'rgba(255, 255, 255, 0.02)',
                        borderRadius: '12px',
                        border: isCompleted ? '1px solid rgba(46, 213, 115, 0.25)' : '1px solid rgba(255, 255, 255, 0.06)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {/* Checkbox Circular */}
                      <button
                        type="button"
                        onClick={async () => {
                          if (habit.targetCount > 1) {
                            await incrementHabit(habit.id);
                          } else {
                            await toggleHabit(habit.id);
                          }
                        }}
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          border: '2px solid',
                          borderColor: isCompleted ? 'var(--accent-success)' : 'rgba(255, 255, 255, 0.25)',
                          backgroundColor: isCompleted ? 'var(--accent-success)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        {isCompleted && <Check size={12} strokeWidth={3.5} color="white" />}
                      </button>

                      {/* Info do Hábito */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '0.85rem',
                              fontWeight: 750,
                              color: isCompleted ? 'var(--text-muted)' : 'var(--text-primary)',
                              textDecoration: isCompleted ? 'line-through' : 'none',
                            }}
                          >
                            {habit.title}{displayProgress}
                          </span>
                        </div>

                        {/* Metadados */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            {block.title} ({block.startTime})
                          </span>
                          <span style={{ color: 'rgba(255,255,255,0.1)', fontSize: '0.7rem' }}>|</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary-light)', fontWeight: 600 }}>
                            {triggerLabel}
                          </span>
                        </div>
                      </div>

                      {/* Botão Desvincular */}
                      <button
                        type="button"
                        onClick={() => handleUnlinkHabit(block.id, link.id)}
                        className="btn btn--ghost btn--icon-sm"
                        style={{ color: 'var(--text-muted)', flexShrink: 0 }}
                        title="Desvincular hábito"
                      >
                        <Icon name="Unlink" size={12} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Formulário de Vinculação Rápida */}
            <div style={{ marginTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '16px' }}>
              <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px', margin: '0 0 12px 0' }}>
                <Icon name="PlusCircle" size={14} style={{ color: 'var(--accent-primary-light)' }} />
                <span>Vincular Hábito Existente</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Selecionar Hábito */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Selecione o Hábito</label>
                  <select
                    className="form-input"
                    value={linkingHabitId}
                    onChange={(e) => setLinkingHabitId(e.target.value)}
                    style={{ fontSize: '0.8rem', height: '36px', padding: '6px 10px' }}
                  >
                    <option value="">-- Escolha um hábito --</option>
                    {habits.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title} (Meta: {h.targetCount}x)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selecionar Bloco */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Vincular ao Bloco</label>
                  <select
                    className="form-input"
                    value={linkingBlockId}
                    onChange={(e) => setLinkingBlockId(e.target.value)}
                    style={{ fontSize: '0.8rem', height: '36px', padding: '6px 10px' }}
                  >
                    <option value="">-- Escolha um bloco de hoje --</option>
                    {sortedBlocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.startTime} - {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selecionar Gatilho & Botão */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Momento do Gatilho</label>
                    <select
                      className="form-input"
                      value={linkingTrigger}
                      onChange={(e) => setLinkingTrigger(e.target.value as any)}
                      style={{ fontSize: '0.8rem', height: '36px', padding: '6px 10px' }}
                    >
                      <option value="on_block_completed">Ao Concluir</option>
                      <option value="start_of_block">Ao Iniciar</option>
                      <option value="end_of_block">Ao Terminar</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={!linkingBlockId || !linkingHabitId}
                    onClick={handleLinkHabitDirectly}
                    style={{
                      height: '36px',
                      padding: '0 16px',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Icon name="Link" size={14} />
                    <span>Vincular</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Modo Semanal: Grade Visual de Cápsulas (Mockup 2) */
        <div 
          ref={weeklyScrollContainerRef}
          style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '24px', padding: '20px', overflowX: 'auto', backdropFilter: 'blur(12px)', boxShadow: 'var(--shadow-md)', scrollBehavior: 'smooth' }}
        >
          <div style={{ display: 'flex', minWidth: '700px', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '12px' }}>
            <div style={{ width: '60px', flexShrink: 0 }} />
            {weekDays.map((day) => {
              const isSelected = selectedDate === day.dateStr;
              return (
                <div 
                  key={day.dateStr} 
                  onClick={() => setSelectedDate(day.dateStr)}
                  style={{ 
                    flex: 1, 
                    textAlign: 'center', 
                    cursor: 'pointer', 
                    padding: '8px', 
                    borderRadius: '12px', 
                    background: isSelected ? 'var(--text-primary)' : 'transparent',
                    color: isSelected ? 'var(--bg-primary)' : 'inherit',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: isSelected ? 'inherit' : 'var(--text-secondary)', fontWeight: 600, opacity: isSelected ? 0.8 : 1 }}>
                    {day.dayLabel}
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, marginTop: '2px' }}>
                    {day.dayNum}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div style={{ display: 'flex', position: 'relative', height: '810px', minWidth: '700px', overflowY: 'hidden' }}>
            {/* Eixo de Horas */}
            <div style={{ width: '60px', flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingRight: '8px', borderRight: '1px solid var(--border)', height: '810px', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {Array.from({ length: 19 }).map((_, idx) => {
                const hour = 5 + idx;
                return (
                  <div key={hour} style={{ height: '45px', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', paddingTop: '0px' }}>
                    {String(hour).padStart(2, '0')}:00
                  </div>
                );
              })}
            </div>
            
            {/* Colunas dos Dias */}
            <div style={{ display: 'flex', flex: 1, position: 'relative', height: '810px' }}>
              {/* Linhas horizontais de fundo */}
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                {Array.from({ length: 19 }).map((_, idx) => (
                  <div key={idx} style={{ width: '100%', height: '1px', borderBottom: '1px dashed rgba(255, 255, 255, 0.05)' }} />
                ))}
              </div>
              
              {/* Colunas */}
              {weekDays.map((day) => {
                const dayBlocks = weeklyBlocks.filter(b => b.date === day.dateStr);
                return (
                  <div key={day.dateStr} style={{ flex: 1, position: 'relative', height: '810px', borderRight: '1px solid rgba(255, 255, 255, 0.03)' }}>
                    {dayBlocks.map((block) => {
                      const startMin = parseTimeToMinutes(block.startTime);
                      const endMin = parseTimeToMinutes(block.endTime);
                      
                      // Limita blocos dentro das 05h00 e 23h00 na grade
                      const startLimit = Math.max(5 * 60, Math.min(23 * 60, startMin));
                      const endLimit = Math.max(5 * 60, Math.min(23 * 60, endMin));
                      
                      const top = ((startLimit - 5 * 60) / 60) * 45;
                      const height = Math.max(28, ((endLimit - startLimit) / 60) * 45);
                      const config = BLOCK_TYPE_CONFIG[block.type];
                      
                      return (
                        <div
                          key={block.id}
                          onClick={() => handleEdit(block)}
                          style={{
                            position: 'absolute',
                            top: `${top}px`,
                            height: `${height}px`,
                            left: '4px',
                            right: '4px',
                            borderRadius: '16px',
                            backgroundColor: config?.color || 'var(--border-light)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: 'var(--shadow-sm)',
                            transition: 'all 0.2s ease',
                            zIndex: 2,
                            opacity: block.status === 'completed' ? 0.65 : 0.9,
                            border: block.status === 'completed' ? '1.5px solid rgba(255, 255, 255, 0.25)' : 'none',
                          }}
                          className="hover-scale"
                          title={`${block.title} (${block.startTime} - ${block.endTime})`}
                        >
                          <Icon name={config?.emoji || 'HelpCircle'} size={height < 35 ? 12 : 16} color="#fff" />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Escolha de Salvamento de Bloco Recorrente */}
      <Modal
        isOpen={showRecurrenceSaveModal}
        onClose={() => setShowRecurrenceSaveModal(false)}
        title="Editar Bloco Recorrente"
        footer={
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', width: '100%' }}>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setShowRecurrenceSaveModal(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={async () => {
                setShowRecurrenceSaveModal(false);
                if (pendingSaveData) {
                  await executeSave(pendingSaveData, false);
                }
              }}
              style={{ color: 'var(--accent-primary-light)' }}
            >
              Apenas este dia
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={async () => {
                setShowRecurrenceSaveModal(false);
                if (pendingSaveData) {
                  await executeSave(pendingSaveData, true);
                }
              }}
            >
              Todos os dias futuros
            </button>
          </div>
        }
      >
        <div style={{ padding: '8px 0' }}>
          <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
            Este bloco de rotina é recorrente. Como você deseja salvar as alterações feitas em <strong>"{pendingSaveData?.title}"</strong>?
          </p>
          <ul style={{ marginTop: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)', paddingLeft: '20px', lineHeight: 1.6 }}>
            <li><strong>Apenas este dia:</strong> Altera somente o bloco do dia selecionado ({selectedDate}). O histórico e os dias futuros não serão afetados.</li>
            <li><strong>Todos os dias futuros:</strong> Aplica a alteração para hoje e todas as repetições futuras deste bloco, mantendo o histórico de dias passados intacto.</li>
          </ul>
        </div>
      </Modal>

      <BlockFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingBlock(null);
        }}
        onSave={handleSave}
        onDelete={handleDelete}
        initial={editingBlock}
      />

      <VoiceRoutineCreator
        isOpen={showVoiceCreator}
        onClose={() => setShowVoiceCreator(false)}
      />
    </div>
  );
}

interface BlockFormData {
  title: string;
  startTime: string;
  endTime: string;
  type: RoutineBlockType;
  note: string;
  linkedHabits?: BlockHabitLink[];
  lifeAreaId?: string;
  projectId?: string;
  recurrence?: 'none' | 'daily' | 'weekly';
  customDays?: number[];
  applyToAll?: boolean;
}

interface BlockFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: BlockFormData) => void;
  onDelete?: (id: string) => void;
  initial: RoutineBlock | null;
}

function BlockFormModal({ isOpen, onClose, onSave, onDelete, initial }: BlockFormModalProps) {
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');
  const [type, setType] = useState<RoutineBlockType>('work');
  const [note, setNote] = useState('');
  const [linkedHabits, setLinkedHabits] = useState<BlockHabitLink[]>([]);
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [projectId, setProjectId] = useState('');

  // Recurrence states
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekly'>('none');
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const { habits, loadHabits, addHabit } = useHabitStore();
  const { areas, loadAreas, projects, loadProjects } = useLifeAreaStore();

  // Local state for search & quick create
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickHabitTitle, setQuickHabitTitle] = useState('');
  const [quickHabitIcon, setQuickHabitIcon] = useState('Target');
  const [quickHabitTarget, setQuickHabitTarget] = useState(1);

  useEffect(() => {
    if (isOpen) {
      loadHabits();
      loadAreas();
      loadProjects();
    }
  }, [isOpen, loadHabits, loadAreas, loadProjects]);

  useEffect(() => {
    if (initial) {
      setTitle(initial.title);
      setStartTime(initial.startTime);
      setEndTime(initial.endTime);
      setType(initial.type);
      setNote(initial.note || '');
      setLinkedHabits(initial.linkedHabits || []);
      setLifeAreaId(initial.lifeAreaId || '');
      setProjectId(initial.projectId || '');
      setRecurrence('none');
    } else {
      setTitle('');
      setStartTime('08:00');
      setEndTime('09:00');
      setType('work');
      setNote('');
      setLinkedHabits([]);
      setLifeAreaId('');
      setProjectId('');
      setRecurrence('none');
      setCustomDays([1, 2, 3, 4, 5]);
    }
    setSearchQuery('');
    setShowQuickCreate(false);
    setQuickHabitTitle('');
    setQuickHabitIcon('Target');
    setQuickHabitTarget(1);
  }, [initial, isOpen]);

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLifeAreaId(e.target.value);
    setProjectId('');
  };

  const handleQuickCreateHabit = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!quickHabitTitle.trim()) return;

    const snapshotBefore = [...habits];
    await addHabit({
      title: quickHabitTitle.trim(),
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      targetCount: quickHabitTarget,
      icon: quickHabitIcon,
      color: '#d4a373',
      lifeAreaId: lifeAreaId || undefined,
      projectId: projectId || undefined,
    });

    // Refresh store
    await loadHabits();

    const snapshotAfter = useHabitStore.getState().habits;
    const newHabit = snapshotAfter.find((h) => !snapshotBefore.some((b) => b.id === h.id));
    if (newHabit) {
      setLinkedHabits([
        ...linkedHabits,
        { id: generateId(), habitId: newHabit.id, triggerType: 'on_block_completed' },
      ]);
    }

    setQuickHabitTitle('');
    setQuickHabitIcon('Target');
    setQuickHabitTarget(1);
    setShowQuickCreate(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ 
      title: title.trim(), 
      startTime, 
      endTime, 
      type, 
      note: note.trim(), 
      linkedHabits,
      lifeAreaId: lifeAreaId || undefined,
      projectId: projectId || undefined,
      recurrence,
      customDays,
    });
  };

  const filteredHabits = habits.filter((h) =>
    h.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Editar Bloco' : 'Novo Bloco de Rotina'}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
          {initial && onDelete ? (
            <button
              type="button"
              className="btn"
              style={{
                backgroundColor: 'rgba(214, 48, 49, 0.08)',
                color: '#e17055',
                border: '1px solid rgba(214, 48, 49, 0.2)',
                borderRadius: '12px',
                padding: '8px 16px',
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
              onClick={() => onDelete(initial.id)}
            >
              Excluir
            </button>
          ) : <div />}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="button" className="btn btn--primary" onClick={handleSubmit}>
              {initial ? 'Salvar' : 'Criar Bloco'}
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Título</label>
          <input
            className="form-input"
            type="text"
            placeholder="Ex: Reunião Diária de Alinhamento"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Início</label>
            <input
              className="form-input"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Fim</label>
            <input
              className="form-input"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Tipo de Bloco</label>
          <select
            className="form-input"
            value={type}
            onChange={(e) => setType(e.target.value as RoutineBlockType)}
          >
            {Object.entries(BLOCK_TYPE_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group">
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
          <div className="form-group">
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
        <div className="form-group">
          <label className="form-label">Observação (opcional)</label>
          <textarea
            className="form-input form-textarea"
            placeholder="Anotações ou links importantes..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* Recorrência (apenas na criação) */}
        {!initial && (
          <>
            <div className="form-group">
              <label className="form-label">Recorrência</label>
              <select
                className="form-input"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as any)}
              >
                <option value="none">Não repetir (Apenas hoje)</option>
                <option value="daily">Todos os dias</option>
                <option value="weekly">Dias específicos da semana...</option>
              </select>
            </div>

            {recurrence === 'weekly' && (
              <div className="form-group">
                <label className="form-label">Repetir nos dias</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {[
                    { value: 0, label: 'Dom' },
                    { value: 1, label: 'Seg' },
                    { value: 2, label: 'Ter' },
                    { value: 3, label: 'Qua' },
                    { value: 4, label: 'Qui' },
                    { value: 5, label: 'Sex' },
                    { value: 6, label: 'Sáb' },
                  ].map((day) => {
                    const isSelected = customDays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setCustomDays(customDays.filter((d) => d !== day.value));
                          } else {
                            setCustomDays([...customDays, day.value].sort());
                          }
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '12px',
                          border: '1px solid',
                          borderColor: isSelected ? 'var(--accent-primary-light)' : 'var(--border)',
                          backgroundColor: isSelected ? 'var(--accent-primary-light)' : 'rgba(255, 255, 255, 0.02)',
                          color: isSelected ? '#fff' : 'var(--text-secondary)',
                          fontWeight: 650,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* Lógica de recorrência gerenciada por caixa de diálogo de salvamento */}

        {/* Habit Stacking */}
        <div className="form-group" style={{ marginTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '16px' }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Icon name="Link2" size={14} style={{ color: 'var(--accent-primary-light)' }} />
            <span>Hábitos Empilhados (Habit Stacking)</span>
          </label>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            Selecione hábitos para vincular a este bloco de rotina ou crie um novo na hora.
          </p>

          {/* Search and Quick Create Buttons */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Buscar hábitos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '32px', height: '36px', fontSize: '0.85rem' }}
              />
              <div style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                <Icon name="Search" size={14} />
              </div>
            </div>
            <button
              type="button"
              className="btn btn--secondary"
              style={{ padding: '0 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', height: '36px' }}
              onClick={() => setShowQuickCreate(!showQuickCreate)}
            >
              {showQuickCreate ? <Icon name="X" size={14} /> : <Icon name="Plus" size={14} />}
              <span>Hábito Rápido</span>
            </button>
          </div>

          {/* Inline Quick Habit Creator */}
          {showQuickCreate && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '10px',
                padding: '12px',
                marginBottom: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Icon name="Sparkles" size={12} style={{ color: 'var(--accent-primary-light)' }} />
                <span>Criar Novo Hábito Rápido</span>
              </h4>
              
              <div className="form-group" style={{ margin: 0 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Título do Hábito (ex: Ler 10 páginas)"
                  value={quickHabitTitle}
                  onChange={(e) => setQuickHabitTitle(e.target.value)}
                  style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ margin: 0, flex: 1 }}>
                  <label className="form-label" style={{ fontSize: '0.7rem', marginBottom: '4px' }}>Meta Diária (vezes)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    value={quickHabitTarget}
                    onChange={(e) => setQuickHabitTarget(Math.max(1, parseInt(e.target.value) || 1))}
                    style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                  />
                </div>
                
                <div className="form-group" style={{ margin: 0, flex: 2 }}>
                  <label className="form-label" style={{ fontSize: '0.7rem', marginBottom: '4px' }}>Ícone</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', background: 'rgba(0,0,0,0.2)', padding: '4px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    {['Target', 'Activity', 'BookOpen', 'Heart', 'Smile', 'Coffee', 'Dumbbell', 'Droplet', 'Brain', 'Clock', 'Zap', 'Flame', 'Music', 'Star'].map((iconName) => (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setQuickHabitIcon(iconName)}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: quickHabitIcon === iconName ? 'var(--accent-primary-light)' : 'transparent',
                          border: 'none',
                          color: quickHabitIcon === iconName ? 'white' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          padding: 0,
                        }}
                        title={iconName}
                      >
                        <Icon name={iconName} size={12} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="btn btn--secondary"
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => {
                    setShowQuickCreate(false);
                    setQuickHabitTitle('');
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  disabled={!quickHabitTitle.trim()}
                  onClick={handleQuickCreateHabit}
                >
                  Criar e Vincular
                </button>
              </div>
            </div>
          )}

          {/* Habits Selection List (Glassmorphic) */}
          {habits.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '12px' }}>
              Nenhum hábito cadastrado. Use o botão acima para criar seu primeiro!
            </div>
          ) : filteredHabits.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '12px' }}>
              Nenhum hábito corresponde à busca.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
              {filteredHabits.map((habit) => {
                const link = linkedHabits.find((l) => l.habitId === habit.id);
                const isLinked = !!link;
                
                return (
                  <div
                    key={habit.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '10px 12px',
                      background: isLinked ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'rgba(255, 255, 255, 0.02)',
                      borderRadius: '10px',
                      border: isLinked ? '1px solid var(--accent-primary)' : '1px solid rgba(255, 255, 255, 0.08)',
                      boxShadow: 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '12px' }}>
                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flex: 1 }}
                        onClick={() => {
                          if (isLinked) {
                            setLinkedHabits(linkedHabits.filter((l) => l.habitId !== habit.id));
                          } else {
                            setLinkedHabits([...linkedHabits, { id: generateId(), habitId: habit.id, triggerType: 'on_block_completed' }]);
                          }
                        }}
                      >
                        <div
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '4px',
                            border: '2px solid',
                            borderColor: isLinked ? 'var(--accent-primary-light)' : 'rgba(255, 255, 255, 0.3)',
                            backgroundColor: isLinked ? 'var(--accent-primary-light)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {isLinked && <Check size={12} strokeWidth={3} color="white" />}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              backgroundColor: isLinked ? 'rgba(var(--accent-primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.04)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: isLinked ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                            }}
                          >
                            <Icon name={habit.icon || 'Target'} size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{habit.title}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Meta: {habit.targetCount}x</div>
                          </div>
                        </div>
                      </div>
                      
                      {isLinked && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Gatilho:</span>
                          <select
                            style={{
                              background: 'var(--bg-primary)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              borderRadius: '6px',
                              color: 'var(--text-primary)',
                              fontSize: '0.75rem',
                              padding: '4px 8px',
                              outline: 'none',
                              cursor: 'pointer',
                            }}
                            value={link.triggerType}
                            onChange={(e) => {
                              setLinkedHabits(linkedHabits.map((l) => l.habitId === habit.id ? { ...l, triggerType: e.target.value as any } : l));
                            }}
                          >
                            <option value="on_block_completed">Ao Concluir</option>
                            <option value="start_of_block">Ao Iniciar</option>
                            <option value="end_of_block">Ao Terminar</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
