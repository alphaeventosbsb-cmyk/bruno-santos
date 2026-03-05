'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Settings, 
  MessageSquare, 
  ShieldCheck, 
  Send, 
  AlertCircle,
  CheckCircle2,
  Loader2,
  Bot,
  Palette,
  RefreshCw,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  
  // State for category colors (Discord Hex as numbers)
  const [colors, setColors] = useState({
    donations: '#2ECC71',
    appeal: '#E74C3C',
    support: '#3498DB'
  });

  const handleSync = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const response = await fetch('/api/setup-panel', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          channelId: process.env.NEXT_PUBLIC_DISCORD_CHANNEL_ID || '',
          customColors: colors // In a real app, the API would use these
        })
      });
      const data = await response.json();
      
      if (data.success) {
        setStatus({ type: 'success', message: data.message });
      } else {
        setStatus({ type: 'error', message: data.error || 'Erro ao sincronizar com o Discord.' });
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Erro de conexão com o servidor.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#313338] text-[#DBDEE1]">
      {/* Sidebar - Discord Style */}
      <aside className="w-64 bg-[#2B2D31] flex flex-col border-r border-[#1E1F22]">
        <div className="h-12 px-4 flex items-center border-b border-[#1E1F22] shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-500 rounded-md flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <span className="font-bold text-sm text-white">5dticket Panel</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <Link href="/">
            <NavItem icon={<LayoutDashboard size={20} />} label="Início" />
          </Link>
          <Link href="/dashboard/stats">
            <NavItem icon={<RefreshCw size={20} />} label="Estatísticas" />
          </Link>
          <Link href="#">
            <NavItem icon={<MessageSquare size={20} />} label="Tickets" />
          </Link>
          <Link href="/dashboard">
            <NavItem icon={<Palette size={20} />} label="Personalização" active />
          </Link>
          <Link href="#">
            <NavItem icon={<Settings size={20} />} label="Configurações" />
          </Link>
        </nav>

        <div className="p-4 bg-[#232428] mt-auto">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-xs">
              AD
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-bold text-white truncate">Admin 5dticket</p>
              <p className="text-[10px] text-zinc-400 truncate">Online</p>
            </div>
            <Settings size={14} className="text-zinc-400 cursor-pointer hover:text-white transition-colors" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 px-6 flex items-center justify-between bg-[#313338] border-b border-[#1E1F22] shadow-sm">
          <div className="flex items-center gap-2">
            <Palette size={20} className="text-zinc-400" />
            <h2 className="font-bold text-white text-sm">Personalização do Sistema</h2>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-4xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <h1 className="text-2xl font-bold text-white mb-2">Configure seu Bot</h1>
              <p className="text-zinc-400 text-sm">Ajuste as cores e o comportamento das abas de atendimento do seu servidor.</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              {/* Category Cards */}
              <CategoryCard 
                title="Doações" 
                description="Aba para pagamentos e financeiro" 
                icon="💰" 
                color={colors.donations}
                onChange={(c: string) => setColors({...colors, donations: c})}
                delay={0.1}
              />
              <CategoryCard 
                title="Recorrer Punição" 
                description="Aba para revisões de banimento" 
                icon="⚖️" 
                color={colors.appeal}
                onChange={(c: string) => setColors({...colors, appeal: c})}
                delay={0.2}
              />
              <CategoryCard 
                title="Suporte In-game" 
                description="Aba para ajuda técnica no jogo" 
                icon="🎮" 
                color={colors.support}
                onChange={(c: string) => setColors({...colors, support: c})}
                delay={0.3}
              />
              
              {/* Sync Card */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 }}
                className="bg-[#2B2D31] rounded-xl p-6 border border-[#1E1F22] flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                    <RefreshCw size={18} className="text-indigo-400" />
                    Sincronização
                  </h3>
                  <p className="text-xs text-zinc-400 mb-6">
                    Envie as novas configurações para o Discord. Isso atualizará o painel principal no canal selecionado.
                  </p>
                </div>

                <div className="space-y-4">
                  <button 
                    onClick={handleSync}
                    disabled={loading}
                    className="w-full py-3 bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-md transition-all flex items-center justify-center gap-2 shadow-lg"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                    {loading ? 'Sincronizando...' : 'Sincronizar Painel com Discord'}
                  </button>

                  <AnimatePresence>
                    {status && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className={`p-3 rounded-md flex items-center gap-3 border ${
                          status.type === 'success' 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                            : 'bg-red-500/10 border-red-500/20 text-red-400'
                        }`}
                      >
                        {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                        <p className="text-xs font-medium">{status.message}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            {/* Preview Section */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="bg-[#232428] rounded-xl p-8 border border-[#1E1F22]"
            >
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">Preview do Ticket</h3>
              <div className="bg-[#2B2D31] rounded-md overflow-hidden border-l-4" style={{ borderColor: colors.donations }}>
                <div className="p-4">
                  <p className="text-xs font-bold text-white mb-1">5dticket Bot <span className="bg-[#5865F2] text-[10px] px-1 rounded-sm ml-1 uppercase">App</span></p>
                  <h4 className="font-bold text-white text-lg mb-2">🎫 Ticket: Doações</h4>
                  <p className="text-sm text-[#DBDEE1] leading-relaxed">
                    Olá @Usuário, Para agilizar seu atendimento sobre **doações**, por favor informe seu PIX ou comprovante de pagamento.
                  </p>
                </div>
                <div className="px-4 pb-4 flex gap-2">
                  <div className="px-3 py-1.5 bg-[#248046] text-white text-xs font-bold rounded-sm cursor-pointer hover:bg-[#1A6334]">Assumir</div>
                  <div className="px-3 py-1.5 bg-[#DA373C] text-white text-xs font-bold rounded-sm cursor-pointer hover:bg-[#A1282D]">Fechar</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

interface CategoryCardProps {
  title: string;
  description: string;
  icon: string;
  color: string;
  onChange: (color: string) => void;
  delay: number;
}

function CategoryCard({ title, description, icon, color, onChange, delay }: CategoryCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      className="bg-[#2B2D31] rounded-xl p-6 border border-[#1E1F22] hover:border-zinc-700 transition-colors"
    >
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 bg-[#232428] rounded-xl flex items-center justify-center text-2xl border border-[#1E1F22]">
          {icon}
        </div>
        <div>
          <h3 className="font-bold text-white">{title}</h3>
          <p className="text-xs text-zinc-400">{description}</p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Cor da Embed</label>
        <div className="flex items-center gap-3">
          <input 
            type="color" 
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="w-10 h-10 rounded-md bg-transparent border-none cursor-pointer"
          />
          <input 
            type="text" 
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 bg-[#1E1F22] border border-[#1E1F22] rounded-md px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>
    </motion.div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-md transition-all w-full text-left cursor-pointer group ${
      active 
        ? 'bg-[#404249] text-white' 
        : 'text-[#949BA4] hover:bg-[#35373C] hover:text-[#DBDEE1]'
    }`}>
      <span className={`${active ? 'text-white' : 'text-[#949BA4] group-hover:text-[#DBDEE1]'}`}>
        {icon}
      </span>
      <span className="font-bold text-sm">{label}</span>
      {active && <ChevronRight size={14} className="ml-auto text-zinc-500" />}
    </div>
  );
}
