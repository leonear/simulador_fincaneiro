import React from 'react';
import { Link } from 'react-router-dom';
import { Coins, LineChart, ChevronRight } from 'lucide-react';

const Home: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-4 sm:p-8 font-sans">
            <header className="text-center mb-10 animate-fade-in">
                <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-100 mb-2">
                    Bem-vindo ao <span className="text-blue-500">InvestaSim</span>
                </h1>
                <p className="text-lg text-slate-300">
                    Seu playground para aprender a investir sem riscos.
                </p>
            </header>

            <main className="w-full max-w-lg">
                <div className="bg-slate-800 rounded-2xl shadow-sm">
                    <div className="divide-y divide-slate-700">
                        <HomeLink
                            to="/renda-fixa"
                            icon={Coins}
                            iconColor="text-blue-400"
                            bgColor="bg-blue-900/50"
                            title="Simulador de Renda Fixa"
                            subtitle="Aprenda sobre CDB, Tesouro e juros compostos."
                        />
                        <HomeLink
                            to="/acoes"
                            icon={LineChart}
                            iconColor="text-green-400"
                            bgColor="bg-green-900/50"
                            title="Simulador de Ações"
                            subtitle="Explore o mundo da bolsa de valores e dividendos."
                        />
                    </div>
                </div>
            </main>

            <footer className="mt-12 text-center text-slate-400">
                <p>Escolha um simulador para começar sua jornada! 🚀</p>
            </footer>
        </div>
    );
};

interface HomeLinkProps {
    to: string;
    icon: React.ElementType;
    iconColor: string;
    bgColor: string;
    title: string;
    subtitle: string;
}

const HomeLink: React.FC<HomeLinkProps> = ({ to, icon: Icon, iconColor, bgColor, title, subtitle }) => (
    <Link to={to} className="group first:rounded-t-2xl last:rounded-b-2xl">
        <div className="flex items-center p-4 space-x-4 hover:bg-slate-700/50 transition-colors duration-200">
            <div className={`p-3 rounded-lg ${bgColor}`}>
                <Icon className={`h-6 w-6 ${iconColor}`} />
            </div>
            <div className="flex-grow">
                <h2 className="font-semibold text-slate-200">{title}</h2>
                <p className="text-sm text-slate-400">{subtitle}</p>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-500 group-hover:text-slate-300 transition-colors" />
        </div>
    </Link>
)

export default Home;