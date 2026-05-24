import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../common/Modal';
import { BLOCK_TYPE_CONFIG, type RoutineBlockType } from '../../types/routine';
import { parseRoutineFromText, type ParsedRoutineBlock } from '../../utils/voiceRoutineParser';
import { WebSpeechProvider, MockSpeechProvider } from '../../voice/speechToText';
import { useRoutineStore } from '../../stores/routineStore';
import { getToday } from '../../utils/time';
import { Mic, MicOff, AlertTriangle, Check, Loader2, Sparkles, Keyboard, Plus, RefreshCw } from 'lucide-react';

interface VoiceRoutineCreatorProps {
  isOpen: boolean;
  onClose: () => void;
}

type CreatorState = 'idle' | 'recording' | 'processing' | 'review';

const DAYS_OF_WEEK_LABELS = [
  { value: 0, label: 'D' },
  { value: 1, label: 'S' },
  { value: 2, label: 'T' },
  { value: 3, label: 'Q' },
  { value: 4, label: 'Q' },
  { value: 5, label: 'S' },
  { value: 6, label: 'S' },
];

export function VoiceRoutineCreator({ isOpen, onClose }: VoiceRoutineCreatorProps) {
  const [state, setState] = useState<CreatorState>('idle');
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [proposedBlocks, setProposedBlocks] = useState<ParsedRoutineBlock[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const addBlock = useRoutineStore((state) => state.addBlock);

  // Initialize providers
  const webSpeechProviderRef = useRef(new WebSpeechProvider());
  const mockSpeechProviderRef = useRef(new MockSpeechProvider());
  
  // Decide which provider to use
  const getProvider = (): any => {
    if (webSpeechProviderRef.current.isSupported()) {
      return webSpeechProviderRef.current;
    }
    return mockSpeechProviderRef.current;
  };

  const isWebSpeechSupported = webSpeechProviderRef.current.isSupported();

  useEffect(() => {
    if (!isOpen) {
      // Clean up on close
      setState('idle');
      setTranscript('');
      setManualInput('');
      setShowManualInput(false);
      setProposedBlocks([]);
      setErrorMsg(null);
      getProvider().cancelRecording();
    }
  }, [isOpen]);

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setState('recording');
    try {
      await getProvider().startRecording();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Não foi possível iniciar a gravação de áudio.");
      setState('idle');
    }
  };

  const handleStopRecording = async () => {
    setState('processing');
    try {
      const result = await getProvider().stopRecording();
      setTranscript(result.transcript);
      processTranscript(result.transcript);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Erro durante o processamento do áudio.");
      setState('idle');
    }
  };

  const handleCancelRecording = async () => {
    await getProvider().cancelRecording();
    setState('idle');
    setErrorMsg(null);
  };

  const processTranscript = (text: string) => {
    if (!text.trim()) {
      setErrorMsg("Nenhum comando de voz identificado. Tente novamente falando mais claro.");
      setState('idle');
      return;
    }
    const blocks = parseRoutineFromText(text);
    setProposedBlocks(blocks);
    setState('review');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setTranscript(manualInput);
    setState('processing');
    setTimeout(() => {
      processTranscript(manualInput);
    }, 600);
  };

  const toggleDay = (blockIndex: number, dayValue: number) => {
    setProposedBlocks((prev) =>
      prev.map((block, idx) => {
        if (idx !== blockIndex) return block;
        const currentDays = block.dayOfWeek;
        const nextDays = currentDays.includes(dayValue)
          ? currentDays.filter((d) => d !== dayValue)
          : [...currentDays, dayValue].sort();

        // Clear issue if selected days are now non-empty
        let issues = block.issues || [];
        if (nextDays.length > 0) {
          issues = issues.filter((i) => i !== 'missing_days');
        }

        return {
          ...block,
          dayOfWeek: nextDays,
          issues: issues.length > 0 ? issues : undefined,
        };
      })
    );
  };

  const updateBlockField = (index: number, field: keyof ParsedRoutineBlock, value: any) => {
    setProposedBlocks((prev) =>
      prev.map((block, idx) => {
        if (idx !== index) return block;
        
        let issues = block.issues || [];
        if (field === 'startTime' && value) {
          issues = issues.filter((i) => i !== 'missing_start_time');
        }
        if (field === 'endTime' && value) {
          issues = issues.filter((i) => i !== 'missing_end_time');
        }

        return {
          ...block,
          [field]: value,
          issues: issues.length > 0 ? issues : undefined,
        };
      })
    );
  };

  const handleConfirmAndCreate = async () => {
    try {
      for (const block of proposedBlocks) {
        await addBlock({
          title: block.title,
          startTime: block.startTime,
          endTime: block.endTime,
          type: block.type,
          note: block.note || '',
          status: 'pending',
          dayOfWeek: block.dayOfWeek,
          date: getToday(),
          linkedHabits: [],
        });
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Falha ao salvar blocos na rotina.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Criar Rotina por Voz"
      footer={
        state === 'review' ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <button
              className="btn btn--secondary"
              onClick={() => {
                setState('idle');
                setTranscript('');
              }}
            >
              <RefreshCw size={14} style={{ marginRight: '6px' }} />
              Gravar Novamente
            </button>
            <button
              className="btn btn--primary"
              onClick={handleConfirmAndCreate}
              disabled={proposedBlocks.some((b) => b.dayOfWeek.length === 0)}
            >
              <Check size={14} style={{ marginRight: '6px' }} />
              Confirmar e Criar
            </button>
          </div>
        ) : null
      }
    >
      <div style={{ minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
        {errorMsg && (
          <div
            style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'rgba(214, 48, 49, 0.1)',
              border: '1px solid rgba(214, 48, 49, 0.25)',
              color: 'var(--accent-danger)',
              fontSize: '0.85rem',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STATE: IDLE */}
        {state === 'idle' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '16px 0' }}>
            <div
              onClick={handleStartRecording}
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: 'var(--gradient-hero)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: 'none',
                transition: 'transform 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              <Mic size={32} />
            </div>

            <p style={{ marginTop: '16px', fontSize: '1rem', fontWeight: 600 }}>
              Toque no microfone para falar
            </p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '280px', marginTop: '4px' }}>
              {!isWebSpeechSupported && "Microfone não suportado. O app abrirá um prompt para digitação simulada."}
              {isWebSpeechSupported && "Diga por exemplo: 'criar rotina de estudo das 8 às 10 de segunda a sexta'"}
            </p>

            {/* Suggestions list */}
            <div
              style={{
                marginTop: '20px',
                textAlign: 'left',
                width: '100%',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={12} style={{ color: 'var(--accent-primary-light)' }} />
                <span>Exemplos de Comandos:</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>"criar rotina de estudo das 8 às 10 de segunda a sexta"</li>
                <li>"todo dia às 7 da manhã caminhar 30 minutos"</li>
                <li>"rotina de leitura às 22h de segunda a quinta"</li>
              </ul>
            </div>

            {/* Manual text trigger */}
            <button
              onClick={() => setShowManualInput(!showManualInput)}
              style={{
                marginTop: '16px',
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-primary-light)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontWeight: 600,
              }}
            >
              <Keyboard size={14} />
              {showManualInput ? "Esconder digitação manual" : "Digitar comando de voz em texto"}
            </button>

            {showManualInput && (
              <form onSubmit={handleManualSubmit} style={{ width: '100%', marginTop: '12px', display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="Ex: estudo das 8 às 10 de segunda a sexta"
                  className="form-input"
                  style={{ flex: 1 }}
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                />
                <button type="submit" className="btn btn--primary" style={{ padding: '0 16px' }}>
                  Processar
                </button>
              </form>
            )}
          </div>
        )}

        {/* STATE: RECORDING */}
        {state === 'recording' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px 0' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
              <div
                className="pulse-ring"
                style={{
                  position: 'absolute',
                  width: '96px',
                  height: '96px',
                  borderRadius: '50%',
                  background: 'rgba(214, 48, 49, 0.2)',
                  animation: 'pulse 1.5s infinite',
                }}
              />
              <div
                onClick={handleStopRecording}
                style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  background: 'var(--accent-danger)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  cursor: 'pointer',
                  zIndex: 2,
                  boxShadow: 'none',
                }}
              >
                <MicOff size={32} />
              </div>
            </div>

            <p style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-danger)' }}>
              Gravando...
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Fale sua rotina em voz alta agora.
            </p>
            
            <button
              onClick={handleCancelRecording}
              className="btn btn--ghost"
              style={{ marginTop: '24px', color: 'var(--text-secondary)' }}
            >
              Cancelar
            </button>
          </div>
        )}

        {/* STATE: PROCESSING */}
        {state === 'processing' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px 0' }}>
            <Loader2 size={48} className="spinner" style={{ color: 'var(--accent-primary-light)', marginBottom: '16px' }} />
            <p style={{ fontSize: '1rem', fontWeight: 600 }}>
              Processando Comando...
            </p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Transcrevendo e estruturando seus blocos de rotina...
            </p>
          </div>
        )}

        {/* STATE: REVIEW */}
        {state === 'review' && (
          <div style={{ flex: 1 }}>
            <div
              style={{
                padding: '10px 12px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                marginBottom: '16px',
                lineHeight: '1.4',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>Transcrição:</strong> "{transcript}"
            </div>

            <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} style={{ color: 'var(--accent-success)' }} />
              <span>Rotina Proposta</span>
            </div>

            {proposedBlocks.length === 0 ? (
              <div style={{ fontStyle: 'italic', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '24px 0' }}>
                Nenhum bloco pôde ser gerado a partir do texto.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {proposedBlocks.map((block, blockIdx) => (
                  <div
                    key={blockIdx}
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: '10px',
                      padding: '14px',
                      position: 'relative',
                    }}
                  >
                    {/* Issues Alerts */}
                    {block.issues && block.issues.length > 0 && (
                      <div
                        style={{
                          marginBottom: '12px',
                          padding: '8px 10px',
                          background: 'rgba(243, 156, 18, 0.08)',
                          border: '1px solid rgba(243, 156, 18, 0.25)',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          color: 'var(--accent-warning)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}
                      >
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <AlertTriangle size={12} />
                          <span>Informações ausentes ou incertas:</span>
                        </div>
                        {block.issues.map((issue) => (
                          <span key={issue} style={{ paddingLeft: '16px' }}>
                            • {issue === 'missing_start_time' && "Horário de início não identificado (padrão 08:00)"}
                            {issue === 'missing_end_time' && "Horário de término não identificado (padrão 09:00)"}
                            {issue === 'missing_days' && "Dias da semana não identificados (padrão todos os dias)"}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Block Title & Type */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '8px', marginBottom: '10px' }}>
                      <div>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700 }}>TÍTULO</label>
                        <input
                          type="text"
                          className="form-input"
                          style={{ padding: '6px 8px', fontSize: '0.85rem' }}
                          value={block.title}
                          onChange={(e) => updateBlockField(blockIdx, 'title', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700 }}>CATEGORIA</label>
                        <select
                          className="form-input"
                          style={{ padding: '6px 8px', fontSize: '0.85rem' }}
                          value={block.type}
                          onChange={(e) => updateBlockField(blockIdx, 'type', e.target.value as RoutineBlockType)}
                        >
                          {Object.entries(BLOCK_TYPE_CONFIG).map(([key, cfg]) => {
                            return (
                              <option key={key} value={key}>
                                {cfg.label}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {/* Start/End Time */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                      <div>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700 }}>INÍCIO</label>
                        <input
                          type="time"
                          className="form-input"
                          style={{ padding: '6px 8px', fontSize: '0.85rem' }}
                          value={block.startTime}
                          onChange={(e) => updateBlockField(blockIdx, 'startTime', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700 }}>TÉRMINO</label>
                        <input
                          type="time"
                          className="form-input"
                          style={{ padding: '6px 8px', fontSize: '0.85rem' }}
                          value={block.endTime}
                          onChange={(e) => updateBlockField(blockIdx, 'endTime', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Day Of Week Selector */}
                    <div>
                      <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                        DIAS DA SEMANA {block.dayOfWeek.length === 0 && <span style={{ color: 'var(--accent-danger)' }}>(Selecione pelo menos um)</span>}
                      </label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {DAYS_OF_WEEK_LABELS.map((day) => {
                          const isSelected = block.dayOfWeek.includes(day.value);
                          return (
                            <button
                              key={day.value}
                              onClick={() => toggleDay(blockIdx, day.value)}
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid',
                                borderColor: isSelected ? 'var(--accent-primary-light)' : 'rgba(255, 255, 255, 0.1)',
                                background: isSelected ? 'rgba(var(--accent-primary-rgb), 0.2)' : 'transparent',
                                color: isSelected ? 'var(--accent-primary-light)' : 'var(--text-secondary)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {day.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% {
            transform: scale(0.95);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.15);
            opacity: 0.8;
          }
          100% {
            transform: scale(0.95);
            opacity: 0.5;
          }
        }
        .pulse-ring {
          pointer-events: none;
        }
      `}</style>
    </Modal>
  );
}
