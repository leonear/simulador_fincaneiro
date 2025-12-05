import React from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import FixedIncomeSimulator from './pages/FixedIncomeSimulator';
import StockMarketSimulator from './pages/StockMarketSimulator';
import Home from './pages/Home';
import Profile from './pages/Profile';
import AIAcademy from './pages/AIAcademy';
import { Coins, LineChart, Home as HomeIcon, User, Rocket, BrainCircuit } from 'lucide-react';

const App: React.FC = () => {
  const location = useLocation();

  const getLinkClass = (path: string) => {
    const baseClass = 'flex items-center px-4 py-3 font-semibold rounded-lg transition-colors';
    return location.pathname === path
      ? `${baseClass} bg-blue-500 text-white`
      : `${baseClass} text-slate-300 hover:bg-slate-700`;
  };

  if (location.pathname === '/') {
    return <Home />;
  }

  return (
    <div className="flex min-h-screen bg-slate-900 font-sans">
      <nav className="w-72 bg-slate-800 border-r border-slate-700 p-6 flex flex-col">
        <div className="flex items-center gap-3 mb-12">
          <Rocket className="h-8 w-8 text-blue-500" />
          <span className="text-2xl font-bold text-slate-100">InvestaSim</span>
        </div>
        <ul className="space-y-3">
           <li>
            <NavLink to="/" className={getLinkClass('/')}>
              <HomeIcon className="mr-4 h-5 w-5" />
              Início
            </NavLink>
          </li>
          <li>
            <NavLink to="/renda-fixa" className={getLinkClass('/renda-fixa')}>
              <Coins className="mr-4 h-5 w-5" />
              Renda Fixa
            </NavLink>
          </li>
          <li>
            <NavLink to="/acoes" className={getLinkClass('/acoes')}>
              <LineChart className="mr-4 h-5 w-5" />
              Mercado de Ações
            </NavLink>
          </li>
          <li>
            <NavLink to="/academia-ia" className={getLinkClass('/academia-ia')}>
              <BrainCircuit className="mr-4 h-5 w-5" />
              Academia IA
            </NavLink>
          </li>
          <li>
            <NavLink to="/perfil" className={getLinkClass('/perfil')}>
              <User className="mr-4 h-5 w-5" />
              Meu Perfil
            </NavLink>
          </li>
        </ul>
        <div className="mt-auto text-center text-slate-500 text-xs">
          <p>Seu Playground Financeiro</p>
          <p>&copy; 2024</p>
        </div>
      </nav>

      <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
        <Routes>
          <Route path="/renda-fixa" element={<FixedIncomeSimulator />} />
          <Route path="/acoes" element={<StockMarketSimulator />} />
          <Route path="/academia-ia" element={<AIAcademy />} />
          <Route path="/perfil" element={<Profile />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;