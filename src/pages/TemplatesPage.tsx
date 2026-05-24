import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTINE_TEMPLATES, RoutineTemplate } from '../templates/routineTemplates';
import { applyRoutineTemplate } from '../utils/applyRoutineTemplate';
import { useSettingsStore } from '../stores/settingsStore';
import { parseTimeToMinutes, minutesToTime } from '../utils/time';
import { Icon } from '../components/ui/Icon';
import { Modal } from '../components/common/Modal';
import { 
  ArrowLeft, 
  Layers, 
  RefreshCw, 
  Save, 
  Clock, 
  Sparkles, 
  AlertTriangle,
  Info,
  Check,
  ChevronRight
} from 'lucide-react';

export function TemplatesPage() {
  const navigate = useNavigate();
  const { settings } = useSettingsStore();

  const [wakeUpTime, setWakeUpTime] = useState<string>('07:00');
  const [sleepTime, setSleepTime] = useState<string>('23:00');
  const [selectedTemplate, setSelectedTemplate] = useState<RoutineTemplate | null>(ROUTINE_TEMPLATES[0]);
  const [showReplaceModal, setShowReplaceModal] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Custom build parameters
  const [buildName, setBuildName] = useState<string>('');
  const [showBuildModal, setShowBuildModal] = useState<boolean>(false);

  const handleApplyMerge = async (template: RoutineTemplate) => {
    setIsProcessing(true);
    try {
      await applyRoutineTemplate(template, {
        wakeUpTime,
        sleepTime,
        mode: 'merge_additive',
        saveAsBuild: false
      });
      setSuccessMessage(`O template "${template.label}" foi mesclado com sucesso à sua rotina atual! Novas áreas, projetos, blocos e hábitos foram adicionados.`);
      setShowSuccessModal(true);
    } catch (err) {
      console.error(err);
      alert('Erro ao aplicar o template.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApplyReplace = async () => {
    if (!selectedTemplate) return;
    setIsProcessing(true);
    setShowReplaceModal(false);
    try {
      await applyRoutineTemplate(selectedTemplate, {
        wakeUpTime,
        sleepTime,
        mode: 'full_replace',
        saveAsBuild: false
      });
      setSuccessMessage(`Sua rotina antiga foi substituída com sucesso pelo template "${selectedTemplate.label}".`);
      setShowSuccessModal(true);
    } catch (err) {
      console.error(err);
      alert('Erro ao aplicar o template.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAsBuild = async () => {
    if (!selectedTemplate) return;
    const finalBuildName = buildName.trim() || `Build - ${selectedTemplate.label}`;
    setIsProcessing(true);
    setShowBuildModal(false);
    try {
      await applyRoutineTemplate(selectedTemplate, {
        wakeUpTime,
        sleepTime,
        mode: 'merge_additive',
        saveAsBuild: true,
        buildName: finalBuildName,
        buildDescription: `Template ${selectedTemplate.label} gerado em ${new Date().toLocaleDateString('pt-BR')}`
      });
      setSuccessMessage(`O template "${selectedTemplate.label}" foi salvo como um novo build de rotina chamado "${finalBuildName}". Acesse Relatórios/Builds para gerenciá-lo.`);
      setShowSuccessModal(true);
      setBuildName('');
    } catch (err) {
      console.error(err);
      alert('Erro ao criar build.');
    } finally {
      setIsProcessing(false);
    }
  };

  const openReplaceConfirmation = (template: RoutineTemplate) => {
    setSelectedTemplate(template);
    setShowReplaceModal(true);
  };

  const openBuildCreation = (template: RoutineTemplate) => {
    setSelectedTemplate(template);
    setBuildName(`Build - ${template.label}`);
    setShowBuildModal(true);
  };

  return (
    <div className="page-container" style={{ paddingBottom: '80px' }}>
      
      {/* Header with back button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button 
          onClick={() => navigate('/settings')}
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          className="btn--secondary"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="page-header__title" style={{ margin: 0 }}>Galeria de Templates</h1>
          <p className="page-header__subtitle" style={{ margin: '4px 0 0 0' }}>
            Personalize seu estilo de vida com presets ajustados proporcionalmente
          </p>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '28px', alignItems: 'start' }}>
        
        {/* Left column: Templates catalog */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Active Hours Setup widget */}
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '24px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="var(--accent-primary)" />
              Ajuste de Janela Ativa
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 20px 0', lineHeight: '1.4' }}>
              Defina os horários aproximados em que você acorda e dorme. Os templates selecionados serão redimensionados matematicamente para se adaptar ao seu ciclo ativo.
            </p>
            
            <div style={{ display: 'flex', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Hora de Acordar</span>
                <input 
                  type="time" 
                  value={wakeUpTime} 
                  onChange={(e) => setWakeUpTime(e.target.value)}
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    padding: '8px 12px',
                    fontSize: '1rem',
                    fontWeight: 700,
                    outline: 'none',
                    width: '120px'
                  }}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Hora de Dormir</span>
                <input 
                  type="time" 
                  value={sleepTime} 
                  onChange={(e) => setSleepTime(e.target.value)}
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    padding: '8px 12px',
                    fontSize: '1rem',
                    fontWeight: 700,
                    outline: 'none',
                    width: '120px'
                  }}
                  className="form-input"
                />
              </div>

              <div style={{
                flex: 1,
                padding: '12px 16px',
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)'
              }}>
                <Info size={20} color="var(--accent-secondary)" style={{ flexShrink: 0 }} />
                <span>Janela ativa de {Math.round((parseTimeToMinutes(sleepTime) - parseTimeToMinutes(wakeUpTime) + 1440) % 1440 / 60)}h. Os blocos de sono e acordar serão indexados precisamente neste ciclo.</span>
              </div>
            </div>
          </div>

          {/* Catalog grid */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {ROUTINE_TEMPLATES.map((template) => {
              const isSelected = selectedTemplate?.id === template.id;
              return (
                <div 
                  key={template.id}
                  onClick={() => setSelectedTemplate(template)}
                  style={{
                    background: isSelected ? 'rgba(var(--accent-primary-rgb), 0.04)' : 'var(--bg-surface)',
                    border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '24px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                        {template.label}
                      </h3>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                        {template.recommendedFor.map((tag, tIdx) => (
                          <span key={tIdx} style={{ fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => openBuildCreation(template)}
                        className="btn btn--secondary"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.8rem' }}
                        title="Salvar como build de rotina independente"
                      >
                        <Save size={14} /> Build
                      </button>
                      <button 
                        onClick={() => handleApplyMerge(template)}
                        className="btn btn--secondary"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.8rem' }}
                        title="Adicionar à rotina sem apagar dados atuais"
                      >
                        <Layers size={14} /> Mesclar
                      </button>
                      <button 
                        onClick={() => openReplaceConfirmation(template)}
                        className="btn btn--primary"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.8rem', backgroundColor: 'rgba(225, 112, 85, 0.1)', border: '1px solid rgba(225, 112, 85, 0.3)', color: 'var(--accent-danger)' }}
                        title="Limpar rotina atual e instalar template"
                      >
                        <RefreshCw size={14} /> Substituir
                      </button>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '12px 0 16px 0', lineHeight: '1.4' }}>
                    {template.description}
                  </p>

                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px', display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Áreas de Vida:</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {template.lifeAreas.map((la) => (
                          <span key={la.name} style={{ fontSize: '0.7rem', color: la.color, backgroundColor: `${la.color}15`, padding: '2px 6px', borderRadius: '4px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <Icon name={la.icon} size={10} />
                            {la.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '16px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <strong>{template.blocks.length}</strong> blocos de rotina
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <strong>{template.habits.length}</strong> hábitos
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right column: Interactive Live Preview sidebar */}
        <div>
          {selectedTemplate ? (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              position: 'sticky',
              top: '24px',
              boxShadow: 'var(--shadow-md)'
            }} className="animate-fade-in">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Sparkles size={16} color="var(--accent-primary)" />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0, textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                  Preview: {selectedTemplate.label}
                </h3>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.4' }}>
                Veja como a timeline diária ficará organizada e reescalada com a sua janela ativa ({wakeUpTime} - {sleepTime}):
              </div>

              {/* Scaled blocks list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '450px', overflowY: 'auto', paddingRight: '4px' }}>
                {selectedTemplate.blocks.map((block, bIdx) => {
                  // Calculate scaled hours on the fly for preview

                  const userWakeMins = parseTimeToMinutes(wakeUpTime);
                  const userSleepMins = parseTimeToMinutes(sleepTime);
                  let userActiveDuration = (userSleepMins > userWakeMins) 
                    ? (userSleepMins - userWakeMins) 
                    : (24 * 60 - userWakeMins) + userSleepMins;
                  let userSleepDuration = 24 * 60 - userActiveDuration;

                  const templateSleepBlock = selectedTemplate.blocks.find(b => b.type === 'sleep');
                  let templateWakeMins = 420;
                  let templateSleepMins = 1380;
                  if (templateSleepBlock) {
                    templateSleepMins = parseTimeToMinutes(templateSleepBlock.startTime);
                    templateWakeMins = parseTimeToMinutes(templateSleepBlock.endTime);
                  }
                  let templateActiveDuration = (templateSleepMins > templateWakeMins)
                    ? (templateSleepMins - templateWakeMins)
                    : (24 * 60 - templateWakeMins) + templateSleepMins;
                  let templateSleepDuration = 24 * 60 - templateActiveDuration;

                  const scale = (tStr: string) => {
                    const bMins = parseTimeToMinutes(tStr);
                    const inActive = templateSleepMins > templateWakeMins
                      ? (bMins >= templateWakeMins && bMins < templateSleepMins)
                      : (bMins >= templateWakeMins || bMins < templateSleepMins);

                    let resMins = 0;
                    if (inActive) {
                      const t_rel = templateActiveDuration > 0 ? ((bMins - templateWakeMins + 1440) % 1440) / templateActiveDuration : 0;
                      resMins = Math.round((userWakeMins + t_rel * userActiveDuration) / 5) * 5;
                    } else {
                      const t_rel = templateSleepDuration > 0 ? ((bMins - templateSleepMins + 1440) % 1440) / templateSleepDuration : 0;
                      resMins = Math.round((userSleepMins + t_rel * userSleepDuration) / 5) * 5;
                    }
                    resMins = (resMins + 1440) % 1440;
                    return minutesToTime(resMins);
                  };

                  const scaledStart = scale(block.startTime);
                  const scaledEnd = scale(block.endTime);

                  return (
                    <div 
                      key={bIdx}
                      style={{
                        padding: '10px 12px',
                        backgroundColor: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border)',
                        borderLeft: `3px solid ${block.color || 'var(--accent-primary)'}`,
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>{block.title}</span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{block.lifeAreaName || 'Geral'}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: block.color || 'var(--text-primary)' }}>
                        {scaledStart} - {scaledEnd}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Habits preview */}
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                  Hábitos Inclusos
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedTemplate.habits.map((h, hIdx) => (
                    <span key={hIdx} style={{ fontSize: '0.72rem', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', padding: '3px 8px', borderRadius: '12px', color: 'var(--text-primary)' }}>
                      {h.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              textAlign: 'center',
              color: 'var(--text-secondary)'
            }}>
              Selecione um template para ver a simulação.
            </div>
          )}
        </div>

      </div>

      {/* Confirmation Replacement Modal */}
      <Modal
        isOpen={showReplaceModal}
        onClose={() => setShowReplaceModal(false)}
        title="Substituir Rotina Atual?"
      >
        <div style={{ padding: '8px 0' }}>
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            backgroundColor: 'rgba(225, 112, 85, 0.08)',
            border: '1px solid rgba(225, 112, 85, 0.2)',
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '20px'
          }}>
            <AlertTriangle size={24} color="var(--accent-danger)" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: '1.4' }}>
              <strong>Atenção:</strong> Esta ação irá apagar permanentemente todas as suas <strong>Áreas de Vida</strong>, <strong>Projetos</strong>, <strong>Blocos de Rotina</strong> e <strong>Hábitos</strong> cadastrados atualmente.
            </div>
          </div>
          
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 24px 0' }}>
            Tem certeza de que deseja substituir sua rotina ativa pela rotina do template <strong>"{selectedTemplate?.label}"</strong>? Esta ação não pode ser desfeita.
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button 
              onClick={() => setShowReplaceModal(false)}
              className="btn btn--secondary"
            >
              Cancelar
            </button>
            <button 
              onClick={handleApplyReplace}
              className="btn btn--primary"
              style={{ backgroundColor: 'var(--accent-danger)', border: 'none', color: '#fff' }}
              disabled={isProcessing}
            >
              {isProcessing ? 'Aplicando...' : 'Confirmar e Substituir'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Save as Build Modal */}
      <Modal
        isOpen={showBuildModal}
        onClose={() => setShowBuildModal(false)}
        title="Salvar como Novo Build"
      >
        <div style={{ padding: '8px 0' }}>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.4' }}>
            Isso criará uma versão/snapshot independente baseada no template <strong>"{selectedTemplate?.label}"</strong>. 
            Você poderá ativá-lo ou compará-lo a qualquer momento.
          </p>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Nome do Build
            </label>
            <input 
              type="text" 
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              placeholder={`Ex: Build - ${selectedTemplate?.label}`}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              className="form-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button 
              onClick={() => setShowBuildModal(false)}
              className="btn btn--secondary"
            >
              Cancelar
            </button>
            <button 
              onClick={handleSaveAsBuild}
              className="btn btn--primary"
              disabled={isProcessing}
            >
              {isProcessing ? 'Gravando...' : 'Criar Build'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Success Notification Modal */}
      <Modal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Sucesso!"
      >
        <div style={{ padding: '8px 0', textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: 'rgba(0, 184, 148, 0.1)',
            color: 'var(--accent-success)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px'
          }}>
            <Check size={24} />
          </div>
          
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: '1.5', margin: '0 0 24px 0' }}>
            {successMessage}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button 
              onClick={() => {
                setShowSuccessModal(false);
                navigate('/'); // redirect to dashboard
              }}
              className="btn btn--primary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              Ir para o Painel <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
