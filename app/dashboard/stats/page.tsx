'use client';

import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  Cell
} from 'recharts';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Palette, 
  Settings, 
  Bot, 
  RefreshCw, 
  Clock, 
  Users, 
  TrendingUp,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { db, auth } from '@/lib/firebase';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { format, parseISO, getDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function StatsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;

    async function fetchData() {
      setLoading(true);
      try {
        // Fetch Tickets
        const ticketsQ = query(collection(db, 'tickets'), orderBy('openedAt', 'desc'));
        const ticketsSnap = await getDocs(ticketsQ);
        const ticketData = ticketsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          openedAt: doc.data().openedAt?.toDate() || new Date(),
          claimedAt: doc.data().claimedAt?.toDate() || null,
          closedAt: doc.data().closedAt?.toDate() || null,
        }));
        setTickets(ticketData);

        // Fetch Feedbacks
        const feedbacksSnap = await getDocs(collection(db, 'feedbacks'));
        const feedbackData = feedbacksSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setFeedbacks(feedbackData);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user, authLoading]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  // Process data for charts
  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const volumeByDay = dayNames.map((day, index) => {
    const count = tickets.filter(t => getDay(t.openedAt) === index).length;
    return { name: day, value: count };
  });

  // Calculate averages
  const closedTickets = tickets.filter(t => t.status === 'closed' || t.resolutionTime);
  const claimedTickets = tickets.filter(t => t.status === 'claimed' || t.status === 'closed' || t.responseTime);

  const avgResponseTime = claimedTickets.length > 0 
    ? claimedTickets.reduce((acc, t) => acc + (t.responseTime || 0), 0) / claimedTickets.length 
    : 0;

  const avgResolutionTime = closedTickets.length > 0 
    ? closedTickets.reduce((acc, t) => acc + (t.resolutionTime || 0), 0) / closedTickets.length 
    : 0;

  // Staff Ranking and Ratings
  const staffStats: { [key: string]: { count: number, totalRating: number, ratingCount: number } } = {};
  
  tickets.forEach(t => {
    if (t.closedBy) {
      if (!staffStats[t.closedBy]) staffStats[t.closedBy] = { count: 0, totalRating: 0, ratingCount: 0 };
      staffStats[t.closedBy].count += 1;
    }
  });

  feedbacks.forEach(f => {
    if (f.staffName) {
      if (!staffStats[f.staffName]) staffStats[f.staffName] = { count: 0, totalRating: 0, ratingCount: 0 };
      staffStats[f.staffName].totalRating += f.rating;
      staffStats[f.staffName].ratingCount += 1;
    }
  });

  const staffRanking = Object.entries(staffStats)
    .map(([name, stats]) => ({ 
      name, 
      count: stats.count, 
      avgRating: stats.ratingCount > 0 ? (stats.totalRating / stats.ratingCount).toFixed(1) : 'N/A' 
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const avgGlobalRating = feedbacks.length > 0 
    ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / feedbacks.length).toFixed(1)
    : 'N/A';

  const formatTime = (ms: number) => {
    if (ms === 0) return 'N/A';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  };

  return (
    <div className="flex min-h-screen bg-[#313338] text-[#DBDEE1]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#2B2D31] flex flex-col border-r border-[#1E1F22]">
        <div className="h-12 px-4 flex items-center border-b border-[#1E1F22] shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-500 rounded-md flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <span className="font-bold text-sm text-white">5dticket Stats</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <Link href="/">
            <NavItem icon={<LayoutDashboard size={20} />} label="Início" />
          </Link>
          <Link href="/dashboard/stats">
            <NavItem icon={<RefreshCw size={20} />} label="Estatísticas" active />
          </Link>
          <Link href="#">
            <NavItem icon={<MessageSquare size={20} />} label="Tickets" />
          </Link>
          <Link href="/dashboard">
            <NavItem icon={<Palette size={20} />} label="Personalização" />
          </Link>
          <Link href="#">
            <NavItem icon={<Settings size={20} />} label="Configurações" />
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 px-6 flex items-center justify-between bg-[#313338] border-b border-[#1E1F22] shadow-sm">
          <div className="flex items-center gap-2">
            <RefreshCw size={20} className="text-zinc-400" />
            <h2 className="font-bold text-white text-sm">Análise de Desempenho</h2>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-6xl mx-auto">
            {authLoading ? (
              <div className="flex items-center justify-center h-64">
                <RefreshCw className="animate-spin text-indigo-500" size={32} />
              </div>
            ) : !user ? (
              <div className="flex flex-col items-center justify-center h-64 bg-[#2B2D31] rounded-xl border border-[#1E1F22] p-8">
                <ShieldCheck size={48} className="text-indigo-400 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">Acesso Restrito</h3>
                <p className="text-zinc-400 text-center mb-6 max-w-md">
                  Você precisa estar autenticado como administrador para visualizar as estatísticas de desempenho.
                </p>
                <button 
                  onClick={handleLogin}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg transition-all"
                >
                  Entrar com Google
                </button>
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center h-64">
                <RefreshCw className="animate-spin text-indigo-500" size={32} />
              </div>
            ) : (
              <>
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
                  <StatCard 
                    title="Total de Tickets" 
                    value={tickets.length} 
                    icon={<MessageSquare size={20} />} 
                    color="text-indigo-400"
                  />
                  <StatCard 
                    title="Tempo de Resposta" 
                    value={formatTime(avgResponseTime)} 
                    icon={<Clock size={20} />} 
                    color="text-emerald-400"
                  />
                  <StatCard 
                    title="Tempo de Resolução" 
                    value={formatTime(avgResolutionTime)} 
                    icon={<TrendingUp size={20} />} 
                    color="text-amber-400"
                  />
                  <StatCard 
                    title="Staff Ativos" 
                    value={Object.keys(staffStats).length} 
                    icon={<Users size={20} />} 
                    color="text-rose-400"
                  />
                  <StatCard 
                    title="Média de Avaliação" 
                    value={avgGlobalRating} 
                    icon={<TrendingUp size={20} />} 
                    color="text-yellow-400"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  {/* Volume Chart */}
                  <div className="bg-[#2B2D31] rounded-xl p-6 border border-[#1E1F22]">
                    <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Volume por Dia da Semana</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={volumeByDay}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1E1F22" vertical={false} />
                          <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#949BA4', fontSize: 12 }} 
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: '#949BA4', fontSize: 12 }} 
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1E1F22', border: 'none', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                            {volumeByDay.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === getDay(new Date()) ? '#5865F2' : '#404249'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Staff Ranking */}
                  <div className="bg-[#2B2D31] rounded-xl p-6 border border-[#1E1F22]">
                    <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Ranking de Moderadores (Top 5)</h3>
                    <div className="space-y-4">
                      {staffRanking.length > 0 ? staffRanking.map((staff, index) => (
                        <div key={staff.name} className="flex items-center gap-4 p-3 bg-[#232428] rounded-lg border border-[#1E1F22]">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-white">{staff.name}</p>
                            <div className="flex items-center gap-2">
                              <p className="text-[10px] text-zinc-500">{staff.count} Tickets</p>
                              <span className="text-[10px] text-zinc-600">•</span>
                              <p className="text-[10px] text-yellow-500 font-bold">{staff.avgRating} ⭐</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-white">{staff.count}</p>
                          </div>
                        </div>
                      )) : (
                        <div className="flex flex-col items-center justify-center h-48 text-zinc-500">
                          <Users size={48} className="mb-2 opacity-20" />
                          <p className="text-sm">Nenhum dado de staff disponível</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recent Feedbacks */}
                <div className="bg-[#2B2D31] rounded-xl p-6 border border-[#1E1F22]">
                  <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wider">Feedbacks Recentes</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {feedbacks.length > 0 ? feedbacks.slice(0, 6).map((f) => (
                      <div key={f.id} className="p-4 bg-[#232428] rounded-lg border border-[#1E1F22]">
                        <div className="flex justify-between items-start mb-2">
                          <p className="text-xs font-bold text-white">{f.userName}</p>
                          <span className="text-xs text-yellow-500 font-bold">{f.rating} ⭐</span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mb-2">Atendido por: <span className="text-zinc-300">{f.staffName}</span></p>
                        {f.comment && (
                          <p className="text-xs text-zinc-400 italic bg-[#1E1F22] p-2 rounded border border-zinc-800/50">
                            "{f.comment}"
                          </p>
                        )}
                      </div>
                    )) : (
                      <div className="col-span-full py-12 text-center text-zinc-500">
                        <p className="text-sm">Nenhum feedback recebido ainda</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string | number, icon: React.ReactNode, color: string }) {
  return (
    <div className="bg-[#2B2D31] rounded-xl p-5 border border-[#1E1F22]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{title}</span>
        <div className={`${color} opacity-80`}>{icon}</div>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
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
