export interface TicketCategoryConfig {
  id: string;
  label: string;
  description: string;
  emoji: string;
  color: number; // Discord color hex as number
  categoryId: string | undefined;
  staffRoles: string[]; // Array of role IDs that can see this ticket
  welcomeMessage: string;
}

export const TICKET_CONFIG: Record<string, TicketCategoryConfig> = {
  donations: {
    id: 'donations',
    label: 'Doações',
    description: 'Dúvidas ou problemas com doações',
    emoji: '💰',
    color: 0x2ECC71, // Green
    categoryId: process.env.CATEGORY_DONATIONS,
    staffRoles: [process.env.STAFF_ROLE_ID || ''], // Can add specific roles here
    welcomeMessage: 'Olá! Para agilizar seu atendimento sobre **doações**, por favor informe seu PIX ou comprovante de pagamento.',
  },
  appeal: {
    id: 'appeal',
    label: 'Recorrer Punição',
    description: 'Solicitar revisão de banimento ou mute',
    emoji: '⚖️',
    color: 0xE74C3C, // Red
    categoryId: process.env.CATEGORY_APPEAL,
    staffRoles: [process.env.STAFF_ROLE_ID || ''],
    welcomeMessage: 'Você abriu um ticket para **recorrer uma punição**. Por favor, informe seu nick e o motivo pelo qual acredita que a punição deve ser revisada.',
  },
  ingame_support: {
    id: 'ingame_support',
    label: 'Suporte In-game',
    description: 'Problemas técnicos dentro do jogo',
    emoji: '🎮',
    color: 0x3498DB, // Blue
    categoryId: process.env.CATEGORY_SUPPORT,
    staffRoles: [process.env.STAFF_ROLE_ID || ''],
    welcomeMessage: 'Suporte **In-game** solicitado. Descreva detalhadamente o problema técnico que você está enfrentando para que possamos ajudar.',
  },
  general_support: {
    id: 'general_support',
    label: 'Suporte Geral',
    description: 'Dúvidas gerais sobre o servidor',
    emoji: '💡',
    color: 0x9B59B6, // Purple
    categoryId: process.env.CATEGORY_GENERAL,
    staffRoles: [process.env.STAFF_ROLE_ID || ''],
    welcomeMessage: 'Você abriu um ticket de **Suporte Geral**. Um assistente virtual irá tentar te ajudar primeiro.',
  },
};
