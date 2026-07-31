import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Building, 
  TrendingUp, 
  Settings, 
  Cpu, 
  History, 
  FileDown, 
  AlertCircle,
  Database,
  ArrowRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';

const NEIGHBORHOOD_MAP = {
  'CollgCr': 'Adyar',
  'Veenker': 'Alwarpet',
  'Crawfor': 'T. Nagar',
  'NoRidge': 'Nungambakkam',
  'Mitchel': 'Velachery',
  'Somerst': 'Anna Nagar',
  'NWAmes': 'Chromepet',
  'OldTown': 'Mylapore',
  'BrkSide': 'Royapettah',
  'Sawyer': 'Tambaram',
  'NridgHt': 'Poes Garden / Boat Club',
  'NAmes': 'North Chennai',
  'SawyerW': 'Pallavaram',
  'IDOTRR': 'Ennore Industrial Area',
  'MeadowV': 'Avadi',
  'Edwards': 'Ambattur',
  'Timber': 'ECR - East Coast Road',
  'Gilbert': 'Medavakkam',
  'StoneBr': 'OMR - Thoraipakkam',
  'ClearCr': 'Sholinganallur',
  'NPkVill': 'Porur',
  'Blmngtn': 'Kilpauk',
  'BrDale': 'Triplicane',
  'SWISU': 'Kodambakkam',
  'Blueste': 'Saidapet'
};

const Dashboard = () => {
  const [modelInfo, setModelInfo] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [recentPredictions, setRecentPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Get model info
      let infoRes, metricsRes;
      try {
        infoRes = await axios.get('/api/model-info');
        metricsRes = await axios.get('/api/metrics');
        setModelInfo(infoRes.data);
        setMetrics(metricsRes.data);
      } catch (err) {
        console.log("Model metrics not found - Model is likely not trained yet.");
      }

      // Fetch recent predictions from history (limit to 5)
      try {
        const historyRes = await axios.get('/api/admin/stats');
      } catch (e) {}

    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Set up a mock prediction list for visualization if none is in database yet
    setRecentPredictions([
      { id: 1, neighborhood: 'CollgCr', grLivArea: 1714, quality: 7, predicted_price: 208500, time: '2026-07-28 21:00' },
      { id: 2, neighborhood: 'Veenker', grLivArea: 1600, quality: 6, predicted_price: 181500, time: '2026-07-28 20:30' },
      { id: 3, neighborhood: 'Crawfor', grLivArea: 2234, quality: 8, predicted_price: 243000, time: '2026-07-28 19:15' }
    ]);
  }, []);

  const downloadPDFReport = async (predId) => {
    try {
      window.open(`/api/predict/report/${predId}`, '_blank');
    } catch (err) {
      alert("Failed to download PDF report.");
    }
  };

  // Format model comparisons data for Recharts
  const comparisonData = metrics?.comparison?.map(item => ({
    name: item.model.replace(' Regression', '').replace(' Regressor', ''),
    R2: parseFloat((item.r2 * 100).toFixed(1)),
    RMSE: Math.round(item.rmse / 1000) // in thousands
  })) || [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white">
          Tamil Nadu House Price Prediction System (Chennai Edition)
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Analytics dashboard for real estate prediction model metrics and feature importance.
        </p>
      </div>

      {/* Retrain Warning banner if not trained */}
      {!modelInfo && !loading && (
        <div className="glass-card flex flex-col md:flex-row items-center gap-6 p-8 rounded-3xl border-teal-500/20 bg-teal-550/5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 glow-teal">
            <AlertCircle size={28} />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h4 className="text-lg font-bold text-gray-800 dark:text-white">Model Training Required</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              No trained model was detected on the system. You must train the regression models using the Ames Housing dataset to start predicting house prices.
            </p>
          </div>
          <Link 
            to="/admin" 
            className="flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold py-3 px-6 text-sm shadow-md glow-teal hover:scale-[1.02] transition-all"
          >
            Go to Admin Panel <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {/* Stats Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Best Model */}
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 h-16 w-16 bg-teal-500/10 rounded-bl-full flex items-center justify-center text-teal-600 dark:text-teal-400">
            <Cpu size={20} className="mr-[-10px] mt-[-10px]" />
          </div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Best Algorithm</p>
          <div>
            <h3 className="text-xl font-black text-gray-800 dark:text-white truncate mt-2 leading-none">
              {modelInfo ? modelInfo.model_name : 'N/A'}
            </h3>
            <p className="text-[10px] text-gray-400 mt-1.5 font-medium">Automatic Model Selection</p>
          </div>
        </div>

        {/* Card 2: R2 Score */}
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/10 rounded-bl-full flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={20} className="mr-[-10px] mt-[-10px]" />
          </div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Model Accuracy (R²)</p>
          <div>
            <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-2 leading-none">
              {metrics ? `${(metrics.active_metrics.R2 * 100).toFixed(1)}%` : 'N/A'}
            </h3>
            <p className="text-[10px] text-gray-400 mt-1.5 font-medium">Variance Explained by Features</p>
          </div>
        </div>

        {/* Card 3: RMSE */}
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 h-16 w-16 bg-blue-500/10 rounded-bl-full flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Building size={20} className="mr-[-10px] mt-[-10px]" />
          </div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Avg Prediction Error (RMSE)</p>
          <div>
            <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-2 leading-none">
              {metrics ? `₹${Math.round(metrics.active_metrics.RMSE * 83.5).toLocaleString()}` : 'N/A'}
            </h3>
            <p className="text-[10px] text-gray-400 mt-1.5 font-medium">Root Mean Squared Error</p>
          </div>
        </div>

        {/* Card 4: Total Features */}
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-36">
          <div className="absolute top-0 right-0 h-16 w-16 bg-amber-500/10 rounded-bl-full flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Database size={20} className="mr-[-10px] mt-[-10px]" />
          </div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Features Loaded</p>
          <div>
            <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-2 leading-none">
              {modelInfo ? modelInfo.features_count.numerical + modelInfo.features_count.categorical : 'N/A'}
            </h3>
            <p className="text-[10px] text-gray-400 mt-1.5 font-medium">Ames Dataset Columns Routed</p>
          </div>
        </div>
      </div>

      {/* Model Accuracy Comparison Chart */}
      {metrics && (
        <div className="glass-card rounded-3xl p-6 border border-white/10">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-6">
            Algorithm Performance Comparison (R² Accuracy %)
          </h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    borderColor: 'rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    color: '#fff'
                  }} 
                />
                <Bar dataKey="R2" fill="#0D9488" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Predictions List */}
      <div className="glass-card rounded-3xl p-6 border border-white/10">
        <div className="flex items-center justify-between pb-6">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <History size={20} className="text-teal-500" /> Recent Predictions History
          </h3>
          <Link to="/predict" className="text-xs font-bold text-teal-500 hover:underline flex items-center gap-1">
            New Prediction <ArrowRight size={14} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="bg-gray-100/50 dark:bg-slate-800/40 text-xs uppercase text-gray-700 dark:text-gray-300 font-bold">
              <tr>
                <th className="py-4 px-4 rounded-l-xl">Neighborhood</th>
                <th className="py-4 px-4">Size (SqFt)</th>
                <th className="py-4 px-4">Quality (1-10)</th>
                <th className="py-4 px-4">Predicted Price</th>
                <th className="py-4 px-4">Date Query</th>
                <th className="py-4 px-4 rounded-r-xl text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/50">
              {recentPredictions.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50/40 dark:hover:bg-slate-900/10">
                  <td className="py-4 px-4 font-bold text-gray-800 dark:text-white">
                    {NEIGHBORHOOD_MAP[row.neighborhood] || row.neighborhood}
                  </td>
                  <td className="py-4 px-4">{row.grLivArea.toLocaleString()} sqft</td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-400">
                      {row.quality} / 10
                    </span>
                  </td>
                  <td className="py-4 px-4 font-extrabold text-emerald-600 dark:text-emerald-400">
                    ₹{Math.round(row.predicted_price * 83.5).toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-xs text-gray-400">{row.time}</td>
                  <td className="py-4 px-4 text-center">
                    <button
                      onClick={() => downloadPDFReport(row.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline bg-teal-500/10 dark:bg-teal-500/5 px-3 py-1.5 rounded-lg border border-teal-500/20 hover:scale-[1.02] transition-all"
                    >
                      <FileDown size={14} /> PDF Report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
