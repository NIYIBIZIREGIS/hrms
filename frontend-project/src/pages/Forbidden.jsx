import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ShieldAlert } from 'lucide-react';

const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 fade-in">
      <div className="text-center">
        <ShieldAlert size={64} className="text-red-500 mx-auto mb-4" />
        <h1 className="text-6xl font-bold text-slate-900 mb-2">403</h1>
        <h2 className="text-2xl font-semibold text-slate-900 mb-2">Access Denied</h2>
        <p className="text-slate-500 mb-8">You do not have permission to access this page.</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors"
        >
          <Home size={18} /> Go Home
        </button>
      </div>
    </div>
  );
};

export default Forbidden;
