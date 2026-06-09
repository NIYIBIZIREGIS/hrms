export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatStatus = (status) => {
  if (!status) return '—';
  const map = {
    active: { label: 'Active', class: 'bg-green-100 text-green-700' },
    inactive: { label: 'Inactive', class: 'bg-slate-100 text-slate-600' },
    pending: { label: 'Pending', class: 'bg-amber-100 text-amber-700' },
    suspended: { label: 'Suspended', class: 'bg-red-100 text-red-700' },
    'on leave': { label: 'On Leave', class: 'bg-amber-100 text-amber-700' },
    'on-leave': { label: 'On Leave', class: 'bg-amber-100 text-amber-700' },
    terminated: { label: 'Terminated', class: 'bg-red-100 text-red-700' },
  };
  const s = (status || '').toLowerCase();
  const match = map[s] || { label: status, class: 'bg-slate-100 text-slate-600' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${match.class}`}>
      {match.label}
    </span>
  );
};

export const validateRwandanPhone = (phone) => {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  return /^(?:\+250|0)?7[0-9]{8}$/.test(cleaned);
};

export const validatePassword = (password) => {
  const errors = [];
  if (!password || password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }
  if (password && password.length > 128) {
    errors.push('Password must be less than 128 characters');
  }
  return { isValid: errors.length === 0, errors };
};

export const getStatusColor = (status) => {
  const map = {
    Active: 'bg-green-100 text-green-700',
    active: 'bg-green-100 text-green-700',
    Inactive: 'bg-slate-100 text-slate-600',
    inactive: 'bg-slate-100 text-slate-600',
    Pending: 'bg-amber-100 text-amber-700',
    pending: 'bg-amber-100 text-amber-700',
    Suspended: 'bg-red-100 text-red-700',
    suspended: 'bg-red-100 text-red-700',
    'On Leave': 'bg-amber-100 text-amber-700',
    'On leave': 'bg-amber-100 text-amber-700',
    'on leave': 'bg-amber-100 text-amber-700',
    Terminated: 'bg-red-100 text-red-700',
    terminated: 'bg-red-100 text-red-700',
  };
  return map[status] || 'bg-slate-100 text-slate-600';
};
