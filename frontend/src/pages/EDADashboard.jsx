import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart as RechartsBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ScatterChart, 
  Scatter, 
  Cell,
  Line,
  ComposedChart
} from 'recharts';
import { BarChart2, TrendingUp, AlertTriangle, HelpCircle, Layers, Grid } from 'lucide-react';

const EDADashboard = () => {
  const [edaData, setEdaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEDA = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get('/api/analytics/eda');
      setEdaData(response.data);
    } catch (err) {
      console.error(err);
      setError('Exploratory Data Analysis dataset is not initialized. Please ensure train.csv is available.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEDA();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !edaData) {
    return (
      <div className="glass-card rounded-3xl p-8 border border-white/10 text-center space-y-4 max-w-xl mx-auto mt-12 text-gray-400">
        <div className="h-16 w-16 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle size={28} />
        </div>
        <h4 className="font-bold text-gray-800 dark:text-slate-200">Dataset Loading Error</h4>
        <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
          {error || 'Make sure the Ames Housing train.csv dataset is successfully downloaded in the backend.'}
        </p>
      </div>
    );
  }

  // Prepares the Quality range data for Recharts (min/max floating bar chart)
  const qualityBoxData = edaData.box_quality_price.map(item => ({
    name: `Qual ${item.quality}`,
    range: [Math.round(item.min / 1000), Math.round(item.max / 1000)], // in thousands
    median: Math.round(item.median / 1000),
    min: Math.round(item.min / 1000),
    max: Math.round(item.max / 1000)
  }));

  // Filters top correlations for visual display (keep only SalePrice links, filter out self correlation)
  const priceCorrelations = edaData.correlation_matrix
    .filter(item => item.x === 'SalePrice' && item.y !== 'SalePrice')
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white">
          Exploratory Data Analysis
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Visualizations mapping the relationship between property attributes and selling prices in Ames, Iowa.
        </p>
      </div>

      {/* Raw stats dashboard */}
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-28">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Median House Price</p>
          <h3 className="text-2xl font-black text-teal-600 dark:text-teal-400 leading-none">
            ${Math.round(edaData.stats.median_price).toLocaleString()}
          </h3>
        </div>
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-28">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Average Size</p>
          <h3 className="text-2xl font-black text-gray-800 dark:text-white leading-none">
            {Math.round(edaData.stats.avg_size_sqft).toLocaleString()} sqft
          </h3>
        </div>
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-28">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Max Property Value</p>
          <h3 className="text-2xl font-black text-gray-800 dark:text-white leading-none">
            ${Math.round(edaData.stats.max_price).toLocaleString()}
          </h3>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1: Price Distribution */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-1">
            <Layers size={16} className="text-teal-500" /> Price Distribution Histogram
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={edaData.price_distribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="bin_range" stroke="#9CA3AF" fontSize={8} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Size vs Price Scatter */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-1">
            <TrendingUp size={16} className="text-teal-500" /> Above Grade Living Area vs Sale Price
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" dataKey="area" name="Living Area" unit=" sqft" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <YAxis type="number" dataKey="price" name="Price" unit=" $" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Scatter name="Houses" data={edaData.scatter_area_price} fill="#0D9488">
                  {edaData.scatter_area_price.map((entry, index) => {
                    // Color grade dots based on Overall Quality rating
                    let color = '#14b8a6'; // quality 6-7
                    if (entry.quality >= 8) color = '#10b981'; // green for high qual
                    if (entry.quality <= 4) color = '#f43f5e'; // red for low qual
                    return <Cell key={`cell-${index}`} fill={color} opacity={0.7} />;
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Quality vs Price range floating bars */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-1">
            <Grid size={16} className="text-teal-500" /> Selling Price Ranges per Quality Grade
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={qualityBoxData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <Tooltip 
                  formatter={(value, name, props) => [`$${value}k`, name]}
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                {/* Floating range bar from Min to Max price */}
                <Bar dataKey="range" fill="#3B82F6" opacity={0.3} radius={[4, 4, 4, 4]} />
                {/* Median Price Line */}
                <Line type="monotone" dataKey="median" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Top Correlations with SalePrice */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-1">
            <TrendingUp size={16} className="text-teal-500" /> Top Feature Correlations (r)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart 
                data={priceCorrelations} 
                layout="vertical"
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" domain={[0, 1]} stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <YAxis dataKey="y" type="category" stroke="#9CA3AF" fontSize={9} tickLine={false} width={100} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Bar dataKey="value" fill="#0D9488" radius={[0, 4, 4, 0]} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EDADashboard;
