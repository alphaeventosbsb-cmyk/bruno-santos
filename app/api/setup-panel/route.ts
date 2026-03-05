import { NextResponse } from 'next/server';
import { initDiscordBot } from '@/lib/discord';
import { TICKET_CONFIG } from '@/lib/config';
import { 
  ActionRowBuilder, 
  StringSelectMenuBuilder, 
  StringSelectMenuOptionBuilder, 
  EmbedBuilder,
  TextChannel
} from 'discord.js';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { channelId } = body;

    if (!channelId) {
      return NextResponse.json({ error: 'O ID do canal é obrigatório no corpo da requisição.' }, { status: 400 });
    }

    // Initialize bot and listeners
    const client = await initDiscordBot();

    const channel = await client.channels.fetch(channelId);

    if (!channel || !(channel instanceof TextChannel)) {
      return NextResponse.json({ error: 'Canal não encontrado ou não é um canal de texto válido.' }, { status: 404 });
    }

    const select = new StringSelectMenuBuilder()
      .setCustomId('ticket_category')
      .setPlaceholder('Selecione uma categoria de atendimento')
      .addOptions(
        Object.values(TICKET_CONFIG).map(config => 
          new StringSelectMenuOptionBuilder()
            .setLabel(config.label)
            .setDescription(config.description)
            .setValue(config.id)
            .setEmoji(config.emoji)
        )
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

    const embed = new EmbedBuilder()
      .setTitle('🎫 Central de Atendimento - 5dticket')
      .setDescription('Seja bem-vindo ao nosso suporte! Selecione a categoria abaixo que melhor descreve sua necessidade para abrir um ticket.')
      .addFields(
        { name: '💰 Doações', value: 'Dúvidas ou problemas com pagamentos.', inline: true },
        { name: '⚖️ Punições', value: 'Recorrer a banimentos ou mutes.', inline: true },
        { name: '🎮 Suporte', value: 'Ajuda técnica dentro do servidor.', inline: true }
      )
      .setColor(0x5865F2)
      .setTimestamp()
      .setFooter({ text: 'Sistema de Tickets Automático' });

    await channel.send({
      embeds: [embed],
      components: [row],
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Painel de tickets enviado com sucesso para o Discord!' 
    });
  } catch (error: any) {
    console.error('Setup Panel Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Falha ao enviar o painel de tickets.' 
    }, { status: 500 });
  }
}
