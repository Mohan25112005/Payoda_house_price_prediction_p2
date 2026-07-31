import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  LineChart, 
  Cpu, 
  TrendingUp, 
  AlertCircle, 
  Activity, 
  Gauge, 
  Award,
  Zap
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ScatterChart, Scatter, Label } from 'recharts';

const ModelComparison = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get('/api/metrics');
      setMetrics(response.data);
    } catch (err) {
      console.error(err);
      setError('Model comparison metrics not available. The models may not be trained yet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="glass-card rounded-3xl p-8 border border-white/10 text-center space-y-4 max-w-xl mx-auto mt-12 text-gray-400">
        <div className="h-16 w-16 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle size={28} />
        </div>
        <h4 className="font-bold text-gray-800 dark:text-slate-200">No Model Metadata Detected</h4>
        <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
          You must run the training pipeline first from the Admin panel to train and compare the machine learning models.
        </p>
      </div>
    );
  }

  // Prepares R2 vs Speed scatter coordinates
  const speedAccuracyData = metrics.comparison.map(item => ({
    name: item.model.replace(' Regression', '').replace(' Regressor', ''),
    r2: parseFloat((item.r2 * 100).toFixed(1)),
    trainTime: parseFloat(item.train_time.toFixed(3)),
    rmse: Math.round(item.rmse)
  }));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white">
          Model Comparison Suite
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Detailed metrics comparison for 10+ regression algorithms evaluated on the Ames Housing validation dataset.
        </p>
      </div>

      {/* active best model panel summary */}
      <div className="grid gap-6 md:grid-cols-12">
        <div className="glass-card md:col-span-8 rounded-3xl p-6 border border-teal-500/20 bg-gradient-to-tr from-teal-500/5 to-emerald-500/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-2xl flex items-center justify-center glow-teal">
              <Award size={28} />
            </div>
            <div>
              <span className="text-[10px] uppercase font-extrabold tracking-widest text-teal-500">
                Top Performing Algorithm
              </span>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 leading-none">
                {metrics.active_model_name}
              </h3>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex gap-8 border-t md:border-t-0 md:border-l border-gray-200 dark:border-slate-800/80 pt-4 md:pt-0 md:pl-8 shrink-0 w-full md:w-auto justify-around">
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase">Validation R²</p>
              <h4 className="text-xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                {(metrics.active_metrics.R2 * 100).toFixed(2)}%
              </h4>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase">Validation RMSE</p>
              <h4 className="text-xl font-bold text-gray-800 dark:text-white mt-1">
                ₹{Math.round(metrics.active_metrics.RMSE * 83.5).toLocaleString()}
              </h4>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase">CV score (Mean)</p>
              <h4 className="text-xl font-bold text-gray-800 dark:text-white mt-1">
                ₹{Math.round(metrics.active_metrics.CV_RMSE_Mean * 83.5).toLocaleString()}
              </h4>
            </div>
          </div>
        </div>

        <div className="glass-card md:col-span-4 rounded-3xl p-6 border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-gray-400">
              Active Preprocessor
            </span>
            <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
              OPTIMIZED
            </span>
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-800 dark:text-white mt-2 flex items-center gap-1.5">
              <Zap size={16} className="text-teal-500" /> {metrics.scaler_used === 'robust' ? 'Robust Scaler' : 'Standard Scaler'}
            </h4>
            <p className="text-xs text-gray-400 mt-1 leading-normal">
              Feature scaling selected dynamically during model search to minimize regression variance.
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Tables Grid */}
      <div className="glass-card rounded-3xl p-6 border border-white/10 overflow-hidden">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
          <Activity size={20} className="text-teal-500" /> Model Performance Metrics
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="bg-gray-100/50 dark:bg-slate-800/40 text-xs uppercase text-gray-700 dark:text-gray-300 font-bold">
              <tr>
                <th className="py-4 px-4 rounded-l-xl">Model</th>
                <th className="py-4 px-4 text-center">MAE (₹)</th>
                <th className="py-4 px-4 text-center">RMSE (₹)</th>
                <th className="py-4 px-4 text-center">R² Score</th>
                <th className="py-4 px-4 text-center">RMSLE</th>
                <th className="py-4 px-4 text-center">CV Score (₹)</th>
                <th className="py-4 px-4 text-center">Train Time (s)</th>
                <th className="py-4 px-4 rounded-r-xl text-center">Predict Time (s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/50">
              {metrics.comparison.map((item) => {
                const isActive = item.model === metrics.active_model_name;
                return (
                  <tr 
                    key={item.model} 
                    className={`hover:bg-gray-50/40 dark:hover:bg-slate-900/10 
                      ${isActive ? 'bg-teal-500/5 border-l-4 border-teal-500 font-semibold' : ''}
                    `}
                  >
                    <td className="py-4 px-4 text-gray-800 dark:text-white">
                      {item.model}
                      {isActive && (
                        <span className="ml-2 text-[9px] uppercase font-extrabold bg-teal-500 text-white px-2 py-0.5 rounded-full shadow-sm glow-teal">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">₹{Math.round(item.mae * 83.5).toLocaleString()}</td>
                    <td className="py-4 px-4 text-center font-bold">₹{Math.round(item.rmse * 83.5).toLocaleString()}</td>
                    <td className="py-4 px-4 text-center text-emerald-600 dark:text-emerald-400">
                      {(item.r2 * 100).toFixed(2)}%
                    </td>
                    <td className="py-4 px-4 text-center">{item.rmsle.toFixed(4)}</td>
                    <td className="py-4 px-4 text-center font-bold text-teal-600 dark:text-teal-400">
                      ₹{Math.round(item.cv_rmse * 83.5).toLocaleString()}
                    </td>
                    <td className="py-4 px-4 text-center text-xs text-gray-400">{item.train_time.toFixed(4)}s</td>
                    <td className="py-4 px-4 text-center text-xs text-gray-400">{item.pred_time.toFixed(4)}s</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model accuracy vs speed Chart */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Chart 1: R2 Score comparison */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-6">
            Model Variance Explained (R²)
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={speedAccuracyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Bar dataKey="r2" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Training Speed Comparison */}
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-6">
            Training Computation Latency (Seconds)
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={speedAccuracyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={9} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Bar dataKey="trainTime" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelComparison;
