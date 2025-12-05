import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { SimulationResult } from '../types';

interface InvestmentChartProps {
  data: SimulationResult[];
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/80 backdrop-blur-sm p-4 border border-slate-700 rounded-lg shadow-lg">
        <p className="font-bold text-slate-100">{`Ano: ${label}`}</p>
        <p className="text-blue-400">{`Valor Bruto: ${formatCurrency(payload[0].value)}`}</p>
        <p className="text-teal-400">{`Valor Líquido: ${formatCurrency(payload[1].value)}`}</p>
        <p className="text-green-400">{`Total Investido: ${formatCurrency(payload[2].value)}`}</p>
      </div>
    );
  }
  return null;
};

const InvestmentChart: React.FC<InvestmentChartProps> = ({ data }) => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis dataKey="year" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} label={{ value: 'Anos', position: 'insideBottom', offset: -5, fill: '#94a3b8' }} />
        <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} width={100} tick={{ fill: '#94a3b8' }} />
        <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#475569', strokeWidth: 1 }}/>
        <Legend wrapperStyle={{color: '#cbd5e1'}} />
        <Line type="monotone" dataKey="grossAmount" name="Valor Bruto" stroke="#60a5fa" strokeWidth={2} dot={{ r: 4, fill: '#60a5fa' }} activeDot={{ r: 8 }} />
        <Line type="monotone" dataKey="netAmount" name="Valor Líquido" stroke="#5eead4" strokeWidth={2} dot={{ r: 4, fill: '#5eead4' }} />
        <Line type="monotone" dataKey="totalInvested" name="Total Investido" stroke="#4ade80" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, fill: '#4ade80' }} />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default InvestmentChart;