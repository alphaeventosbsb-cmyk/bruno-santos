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
  ExternalLink,
  Bot,
  Palette,
  RefreshCw,
  Zap
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'setup' | 'categories'>('setup');

  const handleSetup = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const response = await fetch('/api/setup-panel', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: process.env.NEXT_PUBLIC_DISCORD_CHANNEL_ID || '' })
      });
      const data = await response.json();
      
      if (data.success) {
        setStatus({ type: 'success', message: data.message });
      } else {
        setStatus({ type: 'error', message: data.error || 'Erro ao configurar o sistema de tickets.' });
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Erro de conexão com a API.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-200 selection:bg-indigo-500/30">
      {/* Background Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full" />
      </div>

      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-black/20 backdrop-blur-xl p-6 flex flex-col gap-8 z-10">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.4)]">
            <Bot size={20} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">5dticket</span>
        </div>

        <nav className="flex flex-col gap-2">
          <Link href="/">
            <NavItem icon={<LayoutDashboard size={18} />} label="Dashboard" active />
          </Link>
          <Link href="/dashboard">
            <NavItem icon={<Palette size={18} />} label="Personalização" />
          </Link>
          <Link href="/dashboard/stats">
            <NavItem icon={<RefreshCw size={18} />} label="Estatísticas" />
          </Link>
          <Link href="#">
            <NavItem icon={<MessageSquare size={18} />} label="Tickets" />
          </Link>
          <Link href="#">
            <NavItem icon={<ShieldCheck size={18} />} label="Segurança" />
          </Link>
          <Link href="#">
            <NavItem icon={<Settings size={18} />} label="Configurações" />
          </Link>
        </nav>

        <div className="mt-auto p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-2">Status do Sistema</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.6)] animate-pulse" />
            <span className="text-sm font-semibold text-emerald-400/90">Bot Online</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-10 overflow-auto z-10">
        <header className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2 text-white">Painel de Controle</h1>
            <p className="text-zinc-400">Gerencie seu sistema de tickets com inteligência artificial.</p>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full backdrop-blur-md mb-2">
              <Zap size={14} className="text-yellow-400" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">AI Ativada</span>
            </div>
            <p className="text-sm font-mono text-zinc-500">v2.4.0-stable</p>
          </div>
        </header>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-white/5 border border-white/10 rounded-xl w-fit mb-8 backdrop-blur-md">
          <button 
            onClick={() => setActiveTab('setup')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'setup' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            Configuração
          </button>
          <button 
            onClick={() => setActiveTab('categories')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'categories' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            Categorias
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {activeTab === 'setup' ? (
                <motion.div 
                  key="setup"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl"
                >
                  <div className="flex items-start justify-between mb-8">
                    <div>
                      <h2 className="text-2xl font-bold mb-2 text-white">Mensagem de Setup</h2>
                      <p className="text-zinc-400 text-sm leading-relaxed max-w-md">
                        Envie o painel interativo para o Discord. Os usuários poderão selecionar uma categoria e abrir chamados instantaneamente.
                      </p>
                    </div>
                    <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
                      <Send size={28} className="text-indigo-400" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <StatusCard label="Aberto" count={12} color="emerald" />
                    <StatusCard label="Em andamento" count={5} color="amber" />
                    <StatusCard label="Fechado" count={148} color="rose" />
                    <StatusCard label="Aguardando IA" count={2} color="purple" />
                  </div>

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={handleSetup}
                      disabled={loading}
                      className="w-full py-4 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(79,70,229,0.3)]"
                    >
                      {loading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                      {loading ? 'Sincronizando...' : 'Publicar Painel no Discord'}
                    </button>

                    {status && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`p-4 rounded-2xl flex items-center gap-3 border backdrop-blur-md ${
                          status.type === 'success' 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                            : 'bg-red-500/10 border-red-500/20 text-red-400'
                        }`}
                      >
                        {status.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        <p className="text-sm font-medium">{status.message}</p>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="categories"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl"
                >
                  <h2 className="text-2xl font-bold mb-6 text-white text-center">Categorias Ativas</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <CategoryItem emoji="💰" label="Doações" desc="Financeiro e VIPs" color="emerald" />
                    <CategoryItem emoji="⚖️" label="Revisões" desc="Banimentos e Mutes" color="rose" />
                    <CategoryItem emoji="🎮" label="In-game" desc="Suporte Técnico" color="sky" />
                    <CategoryItem emoji="💡" label="Geral" desc="Dúvidas com IA" color="purple" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Side Cards */}
          <div className="flex flex-col gap-6">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl"
            >
              <h3 className="font-bold mb-4 flex items-center gap-2 text-white">
                <ShieldCheck size={18} className="text-indigo-400" />
                Segurança Ativa
              </h3>
              <div className="space-y-4">
                <SecurityItem label="Cooldown" value="30 min" active />
                <SecurityItem label="Limite de Tickets" value="2 por user" active />
                <SecurityItem label="Auto-Verify" value="Ativo" active />
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl"
            >
              <h3 className="font-bold mb-4 flex items-center gap-2 text-white">
                <Bot size={18} className="text-purple-400" />
                Assistente IA
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                O assistente está configurado para responder dúvidas frequentes automaticamente antes de chamar a equipe.
              </p>
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                <p className="text-[10px] font-bold text-purple-300 uppercase tracking-wider mb-1">Modelo</p>
                <p className="text-sm font-mono text-purple-200">Gemini 3 Flash</p>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

function StatusCard({ label, count, color }: { label: string, count: number, color: 'emerald' | 'amber' | 'rose' | 'purple' }) {
  const colors = {
    emerald: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]',
    amber: 'text-amber-400 bg-amber-400/10 border-amber-400/20 shadow-[0_0_15px_rgba(251,191,36,0.1)]',
    rose: 'text-rose-400 bg-rose-400/10 border-rose-400/20 shadow-[0_0_15px_rgba(251,113,133,0.1)]',
    purple: 'text-purple-400 bg-purple-400/10 border-purple-400/20 shadow-[0_0_15px_rgba(167,139,250,0.1)]'
  };

  return (
    <div className={`p-4 rounded-2xl border backdrop-blur-md transition-all hover:scale-[1.02] ${colors[color]}`}>
      <p className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1">{label}</p>
      <p className="text-2xl font-bold">{count}</p>
    </div>
  );
}

function CategoryItem({ emoji, label, desc, color }: { emoji: string, label: string, desc: string, color: string }) {
  return (
    <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all cursor-pointer group">
      <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
        <span className="text-2xl">{emoji}</span>
      </div>
      <div>
        <p className="font-bold text-white">{label}</p>
        <p className="text-xs text-zinc-500">{desc}</p>
      </div>
    </div>
  );
}

function SecurityItem({ label, value, active }: { label: string, value: string, active: boolean }) {
  return (
    <div className="flex items-center justify-between p-2">
      <span className="text-sm text-zinc-400">{label}</span>
      <span className={`text-xs font-bold px-2 py-1 rounded-lg ${active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-500'}`}>
        {value}
      </span>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full text-left cursor-pointer group ${
      active 
        ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]' 
        : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-200'
    }`}>
      <span className={`${active ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-300'} transition-colors`}>
        {icon}
      </span>
      <span className="font-bold text-sm">{label}</span>
    </div>
  );
}
