import { Message } from 'discord.js';

export function generateTranscriptHtml(channelName: string, messages: Message[]) {
  const messageHtml = messages.map(msg => {
    const avatarUrl = msg.author.displayAvatarURL({ extension: 'png', size: 64 });
    const timestamp = msg.createdAt.toLocaleString('pt-BR');
    const attachments = msg.attachments.map(att => {
      if (att.contentType?.startsWith('image/')) {
        return `<img src="${att.url}" class="max-w-md rounded-lg mt-2 border border-zinc-700" />`;
      }
      return `<a href="${att.url}" class="text-indigo-400 hover:underline block mt-1">Arquivo: ${att.name}</a>`;
    }).join('');

    return `
      <div class="flex gap-4 p-4 hover:bg-zinc-800/50 transition-colors border-b border-zinc-800/50">
        <img src="${avatarUrl}" class="w-10 h-10 rounded-full bg-zinc-700" />
        <div class="flex-1">
          <div class="flex items-center gap-2 mb-1">
            <span class="font-bold text-white">${msg.author.tag}</span>
            <span class="text-[10px] text-zinc-500">${timestamp}</span>
          </div>
          <div class="text-zinc-300 text-sm whitespace-pre-wrap">${msg.content}</div>
          ${attachments}
        </div>
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Transcrição: ${channelName}</title>
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        body { background-color: #313338; color: #DBDEE1; font-family: 'Inter', sans-serif; }
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #2B2D31; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1E1F22; border-radius: 4px; }
      </style>
    </head>
    <body class="custom-scrollbar">
      <div class="max-w-4xl mx-auto py-10 px-4">
        <header class="mb-10 border-b border-zinc-700 pb-6">
          <h1 class="text-3xl font-bold text-white mb-2">Transcrição de Atendimento</h1>
          <p class="text-zinc-400">Canal: <span class="text-indigo-400 font-mono">#${channelName}</span></p>
          <p class="text-zinc-500 text-xs mt-1">Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
        </header>
        
        <div class="bg-[#2B2D31] rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
          ${messageHtml}
        </div>
        
        <footer class="mt-10 text-center text-zinc-500 text-xs">
          <p>Sistema de Tickets 5dticket - Transcrição Automática</p>
        </footer>
      </div>
    </body>
    </html>
  `;
}
