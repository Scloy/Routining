import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTaskStore } from '../stores/taskStore';
import { Modal } from '../components/common/Modal';
import type { Task, TaskPriority, TaskStatus } from '../types/task';
import { PRIORITY_CONFIG } from '../types/task';
import { Plus, Check, Trash2, Edit2, Calendar, List, LayoutGrid } from 'lucide-react';
import { Icon } from '../components/ui/Icon';
import { db } from '../database/db';
import type { RoutineBlock } from '../types/routine';
import { parseNLPTask } from '../utils/nlpParser';

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { tasks, loadTasks, addTask, updateTaskStatus, deleteTask, updateTask } = useTaskStore();
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'weekly'>('weekly'); // Default to Weekly Planner (Tweek style)
  
  // Quick Add inputs state
  const [listQuickAdd, setListQuickAdd] = useState('');
  const [weeklyQuickAdds, setWeeklyQuickAdds] = useState<Record<string, string>>({});

  // Drag and drop states
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Routine blocks state
  const [routineBlocks, setRoutineBlocks] = useState<RoutineBlock[]>([]);

  // Scratchpad quick-add states
  const [scratchpadTitle, setScratchpadTitle] = useState('');
  const [scratchpadPriority, setScratchpadPriority] = useState<TaskPriority>('medium');
  const [scratchpadLinkedBlock, setScratchpadLinkedBlock] = useState('');

  // Drag over wabi-sabi styling
  const dragOverStyle = {
    transform: 'scale(1.02)',
    borderColor: 'var(--accent-primary-light)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    boxShadow: 'none',
    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
  };

  useEffect(() => {
    const fetchBlocks = async () => {
      const list = await db.routineBlocks.toArray();
      // Sort: latest dates first, then by start time
      list.sort((a, b) => b.date.localeCompare(a.date) || a.startTime.localeCompare(b.startTime));
      setRoutineBlocks(list);
    };
    fetchBlocks();
  }, [tasks]); // Refresh when tasks are modified

  const handleAddScratchpad = async () => {
    if (!scratchpadTitle.trim()) return;
    const parsed = parseNLPTask(scratchpadTitle.trim());
    await addTask({
      title: parsed.title,
      priority: scratchpadPriority !== 'medium' ? scratchpadPriority : parsed.priority,
      status: 'pending',
      dueDate: parsed.dueDate,
      tags: parsed.tags,
      linkedBlockId: scratchpadLinkedBlock || undefined,
    });
    setScratchpadTitle('');
    setScratchpadPriority('medium');
    setScratchpadLinkedBlock('');
  };

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setEditingTask(null);
      setShowForm(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('create');
      setSearchParams(newParams);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Date helpers
  const formatToLocalDateStr = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getWeekDates = () => {
    const current = new Date();
    const day = current.getDay();
    // Adjust distance so Monday is the first day (0 is Sun, 1 is Mon, etc.)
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

  const formatToDayMonth = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  };

  // Filters tasks based on status
  const filterTaskByStatus = (t: Task) => {
    if (filter === 'pending') return t.status === 'pending';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  };

  // Sorted list tasks
  const listTasksFiltered = tasks
    .filter(filterTaskByStatus)
    .sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;
      const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

  const handleSave = async (data: TaskFormData) => {
    if (editingTask) {
      await updateTask(editingTask.id, {
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.dueDate,
        linkedBlockId: data.linkedBlockId || undefined,
      });
    } else {
      await addTask({
        title: data.title,
        description: data.description,
        priority: data.priority,
        status: 'pending',
        dueDate: data.dueDate,
        tags: [],
        linkedBlockId: data.linkedBlockId || undefined,
      });
    }
    setShowForm(false);
    setEditingTask(null);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir esta tarefa?')) {
      await deleteTask(id);
    }
  };

  // Quick Add actions
  const handleListQuickAdd = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && listQuickAdd.trim()) {
      const parsed = parseNLPTask(listQuickAdd.trim());
      await addTask({
        title: parsed.title,
        priority: parsed.priority,
        status: 'pending',
        dueDate: parsed.dueDate,
        tags: parsed.tags,
      });
      setListQuickAdd('');
    }
  };

  const handleWeeklyQuickAdd = async (dateStr: string, key: string, e: React.KeyboardEvent<HTMLInputElement>) => {
    const val = weeklyQuickAdds[key] || '';
    if (e.key === 'Enter' && val.trim()) {
      const parsed = parseNLPTask(val.trim(), dateStr);
      await addTask({
        title: parsed.title,
        priority: parsed.priority,
        status: 'pending',
        dueDate: parsed.dueDate || dateStr || undefined,
        tags: parsed.tags,
      });
      setWeeklyQuickAdds({
        ...weeklyQuickAdds,
        [key]: '',
      });
    }
  };

  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  // Render a single notebook task row
  const renderNotebookTaskItem = (task: Task) => (
    <div
      key={task.id}
      className={`notebook-task-item notebook-task-item--${task.priority} ${task.status === 'completed' ? 'notebook-task-item--completed' : ''}`}
      draggable={task.status !== 'completed'}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id);
        setDraggedTaskId(task.id);
      }}
      onDragEnd={() => {
        setDraggedTaskId(null);
        setDragOverKey(null);
      }}
      style={{ cursor: task.status === 'completed' ? 'default' : 'grab' }}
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
          title={task.description || 'Clique para editar'}
          onClick={() => {
            setEditingTask(task);
            setShowForm(true);
          }}
        >
          <span className="notebook-task-item__title-text">{task.title}</span>
        </span>
      </div>
      <div className="notebook-task-item__actions">
        <button
          className="btn btn--ghost btn--icon-sm"
          title="Editar"
          onClick={() => {
            setEditingTask(task);
            setShowForm(true);
          }}
          style={{ width: '22px', height: '22px' }}
        >
          <Edit2 size={12} />
        </button>
        <button
          className="btn btn--ghost btn--icon-sm"
          style={{ color: 'var(--accent-danger)', width: '22px', height: '22px' }}
          title="Excluir"
          onClick={() => handleDelete(task.id)}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="page-container" style={{ maxWidth: viewMode === 'weekly' ? '1200px' : '800px' }}>
      <div
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <h1 className="page-header__title">Tarefas</h1>
          <p className="page-header__subtitle">
            {pendingCount} pendentes · {completedCount} concluídas
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '3px', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setViewMode('weekly')}
              className="btn btn--sm"
              style={{
                borderRadius: 'calc(var(--radius-md) - 2px)',
                padding: '6px 12px',
                background: viewMode === 'weekly' ? 'var(--bg-input)' : 'transparent',
                boxShadow: viewMode === 'weekly' ? 'var(--shadow-sm)' : 'none',
                color: viewMode === 'weekly' ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                gap: '6px'
              }}
              title="Planejador Semanal"
            >
              <LayoutGrid size={14} />
              Semana
            </button>
            <button
              onClick={() => setViewMode('list')}
              className="btn btn--sm"
              style={{
                borderRadius: 'calc(var(--radius-md) - 2px)',
                padding: '6px 12px',
                background: viewMode === 'list' ? 'var(--bg-input)' : 'transparent',
                boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
                color: viewMode === 'list' ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                gap: '6px'
              }}
              title="Caderno Pautado"
            >
              <List size={14} />
              Caderno
            </button>
          </div>

          <button
            className="btn btn--primary"
            onClick={() => {
              setEditingTask(null);
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            Nova Tarefa
          </button>
        </div>
      </div>

      {/* Filter Tabs & Quick Instructions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          {(['all', 'pending', 'completed'] as const).map((f) => (
            <button
              key={f}
              className={`btn btn--sm ${filter === f ? 'btn--primary' : 'btn--secondary'}`}
              style={{ borderRadius: 'var(--radius-md)', padding: '6px 12px' }}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Todas' : f === 'pending' ? 'Pendentes' : 'Concluídas'}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          💡 Pressione Enter no final do caderno para adicionar instantaneamente.
        </div>
      </div>

      {/* RENDER LIST VIEW */}
      {viewMode === 'list' && (
        <div className="ruled-paper animate-fade-in" style={{ minHeight: '400px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {listTasksFiltered.map(renderNotebookTaskItem)}
            
            {/* Inline Quick Add at bottom of notebook */}
            <div className="notebook-quick-add">
              <Plus size={14} style={{ color: 'var(--text-muted)', marginLeft: '2px', flexShrink: 0 }} />
              <input
                type="text"
                className="notebook-quick-add__input"
                placeholder="Escreva e aperte Enter para adicionar..."
                value={listQuickAdd}
                onChange={(e) => setListQuickAdd(e.target.value)}
                onKeyDown={handleListQuickAdd}
              />
            </div>

            {listTasksFiltered.length === 0 && !listQuickAdd && (
              <div style={{ padding: '64px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Nenhuma tarefa pendente neste caderno.
              </div>
            )}
          </div>
        </div>
      )}

      {/* RENDER WEEKLY PLANNER VIEW (Tweek Style) */}
      {viewMode === 'weekly' && (
        <div className="weekly-planner-grid animate-fade-in">
          {/* Render 7 Days of the Week */}
          {weekDates.map((date) => {
            const dateStr = formatToLocalDateStr(date);
            const isToday = dateStr === todayStr;
            const dayName = getPortugueseDayName(date);
            const dayLabel = formatToDayMonth(date);
            const key = dateStr;

            const dayTasks = tasks
              .filter(t => t.dueDate === dateStr)
              .filter(filterTaskByStatus)
              .sort((a, b) => {
                const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
              });

            return (
              <div
                key={key}
                className={`weekly-day-card ${isToday ? 'weekly-day-card--today' : ''}`}
                style={dragOverKey === key ? dragOverStyle : {}}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDragEnter={() => {
                  setDragOverKey(key);
                }}
                onDragLeave={() => {
                  if (dragOverKey === key) setDragOverKey(null);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (taskId) {
                    await updateTask(taskId, { dueDate: dateStr });
                  }
                  setDragOverKey(null);
                  setDraggedTaskId(null);
                }}
              >
                <div className="weekly-day-card__header">
                  <span className="weekly-day-card__name">{dayName}</span>
                  <span className="weekly-day-card__date">{dayLabel}</span>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {dayTasks.map(renderNotebookTaskItem)}

                  {/* Day Quick Add */}
                  <div className="notebook-quick-add" style={{ marginTop: 'auto' }}>
                    <Plus size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input
                      type="text"
                      className="notebook-quick-add__input"
                      placeholder="Adicionar..."
                      value={weeklyQuickAdds[key] || ''}
                      onChange={(e) => setWeeklyQuickAdds({ ...weeklyQuickAdds, [key]: e.target.value })}
                      onKeyDown={(e) => handleWeeklyQuickAdd(dateStr, key, e)}
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {/* Render "Sem Data" (Someday) Column */}
          <div 
            className="weekly-day-card" 
            style={{ 
              borderStyle: 'dashed',
              ...(dragOverKey === 'nodate' ? dragOverStyle : {})
            }}
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDragEnter={() => {
              setDragOverKey('nodate');
            }}
            onDragLeave={() => {
              if (dragOverKey === 'nodate') setDragOverKey(null);
            }}
            onDrop={async (e) => {
              e.preventDefault();
              const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
              if (taskId) {
                await updateTask(taskId, { dueDate: undefined });
              }
              setDragOverKey(null);
              setDraggedTaskId(null);
            }}
          >
            <div className="weekly-day-card__header">
              <span className="weekly-day-card__name" style={{ color: 'var(--text-secondary)' }}>Sem Data</span>
              <span className="weekly-day-card__date">Algum dia</span>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              {tasks
                .filter(t => !t.dueDate)
                .filter(filterTaskByStatus)
                .map(renderNotebookTaskItem)}

              {/* Improved Scratchpad Quick Add Card */}
              <div 
                style={{
                  marginTop: 'auto',
                  padding: '12px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <input
                  type="text"
                  placeholder="Nova tarefa..."
                  value={scratchpadTitle}
                  onChange={(e) => setScratchpadTitle(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '6px 8px',
                    fontSize: '0.8rem',
                    color: 'var(--text-primary)',
                    outline: 'none',
                  }}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && scratchpadTitle.trim()) {
                      await handleAddScratchpad();
                    }
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  {/* Dot priority selector */}
                  <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    {(['low', 'medium', 'high', 'urgent'] as TaskPriority[]).map((p) => {
                      const isActive = scratchpadPriority === p;
                      const colorMap = {
                        low: '#636e72',
                        medium: '#fdcb6e',
                        high: '#e17055',
                        urgent: '#d63031',
                      };
                      const labelMap = {
                        low: 'Baixa',
                        medium: 'Média',
                        high: 'Alta',
                        urgent: 'Urgente',
                      };
                      return (
                        <button
                          key={p}
                          type="button"
                          title={`Prioridade: ${labelMap[p]}`}
                          onClick={() => setScratchpadPriority(p)}
                          style={{
                            width: '14px',
                            height: '14px',
                            borderRadius: '50%',
                            backgroundColor: colorMap[p],
                            border: isActive ? '1.5px solid #fff' : '1.5px solid transparent',
                            cursor: 'pointer',
                            padding: 0,
                            boxShadow: 'none',
                            transform: isActive ? 'scale(1.15)' : 'scale(1)',
                            transition: 'all 0.15s ease',
                          }}
                        />
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddScratchpad}
                    disabled={!scratchpadTitle.trim()}
                    style={{
                      padding: '4px 8px',
                      height: 'auto',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: scratchpadTitle.trim() ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.05)',
                      color: scratchpadTitle.trim() ? '#fff' : 'var(--text-muted)',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={12} />
                    Add
                  </button>
                </div>

                {/* Routine block selection */}
                <select
                  value={scratchpadLinkedBlock}
                  onChange={(e) => setScratchpadLinkedBlock(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '4px 6px',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">Vincular Rotina...</option>
                  {routineBlocks.map((block) => (
                    <option key={block.id} value={block.id}>
                      {block.title} ({block.date} {block.startTime})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      <TaskFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingTask(null);
        }}
        onSave={handleSave}
        initial={editingTask}
        routineBlocks={routineBlocks}
      />
    </div>
  );
}

interface TaskFormData {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  linkedBlockId?: string;
}

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: TaskFormData) => void;
  initial: Task | null;
  routineBlocks: RoutineBlock[];
}

function TaskFormModal({ isOpen, onClose, onSave, initial, routineBlocks }: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [linkedBlockId, setLinkedBlockId] = useState('');

  useEffect(() => {
    if (initial) {
      setTitle(initial.title);
      setDescription(initial.description || '');
      setPriority(initial.priority);
      setDueDate(initial.dueDate || '');
      setLinkedBlockId(initial.linkedBlockId || '');
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setLinkedBlockId('');
    }
  }, [initial, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ 
      title: title.trim(), 
      description: description.trim(), 
      priority, 
      dueDate,
      linkedBlockId: linkedBlockId || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? 'Editar Tarefa' : 'Nova Tarefa'}
      footer={
        <>
          <button className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" onClick={handleSubmit}>
            {initial ? 'Salvar' : 'Criar Tarefa'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Título</label>
          <input className="form-input" type="text" placeholder="O que você precisa fazer?" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </div>
        <div className="form-group">
          <label className="form-label">Descrição (opcional)</label>
          <textarea className="form-input form-textarea" placeholder="Algum detalhe adicional..." value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Prioridade</label>
            <select className="form-input" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
              {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => {
                const emojiFallback = (name: string) => {
                  const map: Record<string, string> = {
                    Circle: '○', AlertCircle: '◑', AlertTriangle: '▲', AlertOctagon: '◼'
                  };
                  return map[name] || name;
                };
                return (
                  <option key={key} value={key}>
                    {emojiFallback(cfg.emoji)} {cfg.label}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Data Limite (opcional)</label>
            <input className="form-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <div className="form-group" style={{ marginTop: '12px' }}>
          <label className="form-label">Bloco de Rotina Vinculado (opcional)</label>
          <select 
            className="form-input" 
            value={linkedBlockId} 
            onChange={(e) => setLinkedBlockId(e.target.value)}
          >
            <option value="">Nenhum bloco selecionado</option>
            {routineBlocks.map((block) => (
              <option key={block.id} value={block.id}>
                {block.title} ({block.date} {block.startTime})
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
