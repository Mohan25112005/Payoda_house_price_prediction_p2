import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { 
  Home, 
  ChevronRight, 
  HelpCircle, 
  FileDown, 
  Cpu, 
  TrendingUp,
  Sparkles,
  Info
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const NEIGHBORHOODS = [
  { value: 'CollgCr', label: 'Adyar' },
  { value: 'Veenker', label: 'Alwarpet' },
  { value: 'Crawfor', label: 'T. Nagar' },
  { value: 'NoRidge', label: 'Nungambakkam' },
  { value: 'Mitchel', label: 'Velachery' },
  { value: 'Somerst', label: 'Anna Nagar' },
  { value: 'NWAmes', label: 'Chromepet' },
  { value: 'OldTown', label: 'Mylapore' },
  { value: 'BrkSide', label: 'Royapettah' },
  { value: 'Sawyer', label: 'Tambaram' },
  { value: 'NridgHt', label: 'Poes Garden / Boat Club' },
  { value: 'NAmes', label: 'North Chennai' },
  { value: 'SawyerW', label: 'Pallavaram' },
  { value: 'IDOTRR', label: 'Ennore Industrial Area' },
  { value: 'MeadowV', label: 'Avadi' },
  { value: 'Edwards', label: 'Ambattur' },
  { value: 'Timber', label: 'ECR - East Coast Road' },
  { value: 'Gilbert', label: 'Medavakkam' },
  { value: 'StoneBr', label: 'OMR - Thoraipakkam' },
  { value: 'ClearCr', label: 'Sholinganallur' },
  { value: 'NPkVill', label: 'Porur' },
  { value: 'Blmngtn', label: 'Kilpauk' },
  { value: 'BrDale', label: 'Triplicane' },
  { value: 'SWISU', label: 'Kodambakkam' },
  { value: 'Blueste', label: 'Saidapet' }
];

const Prediction = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  
  const [predictionResult, setPredictionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('general');

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    setPredictionResult(null);

    // Cast string forms inputs to proper numerical types
    const payload = {};
    for (const key in data) {
      const val = data[key];
      // Convert numeric fields
      if (!isNaN(val) && val !== '' && key !== 'Neighborhood') {
        payload[key] = val.includes('.') ? parseFloat(val) : parseInt(val);
      } else {
        payload[key] = val;
      }
    }

    try {
      // Send token optionally
      const storedToken = localStorage.getItem('house_pred_token');
      const headers = storedToken ? { Authorization: `Bearer ${storedToken}` } : {};
      
      const response = await axios.post('/api/predict', payload, { headers });
      setPredictionResult(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to complete prediction. Check connection.');
    } finally {
      setLoading(false);
    }
  };

  // Prepares the SHAP Contributions data for rendering a Waterfall chart in Recharts
  const getWaterfallData = () => {
    if (!predictionResult) return [];

    const USD_TO_INR = 83.5;
    let current = predictionResult.base_value * USD_TO_INR;
    const waterfall = [];

    // Base value node
    waterfall.push({
      name: 'Baseline Price',
      value: Math.round(current),
      display: `₹${Math.round(current).toLocaleString()}`,
      range: [0, Math.round(current)],
      isBase: true
    });

    // Feature contributions nodes
    const topContribs = predictionResult.contributions.slice(0, 5);
    let restSum = 0;
    predictionResult.contributions.slice(5).forEach(c => {
      restSum += c.contribution * USD_TO_INR;
    });

    topContribs.forEach(c => {
      const start = current;
      const convertedContrib = c.contribution * USD_TO_INR;
      current += convertedContrib;
      waterfall.push({
        name: c.feature,
        value: Math.round(convertedContrib),
        display: `${convertedContrib >= 0 ? '+' : ''}₹${(Math.round(convertedContrib)).toLocaleString()}`,
        range: [Math.round(start), Math.round(current)],
        isPositive: convertedContrib >= 0
      });
    });

    if (restSum !== 0) {
      const start = current;
      current += restSum;
      waterfall.push({
        name: 'Other Features',
        value: Math.round(restSum),
        display: `${restSum >= 0 ? '+' : ''}₹${(Math.round(restSum)).toLocaleString()}`,
        range: [Math.round(start), Math.round(current)],
        isPositive: restSum >= 0
      });
    }

    // Final predicted price node
    const finalPrice = predictionResult.predicted_price * USD_TO_INR;
    waterfall.push({
      name: 'Predicted Valuation',
      value: Math.round(finalPrice),
      display: `₹${Math.round(finalPrice).toLocaleString()}`,
      range: [0, Math.round(finalPrice)],
      isFinal: true
    });

    return waterfall;
  };

  const waterfallData = getWaterfallData();

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Inputs Form wizard (Left Panel - spans 7 cols) */}
      <div className="glass-card rounded-3xl p-6 border border-white/10 lg:col-span-7">
        <h3 className="text-xl font-extrabold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
          <Home size={22} className="text-teal-500" /> House Specifications Wizard
        </h3>

        {/* Tab Selection Header */}
        <div className="flex gap-2 border-b border-gray-200 dark:border-slate-800 pb-4 mb-6 overflow-x-auto">
          {[
            { id: 'general', label: 'General Info' },
            { id: 'structure', label: 'Structure' },
            { id: 'interior', label: 'Interior' },
            { id: 'garage', label: 'Garage' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all duration-200 shrink-0
                ${activeTab === tab.id 
                  ? 'bg-teal-500 text-white shadow-sm glow-teal' 
                  : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-slate-800'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Form Elements */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Tab 1: General Info */}
          {activeTab === 'general' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Neighborhood</label>
                <select 
                  {...register('Neighborhood')} 
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  {NEIGHBORHOODS.map(n => (
                    <option key={n.value} value={n.value}>{n.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Building Type</label>
                <select 
                  {...register('BldgType')} 
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  <option value="1Fam">Single-Family Detached</option>
                  <option value="2fmCon">Two-Family Conversion</option>
                  <option value="Duplex">Duplex</option>
                  <option value="TwnhsE">Townhouse End Unit</option>
                  <option value="Twnhs">Townhouse Inside Unit</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Lot Size (SqFt)</label>
                <input 
                  type="number" 
                  defaultValue={9600}
                  {...register('LotArea', { required: true, min: 500 })}
                  className="glass-input w-full rounded-xl p-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">House Style</label>
                <select 
                  {...register('HouseStyle')} 
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  <option value="1Story">1-Story</option>
                  <option value="2Story">2-Story</option>
                  <option value="1.5Fin">1.5 Story Finished</option>
                  <option value="SFoyer">Split Foyer</option>
                  <option value="SLvl">Split Level</option>
                </select>
              </div>
            </div>
          )}

          {/* Tab 2: Structure */}
          {activeTab === 'structure' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Overall Quality (1-10)</label>
                <select 
                  {...register('OverallQual')} 
                  defaultValue={6}
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  {[...Array(10)].map((_, i) => (
                    <option key={i+1} value={i+1}>{i+1} - {i+1 === 10 ? 'Excellent' : i+1 === 1 ? 'Poor' : 'Rating'}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Overall Condition (1-10)</label>
                <select 
                  {...register('OverallCond')} 
                  defaultValue={5}
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  {[...Array(10)].map((_, i) => (
                    <option key={i+1} value={i+1}>{i+1}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Year Built</label>
                <input 
                  type="number" 
                  defaultValue={1995}
                  {...register('YearBuilt', { required: true, min: 1800, max: 2010 })}
                  className="glass-input w-full rounded-xl p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* Tab 3: Interior & Utilities */}
          {activeTab === 'interior' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Above Ground Living Area (SqFt)</label>
                <input 
                  type="number" 
                  defaultValue={1600}
                  {...register('GrLivArea', { required: true, min: 100 })}
                  className="glass-input w-full rounded-xl p-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Total Basement Area (SqFt)</label>
                <input 
                  type="number" 
                  defaultValue={950}
                  {...register('TotalBsmtSF', { required: true, min: 0 })}
                  className="glass-input w-full rounded-xl p-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Full Bathrooms</label>
                <select 
                  {...register('FullBath')} 
                  defaultValue={2}
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Bedrooms</label>
                <input 
                  type="number" 
                  defaultValue={3}
                  {...register('BedroomAbvGr', { required: true, min: 0 })}
                  className="glass-input w-full rounded-xl p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* Tab 4: Garage & Extra */}
          {activeTab === 'garage' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Garage Car Capacity</label>
                <select 
                  {...register('GarageCars')} 
                  defaultValue={2}
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  <option value="0">No Garage</option>
                  <option value="1">1 Car</option>
                  <option value="2">2 Cars</option>
                  <option value="3">3 Cars</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-600 dark:text-gray-400">Central A/C</label>
                <select 
                  {...register('CentralAir')} 
                  className="glass-input w-full rounded-xl p-3 text-sm dark:bg-slate-900"
                >
                  <option value="Y">Yes</option>
                  <option value="N">No</option>
                </select>
              </div>
            </div>
          )}

          {/* Action buttons footer */}
          <div className="flex gap-4 pt-4 border-t border-gray-100 dark:border-slate-800/80">
            {activeTab !== 'general' && (
              <button
                type="button"
                onClick={() => {
                  const tabs = ['general', 'structure', 'interior', 'garage'];
                  const prevIdx = tabs.indexOf(activeTab) - 1;
                  setActiveTab(tabs[prevIdx]);
                }}
                className="rounded-xl border border-gray-300 dark:border-slate-700 py-3 px-6 text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                Previous Step
              </button>
            )}

            {activeTab !== 'garage' ? (
              <button
                type="button"
                onClick={() => {
                  const tabs = ['general', 'structure', 'interior', 'garage'];
                  const nextIdx = tabs.indexOf(activeTab) + 1;
                  setActiveTab(tabs[nextIdx]);
                }}
                className="flex-1 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold py-3 px-6 text-sm flex items-center justify-center gap-1 shadow-md glow-teal"
              >
                Next Step <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold py-3 px-6 text-sm flex items-center justify-center gap-1 shadow-md glow-teal disabled:opacity-50"
              >
                {loading ? 'Running Estimator...' : 'Predict Selling Price'}
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="mt-6 rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-500 flex items-center gap-2">
            <Info size={16} />
            <p>{error}</p>
          </div>
        )}
      </div>

      {/* Prediction Output Results (Right Panel - spans 5 cols) */}
      <div className="lg:col-span-5 space-y-6">
        {predictionResult ? (
          <>
            {/* Glossy Prediction Price Header */}
            <div className="glass-card rounded-3xl p-8 border border-white/10 bg-gradient-to-tr from-teal-500/10 to-emerald-500/5 relative overflow-hidden flex flex-col justify-between h-56">
              <div className="absolute top-0 right-0 h-24 w-24 bg-teal-500/10 rounded-bl-full flex items-center justify-center text-teal-600 dark:text-teal-400">
                <Sparkles size={28} className="mr-[-20px] mt-[-20px] animate-pulse" />
              </div>
              <div>
                <span className="text-xs uppercase font-extrabold tracking-widest text-teal-600 dark:text-teal-400">
                  Estimated Valuation
                </span>
                <h2 className="text-4xl font-black text-gray-900 dark:text-white mt-2 leading-none">
                  ₹{Math.round(predictionResult.predicted_price * 83.5).toLocaleString()}
                </h2>
              </div>
              
              <div className="border-t border-gray-200 dark:border-slate-800/80 pt-4 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                <div>
                  <p>Latency: <strong>{Math.round(predictionResult.prediction_time_ms)}ms</strong></p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Algorithm: {predictionResult.method}</p>
                </div>
                
                {/* PDF Report trigger link */}
                <button
                  onClick={() => window.open('/api/predict/report/last', '_blank')} // We will let the API handle the download
                  className="flex items-center gap-1 font-bold text-teal-600 dark:text-teal-400 hover:underline bg-teal-500/15 dark:bg-teal-500/10 px-3.5 py-2 rounded-xl border border-teal-500/20 hover:scale-[1.02] transition-all"
                >
                  <FileDown size={14} /> PDF Report
                </button>
              </div>
            </div>

            {/* Local SHAP Contributions waterfall bar plot */}
            <div className="glass-card rounded-3xl p-6 border border-white/10">
              <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-1.5">
                <Cpu size={16} className="text-teal-500" /> Explanation (SHAP Waterfall)
              </h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={waterfallData} 
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" domain={['dataMin - 10000', 'dataMax + 10000']} stroke="#9CA3AF" fontSize={10} hide />
                    <YAxis dataKey="name" type="category" stroke="#9CA3AF" fontSize={9} tickLine={false} width={110} />
                    <Tooltip 
                      formatter={(value, name, props) => [props.payload.display, 'Valuation Impact']}
                      contentStyle={{ 
                        backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                        borderColor: 'rgba(255,255,255,0.1)', 
                        borderRadius: '12px',
                        color: '#fff'
                      }} 
                    />
                    <Bar dataKey="range" radius={[4, 4, 4, 4]}>
                      {waterfallData.map((entry, index) => {
                        let color = '#94A3B8'; // gray for base/final
                        if (entry.isPositive) color = '#10B981'; // green for positive impact
                        if (entry.isPositive === false) color = '#EF4444'; // red for negative impact
                        if (entry.isBase || entry.isFinal) color = '#0D9488'; // teal
                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              {/* Detailed contributors list */}
              <div className="mt-4 space-y-2.5">
                {predictionResult.contributions.slice(0, 3).map((contrib, i) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="text-gray-500 dark:text-gray-400">
                      {contrib.feature} ({contrib.raw_value})
                    </span>
                    <span className={`font-bold ${contrib.contribution >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                      {contrib.contribution >= 0 ? '+' : ''}₹{Math.round(contrib.contribution * 83.5).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="glass-card rounded-3xl p-8 border border-white/10 flex flex-col items-center justify-center text-center h-96 text-gray-400">
            <div className="h-16 w-16 bg-gray-100 dark:bg-slate-800/40 rounded-2xl flex items-center justify-center text-gray-500 mb-4">
              <Cpu size={28} />
            </div>
            <h4 className="font-bold text-gray-700 dark:text-slate-300">Awaiting Specifications</h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs mt-2">
              Fill out the house parameters on the left and click "Predict Selling Price" to see the machine learning valuation output.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Prediction;
