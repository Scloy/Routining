import type { RoutineBlockType } from '../types/routine';

export type RoutineTemplateId = "student" | "developer" | "fitness" | "balanced";

export interface TemplateLifeArea {
  name: string;
  color?: string;
  icon?: string;
}

export interface TemplateProject {
  lifeAreaName: string; // para mapear depois
  name: string;
  description?: string;
}

export interface TemplateBlock {
  projectName?: string;
  lifeAreaName?: string;
  title: string;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  daysOfWeek: ("monday"|"tuesday"|"wednesday"|"thursday"|"friday"|"saturday"|"sunday")[];
  icon?: string;
  color?: string;
  type: RoutineBlockType;
}

export interface TemplateHabit {
  projectName?: string;
  lifeAreaName?: string;
  title: string;
  type: "toggle" | "countable";
  targetPerDay?: number;
  daysOfWeek: ("monday"|"tuesday"|"wednesday"|"thursday"|"friday"|"saturday"|"sunday")[];
}

export interface RoutineTemplate {
  id: RoutineTemplateId;
  label: string;
  description: string;
  recommendedFor: string[]; // Ex.: ["Estudante", "Dev Júnior"]
  lifeAreas: TemplateLifeArea[];
  projects: TemplateProject[];
  blocks: TemplateBlock[];
  habits: TemplateHabit[];
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: "student",
    label: "Rotina de Estudante",
    description: "Ideal para quem tem aulas diárias, revisões focadas, tempo de exercício e preza por uma boa noite de sono.",
    recommendedFor: ["Estudantes Universitários", "Alunos de Vestibular", "Concurseiros"],
    lifeAreas: [
      { name: "Estudo", color: "#d4a373", icon: "BookOpen" },
      { name: "Saúde", color: "#00b894", icon: "Heart" },
      { name: "Pessoal", color: "#e74c3c", icon: "Target" },
      { name: "Social", color: "#fd79a8", icon: "Users" }
    ],
    projects: [
      { lifeAreaName: "Estudo", name: "Faculdade", description: "Disciplinas do semestre e aulas" },
      { lifeAreaName: "Estudo", name: "Revisão Espaçada", description: "Revisões rápidas e flashcards" },
      { lifeAreaName: "Saúde", name: "Exercícios", description: "Musculação e condicionamento" }
    ],
    blocks: [
      {
        title: "Acordar e Café da Manhã",
        startTime: "07:00",
        endTime: "08:00",
        type: "morning",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#f39c12",
        icon: "Sunrise"
      },
      {
        title: "Foco Acadêmico / Aulas",
        startTime: "08:30",
        endTime: "12:00",
        type: "study",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Estudo",
        projectName: "Faculdade",
        color: "#d4a373",
        icon: "BookOpen"
      },
      {
        title: "Almoço e Descanso",
        startTime: "12:00",
        endTime: "13:30",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Revisão e Leituras",
        startTime: "13:30",
        endTime: "15:30",
        type: "study",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Estudo",
        projectName: "Revisão Espaçada",
        color: "#d4a373",
        icon: "BookOpen"
      },
      {
        title: "Pausa para Lanche",
        startTime: "15:30",
        endTime: "16:00",
        type: "break",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Saúde",
        color: "#1abc9c",
        icon: "Coffee"
      },
      {
        title: "Trabalhos em Grupo / Tarefas",
        startTime: "16:00",
        endTime: "18:00",
        type: "study",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Estudo",
        projectName: "Faculdade",
        color: "#d4a373",
        icon: "Users"
      },
      {
        title: "Treino na Academia",
        startTime: "18:30",
        endTime: "19:30",
        type: "exercise",
        daysOfWeek: ["monday", "wednesday", "friday"],
        lifeAreaName: "Saúde",
        projectName: "Exercícios",
        color: "#2ecc71",
        icon: "Dumbbell"
      },
      {
        title: "Banho e Jantar",
        startTime: "19:30",
        endTime: "20:30",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Lazer e Tempo Livre",
        startTime: "20:30",
        endTime: "22:30",
        type: "personal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Pessoal",
        color: "#e74c3c",
        icon: "Target"
      },
      {
        title: "Preparar para Dormir",
        startTime: "22:30",
        endTime: "23:00",
        type: "sleep",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#34495e",
        icon: "Moon"
      },
      {
        title: "Dormir",
        startTime: "23:00",
        endTime: "07:00",
        type: "sleep",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#34495e",
        icon: "Moon"
      }
    ],
    habits: [
      {
        title: "Beber 2.5L de água",
        type: "countable",
        targetPerDay: 10, // 10 copos de 250ml
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde"
      },
      {
        title: "Fazer flashcards",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Estudo",
        projectName: "Revisão Espaçada"
      },
      {
        title: "Leitura de livro não-acadêmico",
        type: "toggle",
        daysOfWeek: ["monday", "wednesday", "friday", "sunday"],
        lifeAreaName: "Pessoal"
      }
    ]
  },
  {
    id: "developer",
    label: "Rotina de Desenvolvedor",
    description: "Focada em longas sessões de Deep Work, reuniões organizadas, aprendizado constante e desconexão ao final do dia.",
    recommendedFor: ["Software Engineers", "Devs Freelancers", "Tech Leads", "Designers de Produto"],
    lifeAreas: [
      { name: "Trabalho", color: "#3498db", icon: "Briefcase" },
      { name: "Estudo", color: "#d4a373", icon: "BookOpen" },
      { name: "Saúde", color: "#00b894", icon: "Heart" },
      { name: "Pessoal", color: "#e74c3c", icon: "Target" }
    ],
    projects: [
      { lifeAreaName: "Trabalho", name: "Desenvolvimento", description: "Código, revisões e tarefas diárias" },
      { lifeAreaName: "Estudo", name: "Novas Tecnologias", description: "Cursos, tutoriais e leitura técnica" }
    ],
    blocks: [
      {
        title: "Despertar e Café",
        startTime: "08:00",
        endTime: "08:30",
        type: "morning",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#f39c12",
        icon: "Sunrise"
      },
      {
        title: "Daily e Planejamento",
        startTime: "08:30",
        endTime: "09:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Trabalho",
        projectName: "Desenvolvimento",
        color: "#3498db",
        icon: "Calendar"
      },
      {
        title: "Deep Work: Coding",
        startTime: "09:00",
        endTime: "12:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Trabalho",
        projectName: "Desenvolvimento",
        color: "#3498db",
        icon: "Briefcase"
      },
      {
        title: "Almoço",
        startTime: "12:00",
        endTime: "13:00",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Café e Leitura Rápida",
        startTime: "13:00",
        endTime: "14:00",
        type: "break",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Pessoal",
        color: "#1abc9c",
        icon: "Coffee"
      },
      {
        title: "Reuniões e Code Reviews",
        startTime: "14:00",
        endTime: "17:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Trabalho",
        projectName: "Desenvolvimento",
        color: "#3498db",
        icon: "Users"
      },
      {
        title: "Estudo de Tecnologias",
        startTime: "17:00",
        endTime: "18:30",
        type: "study",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Estudo",
        projectName: "Novas Tecnologias",
        color: "#d4a373",
        icon: "BookOpen"
      },
      {
        title: "Caminhada / Exercício",
        startTime: "18:30",
        endTime: "19:30",
        type: "exercise",
        daysOfWeek: ["tuesday", "thursday", "saturday"],
        lifeAreaName: "Saúde",
        color: "#2ecc71",
        icon: "Dumbbell"
      },
      {
        title: "Jantar e Lazer",
        startTime: "20:00",
        endTime: "21:00",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Hobbies / Desconexão",
        startTime: "21:00",
        endTime: "23:00",
        type: "personal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Pessoal",
        color: "#e74c3c",
        icon: "Target"
      },
      {
        title: "Sono",
        startTime: "23:00",
        endTime: "08:00",
        type: "sleep",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#34495e",
        icon: "Moon"
      }
    ],
    habits: [
      {
        title: "Alongamento a cada 2h",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Saúde"
      },
      {
        title: "Codar projeto pessoal",
        type: "toggle",
        daysOfWeek: ["saturday", "sunday"],
        lifeAreaName: "Pessoal"
      },
      {
        title: "Beber 3L de água",
        type: "countable",
        targetPerDay: 12,
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde"
      }
    ]
  },
  {
    id: "fitness",
    label: "Foco em Saúde & Treino",
    description: "Desenhada para praticantes de atividade física regular com foco em treinos consistentes, alimentação balanceada e regeneração física.",
    recommendedFor: ["Praticantes de Esportes", "Frequentadores de Academia", "Entusiastas do Fitness"],
    lifeAreas: [
      { name: "Saúde", color: "#00b894", icon: "Heart" },
      { name: "Pessoal", color: "#e74c3c", icon: "Target" },
      { name: "Social", color: "#fd79a8", icon: "Users" }
    ],
    projects: [
      { lifeAreaName: "Saúde", name: "Treino de Força", description: "Fichas de academia e hipertrofia" },
      { lifeAreaName: "Saúde", name: "Nutrição", description: "Preparo de refeições e hidratação" }
    ],
    blocks: [
      {
        title: "Despertar e Pré-Treino",
        startTime: "06:00",
        endTime: "06:30",
        type: "morning",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição",
        color: "#f39c12",
        icon: "Sunrise"
      },
      {
        title: "Treino / Cardio",
        startTime: "06:30",
        endTime: "08:00",
        type: "exercise",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
        lifeAreaName: "Saúde",
        projectName: "Treino de Força",
        color: "#2ecc71",
        icon: "Dumbbell"
      },
      {
        title: "Banho e Café da Manhã",
        startTime: "08:00",
        endTime: "08:30",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Foco / Trabalho / Estudo",
        startTime: "09:00",
        endTime: "12:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Pessoal",
        color: "#3498db",
        icon: "Briefcase"
      },
      {
        title: "Almoço Saudável",
        startTime: "12:00",
        endTime: "13:00",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Foco / Trabalho / Estudo",
        startTime: "13:00",
        endTime: "17:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Pessoal",
        color: "#3498db",
        icon: "Briefcase"
      },
      {
        title: "Preparo de Marmitas / Nutrição",
        startTime: "17:30",
        endTime: "18:30",
        type: "health",
        daysOfWeek: ["sunday", "wednesday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição",
        color: "#00b894",
        icon: "Heart"
      },
      {
        title: "Jantar Nutritivo",
        startTime: "19:00",
        endTime: "20:00",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Relaxamento e Desconexão",
        startTime: "20:00",
        endTime: "22:00",
        type: "personal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Pessoal",
        color: "#e74c3c",
        icon: "Target"
      },
      {
        title: "Sono Profundo",
        startTime: "22:00",
        endTime: "06:00",
        type: "sleep",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#34495e",
        icon: "Moon"
      }
    ],
    habits: [
      {
        title: "Bater meta de Proteína",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição"
      },
      {
        title: "10.000 Passos Diários",
        type: "countable",
        targetPerDay: 10000,
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Treino de Força"
      },
      {
        title: "Tomar Suplementação",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Nutrição"
      }
    ]
  },
  {
    id: "balanced",
    label: "Vida Equilibrada",
    description: "Mistura ideal para equilibrar vida pessoal, obrigações profissionais, saúde física e momentos sociais ou de lazer.",
    recommendedFor: ["Profissionais corporativos", "Pais de família", "Qualquer pessoa buscando balanceamento"],
    lifeAreas: [
      { name: "Trabalho", color: "#3498db", icon: "Briefcase" },
      { name: "Saúde", color: "#00b894", icon: "Heart" },
      { name: "Pessoal", color: "#e74c3c", icon: "Target" },
      { name: "Social", color: "#fd79a8", icon: "Users" },
      { name: "Finanças", color: "#fdcb6e", icon: "Coins" }
    ],
    projects: [
      { lifeAreaName: "Trabalho", name: "Organização diária", description: "Tarefas essenciais do dia" },
      { lifeAreaName: "Saúde", name: "Qualidade de Vida", description: "Bons hábitos e relaxamento" },
      { lifeAreaName: "Finanças", name: "Planejamento Financeiro", description: "Gestão de despesas" }
    ],
    blocks: [
      {
        title: "Rotina Matinal e Café",
        startTime: "07:00",
        endTime: "08:00",
        type: "morning",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Qualidade de Vida",
        color: "#f39c12",
        icon: "Sunrise"
      },
      {
        title: "Foco no Trabalho",
        startTime: "08:30",
        endTime: "12:00",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Trabalho",
        projectName: "Organização diária",
        color: "#3498db",
        icon: "Briefcase"
      },
      {
        title: "Almoço e Caminhada Leve",
        startTime: "12:00",
        endTime: "13:30",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Qualidade de Vida",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Trabalho e Pendências",
        startTime: "13:30",
        endTime: "17:30",
        type: "work",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Trabalho",
        projectName: "Organização diária",
        color: "#3498db",
        icon: "Briefcase"
      },
      {
        title: "Tarefas Domésticas / Organização",
        startTime: "17:30",
        endTime: "18:30",
        type: "personal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday"],
        lifeAreaName: "Pessoal",
        color: "#e74c3c",
        icon: "Target"
      },
      {
        title: "Tempo de Lazer / Social",
        startTime: "18:30",
        endTime: "19:30",
        type: "social",
        daysOfWeek: ["monday", "wednesday", "friday", "saturday"],
        lifeAreaName: "Social",
        color: "#fd79a8",
        icon: "Users"
      },
      {
        title: "Jantar Leve",
        startTime: "19:30",
        endTime: "20:30",
        type: "meal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Qualidade de Vida",
        color: "#e67e22",
        icon: "Utensils"
      },
      {
        title: "Leitura / Hobbies Pessoais",
        startTime: "20:30",
        endTime: "22:00",
        type: "personal",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Pessoal",
        color: "#e74c3c",
        icon: "BookOpen"
      },
      {
        title: "Planejamento e Meditação",
        startTime: "22:00",
        endTime: "22:30",
        type: "health",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Qualidade de Vida",
        color: "#00b894",
        icon: "Heart"
      },
      {
        title: "Dormir",
        startTime: "22:30",
        endTime: "07:00",
        type: "sleep",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        color: "#34495e",
        icon: "Moon"
      }
    ],
    habits: [
      {
        title: "Meditar por 10min",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde",
        projectName: "Qualidade de Vida"
      },
      {
        title: "Registrar gastos diários",
        type: "toggle",
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Finanças",
        projectName: "Planejamento Financeiro"
      },
      {
        title: "Beber 2L de água",
        type: "countable",
        targetPerDay: 8,
        daysOfWeek: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        lifeAreaName: "Saúde"
      }
    ]
  }
];
