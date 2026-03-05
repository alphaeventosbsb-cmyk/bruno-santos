import { Client, GatewayIntentBits, Partials } from 'discord.js';

// Singleton pattern to prevent multiple connections in development (HMR)
declare global {
  var discordClient: Client | undefined;
}

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

export async function getDiscordClient(): Promise<Client> {
  if (global.discordClient) {
    return global.discordClient;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
    ],
    partials: [
      Partials.Message,
      Partials.Channel,
      Partials.Reaction,
    ],
  });

  client.once('ready', () => {
    console.log(`[5dticket] Bot online como ${client.user?.tag}`);
  });

  if (!DISCORD_TOKEN) {
    throw new Error('DISCORD_TOKEN não configurado nas variáveis de ambiente.');
  }

  await client.login(DISCORD_TOKEN);

  if (process.env.NODE_ENV !== 'production') {
    global.discordClient = client;
  }

  return client;
}
