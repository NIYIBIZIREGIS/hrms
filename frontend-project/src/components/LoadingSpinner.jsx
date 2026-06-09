import React from 'react';

const LoadingSpinner = ({ size = 'md' }) => {
  const sizes = {
    sm: 'h-5 w-5',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div className="flex items-center justify-center">
      <div
        className={`${sizes[size] || sizes.md} animate-spin rounded-full border-2 border-slate-200 border-t-green-600`}
      />
    </div>
  );
};

export default LoadingSpinner;
