import React, { useState } from 'react';
import { useSettingsStore } from '../stores/settingsStore';
import { ROUTINE_TEMPLATES, RoutineTemplate } from '../templates/routineTemplates';
import { recommendTemplates, OnboardingAnswers } from '../utils/onboardingRecommender';
import { applyRoutineTemplate } from '../utils/applyRoutineTemplate';
import { getToday, parseTimeToMinutes, minutesToTime } from '../utils/time';
import { db } from '../database/db';
import { Icon } from '../components/ui/Icon';
import { Sparkles, Clock, Compass, Dumbbell, BookOpen, Briefcase, Heart, Smile, ArrowRight, ArrowLeft, Check, Play, User } from 'lucide-react';

export function OnboardingPage() {
  const { updateSettings } = useSettingsStore();

  const [step, setStep] = useState<number>(1);
  const [userName, setUserName] = useState<string>('');
  const [mainFocus, setMainFocus] = useState<OnboardingAnswers['mainFocus']>('balanced');
  const [wakeUpTime, setWakeUpTime] = useState<string>('07:00');
  const [sleepTime, setSleepTime] = useState<string>('23:00');
  const [intensity, setIntensity] = useState<OnboardingAnswers['intensity']>('normal');
  const [selectedTemplate, setSelectedTemplate] = useState<RoutineTemplate | null>(null);

  // Recommendations based on current state
  const recommended = React.useMemo(() => {
    const answers: OnboardingAnswers = { mainFocus, wakeUpTime, sleepTime, intensity };
    return recommendTemplates(answers, ROUTINE_TEMPLATES);
  }, [mainFocus, wakeUpTime, sleepTime, intensity]);

  // Set default selected template when recommendations change
  React.useEffect(() => {
    if (recommended.length > 0 && !selectedTemplate) {
      setSelectedTemplate(recommended[0]);
    }
  }, [recommended, selectedTemplate]);

  const handleNext = () => {
    if (step < 5) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFinish = async () => {
    if (!selectedTemplate) return;
    
    // Save username if provided
    const nameToSave = userName.trim() || 'Usuário';
    await updateSettings({ 
      userName: nameToSave,
    });

    // Apply template
    await applyRoutineTemplate(selectedTemplate, {
      wakeUpTime,
      sleepTime,
      mode: 'full_replace',
      saveAsBuild: false
    });

    // Mark onboarding as completed
    await updateSettings({ 
      hasCompletedOnboarding: true 
    });
  };

  const handleSkip = async () => {
    // Save defaults and skip
    await updateSettings({ 
      userName: userName.trim() || 'Usuário',
      hasCompletedOnboarding: true 
    });
  };

  const handleStartFromScratch = async () => {
    // Clear routine blocks and habits, then complete onboarding
    await db.routineBlocks.clear();
    await db.habits.clear();
    await db.habitLogs.clear();
    await db.lifeAreas.clear();
    await db.projects.clear();

    await updateSettings({ 
      userName: userName.trim() || 'Usuário',
      hasCompletedOnboarding: true 
    });
  };

  // Focus Option Configurations
  const focusOptions = [
    { value: 'study', label: 'Estudos', desc: 'Aulas, revisões, preparação e leitura', icon: BookOpen, color: '#d4a373' },
    { value: 'work', label: 'Trabalho', desc: 'Foco profissional, reuniões e deep work', icon: Briefcase, color: '#3498db' },
    { value: 'health', label: 'Saúde & Esportes', desc: 'Treinos, nutrição saudável e repouso', icon: Dumbbell, color: '#00b894' },
    { value: 'balanced', label: 'Vida Equilibrada', desc: 'Conciliar saúde, trabalho e tempo livre', icon: Smile, color: '#e67e22' }
  ];

  // Intensity Options
  const intensityOptions = [
    { value: 'light', label: 'Leve', desc: 'Ritmo suave com muito tempo livre e pausas longas' },
    { value: 'normal', label: 'Moderada', desc: 'Equilíbrio ideal entre foco profundo e bem-estar' },
    { value: 'intense', label: 'Intensa', desc: 'Para quem busca alto rendimento e foco máximo' }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      fontFamily: 'Inter, sans-serif',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '800px',
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-xl)',
        padding: '40px',
        backdropFilter: 'blur(16px)',
        boxShadow: 'var(--shadow-lg)',
        position: 'relative',
        boxSizing: 'border-box'
      }} className="animate-fade-in">
        
        {/* Progress indicator */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} color="var(--accent-primary)" />
            <span style={{ fontSize: '0.9rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--accent-primary)' }}>RoutineFlow</span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <div
                key={s}
                style={{
                  width: '32px',
                  height: '6px',
                  borderRadius: '3px',
                  backgroundColor: s <= step ? 'var(--accent-primary)' : 'var(--border)',
                  transition: 'background-color 0.3s ease'
                }}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Welcome and Name/Focus */}
        {step === 1 && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', background: 'linear-gradient(135deg, #fff, #8b8ba3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Boas-vindas ao RoutineFlow!
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '1rem' }}>
              Vamos montar sua rotina inicial em poucos segundos. Primeiro, como podemos chamar você?
            </p>

            <div style={{ marginBottom: '28px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
                Seu Nome
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Nome de exibição..."
                  style={{
                    width: '100%',
                    padding: '14px 16px 14px 44px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: '1rem',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                  className="form-input"
                />
                <User size={18} color="var(--text-secondary)" style={{ position: 'absolute', left: '16px', top: '16px' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px', textTransform: 'uppercase' }}>
                Qual seu foco principal atualmente?
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {focusOptions.map((opt) => {
                  const IconComp = opt.icon;
                  const isSelected = mainFocus === opt.value;
                  return (
                    <div
                      key={opt.value}
                      onClick={() => setMainFocus(opt.value as any)}
                      style={{
                        padding: '20px',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: isSelected ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'var(--bg-surface)',
                        border: isSelected ? '2px solid var(--accent-primary)' : '2px solid var(--border)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '8px'
                      }}
                    >
                      <div style={{
                        padding: '10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: isSelected ? 'var(--accent-primary)' : 'rgba(255,255,255,0.03)',
                        color: isSelected ? '#fff' : opt.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <IconComp size={20} />
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', color: isSelected ? 'var(--text-primary)' : 'var(--text-primary)' }}>
                        {opt.label}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.3' }}>
                        {opt.desc}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Wake & Sleep hours */}
        {step === 2 && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', background: 'linear-gradient(135deg, #fff, #8b8ba3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Seu Ritmo Biológico
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '1rem' }}>
              Diga-nos aproximadamente os horários em que você acorda e vai dormir. Nós ajustaremos os blocos de rotina de forma proporcional.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginBottom: '32px' }}>
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Clock size={20} color="var(--accent-warning)" />
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Hora de Acordar</span>
                </div>
                <input
                  type="time"
                  value={wakeUpTime}
                  onChange={(e) => setWakeUpTime(e.target.value)}
                  style={{
                    fontSize: '2rem',
                    fontWeight: 800,
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    padding: '10px 16px',
                    textAlign: 'center',
                    outline: 'none',
                    width: '150px'
                  }}
                  className="form-input"
                />
              </div>

              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <Clock size={20} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Hora de Dormir</span>
                </div>
                <input
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                  style={{
                    fontSize: '2rem',
                    fontWeight: 800,
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    padding: '10px 16px',
                    textAlign: 'center',
                    outline: 'none',
                    width: '150px'
                  }}
                  className="form-input"
                />
              </div>
            </div>
            
            <div style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(var(--accent-primary-rgb), 0.05)',
              border: '1px solid rgba(var(--accent-primary-rgb), 0.15)',
              color: 'var(--text-secondary)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <Compass size={24} color="var(--accent-primary)" />
              <span>O RoutineFlow recalcula dinamicamente seus blocos de foco, pausas e exercícios para que eles se acomodem perfeitamente entre estas {Math.round((parseTimeToMinutes(sleepTime) - parseTimeToMinutes(wakeUpTime) + 1440) % 1440 / 60)} horas de ciclo ativo.</span>
            </div>
          </div>
        )}

        {/* Step 3: Intensity */}
        {step === 3 && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', background: 'linear-gradient(135deg, #fff, #8b8ba3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Intensidade da Rotina
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '1rem' }}>
              Qual nível de comprometimento e preenchimento de tempo você deseja para sua rotina diária?
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {intensityOptions.map((opt) => {
                const isSelected = intensity === opt.value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => setIntensity(opt.value as any)}
                    style={{
                      padding: '20px',
                      borderRadius: 'var(--radius-lg)',
                      backgroundColor: isSelected ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'var(--bg-surface)',
                      border: isSelected ? '2px solid var(--accent-primary)' : '2px solid var(--border)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontWeight: 700, fontSize: '1.1rem', color: isSelected ? 'var(--text-primary)' : 'var(--text-primary)' }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {opt.desc}
                      </span>
                    </div>
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: '2px solid ' + (isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent',
                    }}>
                      {isSelected && <Check size={14} color="#fff" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 4: Template recommendations */}
        {step === 4 && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', background: 'linear-gradient(135deg, #fff, #8b8ba3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Seu Preset Recomendado
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '1rem' }}>
              Baseado no seu foco, nós recomendamos estes templates. Selecione o que deseja aplicar:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px' }}>
              {recommended.map((template, idx) => {
                const isSelected = selectedTemplate?.id === template.id;
                return (
                  <div
                    key={template.id}
                    onClick={() => setSelectedTemplate(template)}
                    style={{
                      padding: '24px',
                      borderRadius: 'var(--radius-lg)',
                      backgroundColor: isSelected ? 'rgba(var(--accent-primary-rgb), 0.08)' : 'var(--bg-surface)',
                      border: isSelected ? '2px solid var(--accent-primary)' : '2px solid var(--border)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {idx === 0 && (
                      <div style={{
                        position: 'absolute',
                        top: '-12px',
                        left: '20px',
                        backgroundColor: 'var(--accent-primary)',
                        color: '#fff',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '4px 10px',
                        borderRadius: '10px',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        boxShadow: 'var(--shadow-sm)'
                      }}>
                        Recomendado para você
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--text-primary)' }}>
                        {template.label}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {template.recommendedFor.slice(0, 2).map((tag, tIdx) => (
                          <span key={tIdx} style={{ fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: '1.4' }}>
                      {template.description}
                    </p>

                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Áreas:</span>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {template.lifeAreas.map((la) => (
                            <span key={la.name} style={{ fontSize: '0.7rem', color: la.color, backgroundColor: `${la.color}15`, padding: '2px 6px', borderRadius: '4px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <Icon name={la.icon} size={10} />
                              {la.name}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Módulos:</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          {template.blocks.length} blocos / {template.habits.length} hábitos
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Preview generated structure */}
        {step === 5 && selectedTemplate && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px', background: 'linear-gradient(135deg, #fff, #8b8ba3)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Preview da sua Rotina
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '1rem' }}>
              Confira a arquitetura de vida que criamos para você. Você poderá editar tudo depois:
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px', marginBottom: '20px' }}>
              {/* Left Column: Life structure */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Áreas de Vida & Projetos
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedTemplate.lifeAreas.map((la) => {
                      const projs = selectedTemplate.projects.filter(p => p.lifeAreaName === la.name);
                      return (
                        <div key={la.name} style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '0.8rem', color: la.color, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Icon name={la.icon} size={12} />
                            {la.name}
                          </span>
                          {projs.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingLeft: '16px' }}>
                              {projs.map((p) => (
                                <span key={p.name} style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', backgroundColor: 'rgba(255,255,255,0.03)', padding: '1px 6px', borderRadius: '4px' }}>
                                  {p.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Hábitos Inicializados
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedTemplate.habits.map((h, hIdx) => {
                      const la = selectedTemplate.lifeAreas.find(la => la.name === h.lifeAreaName);
                      return (
                        <div key={hIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{h.title}</span>
                          <span style={{ fontSize: '0.7rem', color: la?.color || 'var(--text-secondary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <Icon name={la?.icon || 'Check'} size={10} />
                            {la?.name || 'Geral'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Timeline blocks */}
              <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Timeline Diária (Reescalada)
                </h3>
                
                {/* Horizontal time guide */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', paddingBottom: '8px', borderBottom: '1px solid var(--border)', marginBottom: '12px' }}>
                  <span>Ciclo Ativo: {wakeUpTime} - {sleepTime}</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>Proporcional</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedTemplate.blocks.slice(0, 8).map((b, bIdx) => (
                    <div key={bIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${b.color || '#d4a373'}`, backgroundColor: 'rgba(255,255,255,0.01)' }}>
                      <Clock size={12} color="var(--text-secondary)" />
                      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>{b.title}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Frequência semanal</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: b.color || 'var(--text-primary)' }}>
                        {b.startTime} - {b.endTime}
                      </span>
                    </div>
                  ))}
                  {selectedTemplate.blocks.length > 8 && (
                    <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      + {selectedTemplate.blocks.length - 8} blocos adicionais na rotina
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer controls */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '40px',
          paddingTop: '20px',
          borderTop: '1px solid var(--border)'
        }}>
          {step > 1 ? (
            <button
              onClick={handleBack}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 16px'
              }}
            >
              <ArrowLeft size={16} /> Voltar
            </button>
          ) : (
            <button
              onClick={handleSkip}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: 'pointer',
                padding: '10px 16px',
                textDecoration: 'underline'
              }}
            >
              Pular onboarding
            </button>
          )}

          <div style={{ display: 'flex', gap: '12px' }}>
            {step === 1 && (
              <button
                onClick={handleStartFromScratch}
                style={{
                  backgroundColor: 'transparent',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 20px',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Começar do zero
              </button>
            )}

            {step < 5 ? (
              <button
                onClick={handleNext}
                className="btn btn--primary"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 24px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                Avançar <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="btn btn--primary"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 28px',
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                Iniciar Minha Jornada <Play size={16} style={{ fill: '#fff' }} />
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
