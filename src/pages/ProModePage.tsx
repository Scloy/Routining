import React from 'react';
import { Sparkles, Lock } from 'lucide-react';
import { Icon } from '../components/ui/Icon';

const PRO_FEATURES = [
  {
    icon: 'Cpu',
    title: 'IA para Rotina',
    text: 'Sugestões inteligentes de ajustes na rotina baseadas no seu desempenho e padrões de uso.',
  },
  {
    icon: 'BarChart3',
    title: 'Relatórios Avançados',
    text: 'Gráficos detalhados de produtividade, tendências semanais e análise de consistência.',
  },
  {
    icon: 'Target',
    title: 'Metas Inteligentes',
    text: 'Defina metas de longo prazo e receba recomendações de ações diárias para alcançá-las.',
  },
  {
    icon: 'Zap',
    title: 'Automações',
    text: 'Planejamento automático da rotina com base nos seus hábitos e preferências.',
  },
  {
    icon: 'TrendingUp',
    title: 'Análise de Consistência',
    text: 'Acompanhe sua consistência ao longo das semanas e identifique padrões de queda.',
  },
  {
    icon: 'Clock',
    title: 'Horários Produtivos',
    text: 'Descubra seus horários mais produtivos com insights baseados no uso real do app.',
  },
];

export function ProModePage() {
  return (
    <div className="page-container">
      <div className="pro-hero">
        <div className="pro-hero__badge">
          <Sparkles size={14} />
          Routining Pro
        </div>
        <h1 className="pro-hero__title">Desbloqueie todo o potencial</h1>
        <p className="pro-hero__text">
          O modo Pro traz inteligência artificial, relatórios avançados e automações para levar sua
          produtividade ao próximo nível.
        </p>
        <button className="btn btn--primary btn--lg">
          <Lock size={18} />
          Em breve
        </button>
      </div>

      <div className="pro-features">
        {PRO_FEATURES.map((feature, i) => (
          <div key={i} className="card pro-feature">
            <div className="pro-feature__icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={feature.icon} size={28} color="var(--accent-primary-light)" />
            </div>
            <div className="pro-feature__title">{feature.title}</div>
            <div className="pro-feature__text">{feature.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

