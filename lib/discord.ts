import { 
  Client, 
  GatewayIntentBits, 
  ChannelType, 
  PermissionFlagsBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  Interaction,
  TextChannel,
  Partials,
  AttachmentBuilder
} from 'discord.js';
import { getDiscordClient } from './discordClient';
import { generateTranscriptHtml } from './transcript';
import { db } from './firebase';
import { analyzeQuestion } from './gemini';
import { collection, addDoc, serverTimestamp, doc, setDoc, updateDoc, getDoc, query, where, getDocs, orderBy, limit } from 'firebase/firestore';

let isInitialized = false;

export async function initDiscordBot() {
  const client = await getDiscordClient();
  
  if (isInitialized) return client;

  client.on('interactionCreate', async (interaction: Interaction) => {
    // Handle Select Menu for Ticket Creation
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_category') {
      await handleTicketCreation(interaction);
    }

    // Handle Buttons (Claim/Close)
    if (interaction.isButton()) {
      if (interaction.customId === 'claim_ticket') {
        await handleTicketClaim(interaction);
      } else if (interaction.customId === 'close_ticket') {
        await handleTicketClose(interaction);
      } else if (interaction.customId.startsWith('rate_')) {
        await handleFeedbackRating(interaction);
      } else if (interaction.customId === 'ai_resolved') {
        await handleAIResolved(interaction);
      } else if (interaction.customId === 'ai_not_resolved') {
        await handleAINotResolved(interaction);
      }
    }
  });

  // No login here, handled by discordClient.ts
  isInitialized = true;
  return client;
}

import { TICKET_CONFIG } from './config';

async function handleTicketCreation(interaction: any) {
  const { values, user, guild, member } = interaction;
  const categoryKey = values[0];
  const config = TICKET_CONFIG[categoryKey];

  if (!config) {
    return interaction.reply({ content: 'Configuração de categoria não encontrada.', ephemeral: true });
  }

  // 1. Auto-Verify for 'Doações'
  if (categoryKey === 'donations') {
    const verifiedRoleId = process.env.VERIFIED_MEMBER_ROLE_ID;
    const hasVerifiedRole = member.roles.cache.has(verifiedRoleId) || member.roles.cache.some((r: any) => r.name === 'Membro Verificado');
    
    if (!hasVerifiedRole) {
      return interaction.reply({ 
        content: '❌ Você precisa ter o cargo de **Membro Verificado** para abrir um ticket de Doações.', 
        ephemeral: true 
      });
    }
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    // 2. Fetch user tickets for Cooldown and Limit checks
    const ticketsQuery = query(
      collection(db, 'tickets'),
      where('openedById', '==', user.id)
    );
    const ticketsSnap = await getDocs(ticketsQuery);
    const userTickets = ticketsSnap.docs.map(d => d.data());

    // Cooldown Check (30 mins)
    const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
    const lastTicket = [...userTickets].sort((a, b) => b.openedAt?.toDate().getTime() - a.openedAt?.toDate().getTime())[0];
    
    if (lastTicket && lastTicket.openedAt?.toDate().getTime() > thirtyMinsAgo) {
      const waitTime = Math.ceil((lastTicket.openedAt.toDate().getTime() + 30 * 60 * 1000 - Date.now()) / 60000);
      return interaction.editReply({ content: `⏳ Você está em cooldown. Aguarde mais **${waitTime} minutos** para abrir outro ticket.` });
    }

    // Ticket Limit Check (Max 2 open)
    const openTickets = userTickets.filter(t => t.status === 'open' || t.status === 'claimed');
    if (openTickets.length >= 2) {
      return interaction.editReply({ content: '❌ Você já possui **2 tickets abertos**. Feche um deles antes de abrir um novo.' });
    }

    const channel = await guild.channels.create({
      name: `ticket-${user.username}`,
      type: ChannelType.GuildText,
      parent: config.categoryId,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: user.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
        },
        // Add all staff roles defined in config
        ...config.staffRoles.filter(id => id).map(roleId => ({
          id: roleId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
        })),
      ],
    });

    const embed = new EmbedBuilder()
      .setTitle(`🎫 Ticket: ${config.label}`)
      .setDescription(`${user}, ${config.welcomeMessage}`)
      .setColor(config.color)
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('claim_ticket')
        .setLabel('Assumir')
        .setStyle(ButtonStyle.Success)
        .setEmoji('🙋‍♂️'),
      new ButtonBuilder()
        .setCustomId('close_ticket')
        .setLabel('Fechar')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🔒')
    );

    const staffMentions = config.staffRoles.filter(id => id).map(id => `<@&${id}>`).join(' ');

    // Save initial ticket data for metrics
    try {
      await setDoc(doc(db, 'tickets', channel.id), {
        channelId: channel.id,
        channelName: channel.name,
        openedBy: user.username,
        openedById: user.id,
        openedAt: serverTimestamp(),
        category: config.label,
        status: 'open'
      });
    } catch (dbError) {
      console.error('[DB] Erro ao criar registro de ticket:', dbError);
    }

    if (categoryKey === 'general_support') {
      await channel.send({
        content: `${user}`,
        embeds: [embed.setDescription(`${user}, ${config.welcomeMessage}\n\n**Assistente IA:** Pode descrever sua dúvida resumidamente?`)]
      });

      const filter = (m: any) => m.author.id === user.id;
      const collector = channel.createMessageCollector({ filter, time: 60000, max: 1 });

      collector.on('collect', async (m: any) => {
        const loadingMsg = await channel.send('🔍 Analisando sua dúvida com IA...');
        const result = await analyzeQuestion(m.content);

        if (result && result.isCommon) {
          const aiEmbed = new EmbedBuilder()
            .setTitle('🤖 Assistente IA')
            .setDescription(result.answer)
            .setColor(0x9B59B6)
            .setFooter({ text: 'Isso resolveu seu problema?' });

          const aiRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId('ai_resolved')
              .setLabel('Sim, resolvido!')
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId('ai_not_resolved')
              .setLabel('Não, chamar Staff')
              .setStyle(ButtonStyle.Primary)
          );

          await loadingMsg.delete();
          await channel.send({ embeds: [aiEmbed], components: [aiRow] });
        } else {
          await loadingMsg.delete();
          await channel.send({
            content: `Não consegui encontrar uma resposta automática. Notificando a staff...\n${staffMentions}`,
            embeds: [embed],
            components: [row]
          });
        }
      });
    } else {
      await channel.send({
        content: staffMentions || undefined,
        embeds: [embed],
        components: [row],
      });
    }

    await interaction.editReply({ content: `Seu ticket foi criado: ${channel}` });
  } catch (error) {
    console.error('Error creating ticket:', error);
    await interaction.editReply({ content: 'Ocorreu um erro ao criar seu ticket.' });
  }
}

async function handleTicketClaim(interaction: any) {
  const { user, channel } = interaction;
  
  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setColor(0xF1C40F) // Yellow
    .addFields({ name: 'Assumido por', value: `${user}`, inline: true });

  await interaction.update({
    embeds: [embed],
    components: [interaction.message.components[0]]
  });

  await channel.send({ content: `⚠️ O ticket agora está sendo atendido por ${user}.` });

  // Update ticket metrics: Response Time
  try {
    const ticketRef = doc(db, 'tickets', channel.id);
    const ticketSnap = await getDoc(ticketRef);
    if (ticketSnap.exists()) {
      const ticketData = ticketSnap.data();
      const openedAt = ticketData.openedAt.toDate().getTime();
      const claimedAt = Date.now();
      const responseTime = claimedAt - openedAt;

      await updateDoc(ticketRef, {
        claimedBy: user.username,
        claimedById: user.id,
        claimedAt: serverTimestamp(),
        responseTime: responseTime,
        status: 'claimed'
      });
    }
  } catch (dbError) {
    console.error('[DB] Erro ao atualizar claim de ticket:', dbError);
  }
}

async function handleTicketClose(interaction: any) {
  const { channel, user, guild } = interaction;
  
  await interaction.reply({ content: '🔒 Gerando transcrição e salvando no banco de dados...' });

  try {
    // 1. Fetch last 100 messages
    const messages = await channel.messages.fetch({ limit: 100 });
    const messageArray = Array.from(messages.values()).reverse() as any[];

    // 2. Generate HTML Transcript
    const htmlContent = generateTranscriptHtml(channel.name, messageArray);
    const attachment = new AttachmentBuilder(Buffer.from(htmlContent), { name: `transcript-${channel.name}.html` });

    // 3. Save to Firestore (Transcript and Metrics)
    let ticketData: any = null;
    try {
      const ticketRef = doc(db, 'tickets', channel.id);
      const ticketSnap = await getDoc(ticketRef);
      let resolutionTime = 0;
      let openedBy = channel.name.replace('ticket-', '');

      if (ticketSnap.exists()) {
        ticketData = ticketSnap.data();
        const openedAt = ticketData.openedAt.toDate().getTime();
        const closedAt = Date.now();
        resolutionTime = closedAt - openedAt;
        openedBy = ticketData.openedBy || openedBy;

        await updateDoc(ticketRef, {
          closedBy: user.username,
          closedAt: serverTimestamp(),
          resolutionTime: resolutionTime,
          status: 'closed'
        });
      }

      await addDoc(collection(db, 'transcripts'), {
        channelName: channel.name,
        openedBy: openedBy,
        closedBy: user.tag,
        closedAt: serverTimestamp(),
        messageCount: messageArray.length,
        content: htmlContent,
        resolutionTime: resolutionTime
      });
      console.log(`[DB] Transcrição e métricas salvas com sucesso.`);
    } catch (dbError) {
      console.error('[DB] Erro ao salvar transcrição/métricas:', dbError);
    }

    // 4. Send Feedback DM to user
    if (ticketData && ticketData.openedById) {
      try {
        const opener = await guild.members.fetch(ticketData.openedById);
        if (opener) {
          const feedbackEmbed = new EmbedBuilder()
            .setTitle('⭐ Avalie seu Atendimento')
            .setDescription(`Seu ticket **${channel.name}** foi encerrado.\nComo você avalia o atendimento de **${ticketData.claimedBy || 'nossa equipe'}**?`)
            .setColor(0x5865F2)
            .setFooter({ text: 'Sua avaliação nos ajuda a melhorar!' });

          const feedbackRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
            [1, 2, 3, 4, 5].map(rating => 
              new ButtonBuilder()
                .setCustomId(`rate_${rating}_${channel.id}`)
                .setLabel(`${rating} ⭐`)
                .setStyle(ButtonStyle.Secondary)
            )
          );

          await opener.send({
            embeds: [feedbackEmbed],
            components: [feedbackRow]
          });
        }
      } catch (dmError) {
        console.error('[DM] Erro ao enviar feedback por DM:', dmError);
      }
    }

    // 5. Send to Log Channel
    const logChannelId = process.env.LOG_CHANNEL_ID;
    if (logChannelId) {
      const logChannel = await guild.channels.fetch(logChannelId);
      if (logChannel && logChannel.isTextBased()) {
        const logEmbed = new EmbedBuilder()
          .setTitle('📄 Transcrição de Ticket')
          .setDescription(`O ticket **${channel.name}** foi encerrado e salvo no banco de dados.`)
          .addFields(
            { name: 'Aberto por', value: channel.name.replace('ticket-', ''), inline: true },
            { name: 'Fechado por', value: `${user.tag}`, inline: true },
            { name: 'Mensagens', value: `${messageArray.length}`, inline: true }
          )
          .setColor(0x5865F2)
          .setTimestamp();

        await (logChannel as any).send({ 
          embeds: [logEmbed],
          files: [attachment]
        });
      }
    }
  } catch (error) {
    console.error('Error during transcription/closing:', error);
  }
  
  setTimeout(async () => {
    try {
      await channel.delete();
    } catch (e) {
      console.error('Failed to delete channel:', e);
    }
  }, 5000);
}

async function handleFeedbackRating(interaction: any) {
  const [_, rating, ticketId] = interaction.customId.split('_');
  const { user } = interaction;

  try {
    const ticketRef = doc(db, 'tickets', ticketId);
    const ticketSnap = await getDoc(ticketRef);

    if (ticketSnap.exists()) {
      const ticketData = ticketSnap.data();
      
      const feedbackRef = await addDoc(collection(db, 'feedbacks'), {
        ticketId: ticketId,
        rating: parseInt(rating),
        staffName: ticketData.claimedBy || 'Unknown',
        staffId: ticketData.claimedById || 'Unknown',
        userName: user.username,
        userId: user.id,
        createdAt: serverTimestamp()
      });

      await updateDoc(ticketRef, {
        feedbackId: feedbackRef.id
      });

      await interaction.update({
        content: `✅ Obrigado pela sua avaliação de **${rating} estrelas**!\n\nSe desejar, você pode escrever um comentário abaixo sobre o atendimento. (Opcional)`,
        embeds: [],
        components: []
      });

      // Optional: Collect a comment message
      const filter = (m: any) => m.author.id === user.id;
      const collector = interaction.channel.createMessageCollector({ filter, time: 30000, max: 1 });

      collector.on('collect', async (m: any) => {
        try {
          await updateDoc(doc(db, 'feedbacks', feedbackRef.id), {
            comment: m.content
          });
          await m.reply('✅ Seu comentário foi salvo! Obrigado pelo feedback.');
        } catch (e) {
          console.error('[DB] Erro ao salvar comentário de feedback:', e);
        }
      });
    } else {
      await interaction.update({ content: '❌ Erro: Ticket não encontrado no banco de dados.', embeds: [], components: [] });
    }
  } catch (error) {
    console.error('[DB] Erro ao salvar feedback:', error);
    await interaction.update({ content: '❌ Ocorreu um erro ao processar sua avaliação.', embeds: [], components: [] });
  }
}

async function handleAIResolved(interaction: any) {
  await interaction.update({
    content: '✅ Fico feliz em ajudar! O ticket será encerrado em instantes.',
    embeds: [],
    components: []
  });
  
  // Close the ticket after a short delay
  setTimeout(() => {
    handleTicketClose(interaction);
  }, 3000);
}

async function handleAINotResolved(interaction: any) {
  const { channel, guild } = interaction;
  const category = TICKET_CONFIG['general_support'];
  const staffMentions = category.staffRoles.filter(id => id).map(id => `<@&${id}>`).join(' ');

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('claim_ticket')
      .setLabel('Assumir')
      .setStyle(ButtonStyle.Success)
      .setEmoji('🙋‍♂️'),
    new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Fechar')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒')
  );

  await interaction.update({
    content: `Entendido. Notificando a Staff para te ajudar...\n${staffMentions}`,
    embeds: [],
    components: [row]
  });
}
