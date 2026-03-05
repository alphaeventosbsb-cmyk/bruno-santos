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

export async function POST() {
  try {
    const client = await initDiscordBot();
    const channelId = process.env.DISCORD_CHANNEL_ID;

    if (!channelId) {
      return NextResponse.json({ error: 'DISCORD_CHANNEL_ID is not configured' }, { status: 500 });
    }

    const channel = await client.channels.fetch(channelId);

    if (!channel || !(channel instanceof TextChannel)) {
      return NextResponse.json({ error: 'Invalid channel or channel not found' }, { status: 400 });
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
      .setTitle('🎫 Central de Atendimento')
      .setDescription('Seja bem-vindo ao nosso suporte! Selecione a categoria abaixo que melhor descreve sua necessidade para abrir um ticket.')
      .setColor(0x5865F2)
      .setTimestamp()
      .setFooter({ text: 'Sistema de Tickets Automático (5dticket)' });

    await channel.send({
      embeds: [embed],
      components: [row],
    });

    return NextResponse.json({ message: 'Ticket setup message sent successfully!' });
  } catch (error: any) {
    console.error('Discord Setup Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send setup message' }, { status: 500 });
  }
}
