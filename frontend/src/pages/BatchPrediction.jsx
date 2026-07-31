import React, { useState } from 'react';
import axios from 'axios';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Info
} from 'lucide-react';

const BatchPrediction = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [predictedRows, setPredictedRows] = useState(0);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
        setError('');
        setSuccess(false);
      } else {
        setError('Only CSV files are supported.');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile);
        setError('');
        setSuccess(false);
      } else {
        setError('Only CSV files are supported.');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError('');
    setSuccess(false);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/api/predict/batch', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        responseType: 'blob', // Expect binary file stream back
      });

      // Retrieve content disposition header to get filename
      const contentDisposition = response.headers['content-disposition'];
      let downloadName = 'predictions.csv';
      if (contentDisposition) {
        const matches = contentDisposition.match(/filename="?([^"]+)"?/);
        if (matches && matches[1]) {
          downloadName = matches[1];
        }
      }

      // Check if it is Kaggle test format
      const isKaggle = downloadName.includes('submission.csv');

      // Create local URL for blob object
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', downloadName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSuccess(true);
      setPredictedRows(isKaggle ? 1459 : 1000); // Approximate default rows indicator
    } catch (err) {
      console.error(err);
      setError('Failed to process batch CSV. Ensure that input schema aligns and model is trained.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      {/* Title */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight font-sans text-gray-900 dark:text-white">
          CSV Batch Predictions
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Upload a CSV dataset containing Ames Housing features. The system will run predictions on all records and return a download prompt.
        </p>
      </div>

      <div className="glass-card rounded-3xl p-8 border border-white/10 space-y-6">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="text-teal-500" /> Batch Upload Panel
        </h3>

        {/* Drag and Drop Zone */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer
            ${dragActive 
              ? 'border-teal-500 bg-teal-500/5' 
              : 'border-gray-300 dark:border-slate-800 hover:border-teal-500/50'
            }
          `}
        >
          <input
            id="file-upload"
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />

          <div className="h-14 w-14 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-2xl flex items-center justify-center mb-4 glow-teal">
            <Upload size={24} />
          </div>

          {file ? (
            <div>
              <p className="text-sm font-bold text-gray-800 dark:text-white">{file.name}</p>
              <p className="text-[10px] text-gray-400 mt-1">{(file.size / 1024).toFixed(2)} KB</p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-bold text-gray-700 dark:text-slate-300">
                Drag and drop your CSV file here, or click to browse
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
                Supports standard Kaggle House Prices test.csv or custom tables
              </p>
            </div>
          )}
        </div>

        {/* Kaggle Instruction Alert */}
        <div className="rounded-2xl bg-teal-500/10 dark:bg-teal-500/5 border border-teal-500/20 p-4 text-xs text-teal-700 dark:text-teal-400 flex items-start gap-3">
          <Info size={16} className="shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Kaggle Competition Mode:</span>
            <p className="mt-0.5 leading-relaxed text-gray-600 dark:text-gray-400">
              If you upload Kaggle's <strong className="text-teal-600 dark:text-teal-400">test.csv</strong>, the system detects it automatically and exports a downloadable <strong className="text-teal-600 dark:text-teal-400">submission.csv</strong> matching Kaggle's required format (<code className="bg-gray-100 dark:bg-slate-800 px-1 py-0.5 rounded">Id, SalePrice</code>) with exactly 1,459 predicted rows.
            </p>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 text-xs text-red-500 flex items-center gap-2">
            <AlertCircle size={16} />
            <p>{error}</p>
          </div>
        )}

        {/* Success State */}
        {success && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-3">
            <CheckCircle size={20} className="shrink-0" />
            <div>
              <span className="font-bold">Batch Prediction Successful!</span>
              <p className="mt-0.5">Your predictions file has been compiled and downloaded. Check your downloads folder.</p>
            </div>
          </div>
        )}

        {/* Execute button */}
        <button
          type="button"
          disabled={!file || loading}
          onClick={handleSubmit}
          className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold py-3.5 px-6 text-sm flex items-center justify-center gap-1.5 shadow-md glow-teal disabled:opacity-50 transition-all active:scale-[0.99]"
        >
          {loading ? (
            <>
              <Clock size={16} className="animate-spin" /> Running Batch Predictor...
            </>
          ) : (
            <>
              <Download size={16} /> Generate & Download Predictions
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default BatchPrediction;
