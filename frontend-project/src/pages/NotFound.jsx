import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 fade-in">
      <div className="text-center">
        <h1 className="text-8xl font-bold text-green-600 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-slate-900 mb-2">Page Not Found</h2>
        <p className="text-slate-500 mb-8">The page you are looking for does not exist.</p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-green-700 transition-colors"
        >
          <Home size={18} /> Go Home
        </button>
      </div>
    </div>
  );
};

export default NotFound;
