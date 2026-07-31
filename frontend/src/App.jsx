import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';

// Pages lazy loads (standard imports to avoid complex bundler paths)
import Dashboard from './pages/Dashboard';
import Prediction from './pages/Prediction';
import BatchPrediction from './pages/BatchPrediction';
import ModelComparison from './pages/ModelComparison';
import EDADashboard from './pages/EDADashboard';
import AdminPanel from './pages/AdminPanel';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';

// Protected Route Component for Admin Panel
const ProtectedAdminRoute = ({ children }) => {
  const { user, loading, isAuthenticated, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-dark-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Global App layout structure
const AppLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-dark-950 dark:text-gray-100 flex">
      {/* Navigation Sidebar */}
      <Sidebar />

      {/* Main Panel Content */}
      <main className="flex-1 pl-64 transition-all duration-300">
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<Prediction />} />
            <Route path="/batch" element={<BatchPrediction />} />
            <Route path="/compare" element={<ModelComparison />} />
            <Route path="/eda" element={<EDADashboard />} />
            <Route path="/about" element={<About />} />
            
            {/* Admin Panel secured */}
            <Route 
              path="/admin" 
              element={
                <ProtectedAdminRoute>
                  <AdminPanel />
                </ProtectedAdminRoute>
              } 
            />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/*" element={<AppLayout />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
