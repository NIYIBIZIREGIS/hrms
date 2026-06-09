import React from 'react';
import { Outlet } from 'react-router-dom';

const LandingLayout = () => {
  return (
    <div className="min-h-screen bg-slate-100 fade-in">
      <Outlet />
    </div>
  );
};

export default LandingLayout;
