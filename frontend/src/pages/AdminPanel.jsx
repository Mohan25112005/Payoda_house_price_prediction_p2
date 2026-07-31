import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  ShieldAlert, 
  RefreshCw, 
  Upload, 
  Terminal, 
  Users, 
  Activity,
  CheckCircle,
  AlertCircle,
  Play,
  FileSpreadsheet
} from 'lucide-react';

const AdminPanel = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [retrainMsg, setRetrainMsg] = useState('');
  
  // Custom dataset upload state
  const [datasetFile, setDatasetFile] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  const consoleEndRef = useRef(null);

  const fetchAdminStats = async () => {
    try {
      setLoadingStats(true);
      const statsRes = await axios.get('/api/admin/stats');
      const usersRes = await axios.get('/api/admin/users');
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error("Failed to load admin stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await axios.get('/api/admin/logs?limit=50');
      // Logs arrive desc sorted. Reverse to show chronologically in terminal
      setLogs(response.data.reverse());
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    }
  };

  useEffect(() => {
    fetchAdminStats();
    fetchLogs();

    // Set up polling logs every 4 seconds to follow background training
    const interval = setInterval(() => {
      fetchLogs();
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Auto scroll terminal logs
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainMsg('');
    try {
      const response = await axios.post('/api/train');
      setRetrainMsg(response.data.message || 'Model retraining started in the background.');
      fetchLogs(); // refresh logs
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.detail || 'Failed to start retraining.');
      setRetraining(false);
    }
  };

  const handleDatasetChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setDatasetFile(e.target.files[0]);
      setUploadSuccess(false);
      setUploadError('');
    }
  };

  const handleDatasetUpload = async (e) => {
    e.preventDefault();
    if (!datasetFile) return;

    setUploading(true);
    setUploadSuccess(false);
    setUploadError('');

    const formData = new FormData();
    formData.append('file', datasetFile);

    try {
      await axios.post('/api/admin/upload-dataset', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadSuccess(true);
      setDatasetFile(null);
      fetchAdminStats();
      fetchLogs();
    } catch (err) {
      console.error(err);
      setUploadError(err.response?.data?.detail || 'Dataset upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldAlert className="text-rose-500" /> Admin Control Center
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Monitor training jobs, upload source datasets, manage system access, and view application logs.
        </p>
      </div>

      {/* Admin stats */}
      {stats && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-card rounded-2xl p-6 h-28 flex flex-col justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Predictions</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white">{stats.total_predictions} queries</h3>
          </div>
          <div className="glass-card rounded-2xl p-6 h-28 flex flex-col justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Registered Users</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white">{stats.total_users} accounts</h3>
          </div>
          <div className="glass-card rounded-2xl p-6 h-28 flex flex-col justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Active Regressor</p>
            <h3 className="text-lg font-black text-teal-600 dark:text-teal-400 truncate">{stats.active_model}</h3>
          </div>
          <div className="glass-card rounded-2xl p-6 h-28 flex flex-col justify-between">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Active Model RMSE</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white">
              {stats.model_rmse > 0 ? `₹${Math.round(stats.model_rmse * 83.5).toLocaleString()}` : 'N/A'}
            </h3>
          </div>
        </div>
      )}

      {/* Retrain Trigger & Upload */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Actions panel */}
        <div className="glass-card lg:col-span-5 rounded-3xl p-6 border border-white/10 space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4">
              <Activity size={20} className="text-teal-500" /> Pipeline Automation
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Triggers the comparative machine learning training run on the loaded dataset. The trainer compares OLS, Ridge, Random Forest, XGBoost, and Stacking ensembles, saving the most accurate pipeline.
            </p>
          </div>

          {retrainMsg && (
            <div className="rounded-xl bg-teal-500/10 dark:bg-teal-500/5 border border-teal-500/20 p-4 text-xs text-teal-700 dark:text-teal-400 flex items-start gap-2">
              <CheckCircle size={16} className="shrink-0 mt-0.5" />
              <p>{retrainMsg}</p>
            </div>
          )}

          <button
            onClick={handleRetrain}
            disabled={retraining}
            className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold py-3.5 px-6 text-sm flex items-center justify-center gap-1.5 shadow-md glow-teal disabled:opacity-50 transition-all active:scale-[0.99]"
          >
            <Play size={16} /> Run Complete ML Trainer
          </button>
        </div>

        {/* Dataset Upload panel */}
        <div className="glass-card lg:col-span-7 rounded-3xl p-6 border border-white/10 space-y-6">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <FileSpreadsheet size={20} className="text-teal-500" /> Upload Source Dataset
          </h3>

          <form onSubmit={handleDatasetUpload} className="space-y-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Upload an updated <code className="bg-gray-150 dark:bg-slate-800 px-1 py-0.5 rounded">train.csv</code> training dataset file to override existing sales records.
            </p>

            <div className="flex gap-4 items-center">
              <input
                type="file"
                accept=".csv"
                id="admin-csv-upload"
                onChange={handleDatasetChange}
                className="hidden"
              />
              <label
                htmlFor="admin-csv-upload"
                className="rounded-xl border border-gray-300 dark:border-slate-800 hover:border-teal-500 py-3 px-6 text-sm font-bold text-gray-600 dark:text-gray-300 bg-transparent hover:bg-gray-50 dark:hover:bg-slate-800/40 cursor-pointer transition-all duration-200"
              >
                Browse Files
              </label>
              <span className="text-xs text-gray-400 truncate max-w-xs">
                {datasetFile ? datasetFile.name : 'No file selected'}
              </span>
            </div>

            {uploadSuccess && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle size={16} />
                <p>Dataset uploaded successfully. Ready for training.</p>
              </div>
            )}

            {uploadError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-500 flex items-center gap-2">
                <AlertCircle size={16} />
                <p>{uploadError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={!datasetFile || uploading}
              className="w-full rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold py-3.5 px-6 text-sm flex items-center justify-center gap-1.5 shadow-md glow-teal disabled:opacity-50"
            >
              <Upload size={16} /> Upload Training CSV
            </button>
          </form>
        </div>
      </div>

      {/* Real-time system logs terminal console */}
      <div className="glass-card rounded-3xl p-6 border border-white/10 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Terminal size={20} className="text-teal-500" /> Real-time System Logs Console
        </h3>
        
        {/* Terminal block */}
        <div className="bg-slate-950 font-mono text-xs text-slate-350 p-5 rounded-2xl h-64 overflow-y-auto space-y-1.5 border border-slate-900 shadow-inner select-text">
          {logs.map((log) => {
            let color = 'text-slate-400';
            if (log.level === 'WARNING') color = 'text-amber-450';
            if (log.level === 'ERROR') color = 'text-rose-500 font-semibold';
            return (
              <div key={log.id} className="flex gap-4">
                <span className="text-slate-600 shrink-0 select-none">[{log.timestamp}]</span>
                <span className={`${color} shrink-0 select-none`}>[{log.level}]</span>
                <span className="text-slate-200 break-all">{log.message}</span>
              </div>
            );
          })}
          <div ref={consoleEndRef} />
        </div>
      </div>

      {/* Registered users management table */}
      <div className="glass-card rounded-3xl p-6 border border-white/10">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 pb-6">
          <Users size={20} className="text-teal-500" /> Registered User Accounts
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="bg-gray-100/50 dark:bg-slate-800/40 text-xs uppercase text-gray-700 dark:text-gray-300 font-bold">
              <tr>
                <th className="py-4 px-4 rounded-l-xl">User ID</th>
                <th className="py-4 px-4">Username</th>
                <th className="py-4 px-4">Email</th>
                <th className="py-4 px-4">Role</th>
                <th className="py-4 px-4 rounded-r-xl">Joined Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50/40 dark:hover:bg-slate-900/10">
                  <td className="py-4 px-4 text-gray-400">#{u.id}</td>
                  <td className="py-4 px-4 font-bold text-gray-800 dark:text-white">{u.username}</td>
                  <td className="py-4 px-4">{u.email}</td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold
                      ${u.role === 'admin' 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400' 
                        : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400'
                      }
                    `}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-xs text-gray-400">
                    {new Date(u.created_at).toLocaleDateString()}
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

export default AdminPanel;
