import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { validatePassword } from '../utils/formatters';

const Register = () => {
  const { register } = useAuth();
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    securityAnswer1: '',
    securityAnswer2: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.username.trim()) errs.username = 'Username is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email format';

    const pwCheck = validatePassword(form.password);
    if (!pwCheck.isValid) errs.password = pwCheck.errors[0];
    else if (!/[A-Z]/.test(form.password)) errs.password = 'Password must contain an uppercase letter';
    else if (!/[a-z]/.test(form.password)) errs.password = 'Password must contain a lowercase letter';
    else if (!/[0-9]/.test(form.password)) errs.password = 'Password must contain a digit';
    else if (!/[!@#$%^&*(),.?":{}|<>]/.test(form.password)) errs.password = 'Password must contain a special character';

    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!form.securityAnswer1.trim()) errs.securityAnswer1 = 'This field is required';
    if (!form.securityAnswer2.trim()) errs.securityAnswer2 = 'This field is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form);
    } catch (err) {
      const msgs = err.response?.data?.errors;
      if (msgs && Array.isArray(msgs)) {
        msgs.forEach(m => toast.error(m.msg));
      } else {
        toast.error(err.response?.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 fade-in">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 max-w-lg w-full p-8">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-green-600 flex items-center justify-center mx-auto mb-4">
            <UserPlus size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Request Account</h1>
          <p className="text-slate-500 text-sm mt-1">Fill in the details to request access</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input
              type="text"
              value={form.username}
              onChange={handleChange('username')}
              className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                errors.username ? 'border-red-300' : 'border-slate-200'
              }`}
              placeholder="Choose a username"
            />
            {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={handleChange('email')}
              className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                errors.email ? 'border-red-300' : 'border-slate-200'
              }`}
              placeholder="Enter your work email"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={handleChange('password')}
              className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                errors.password ? 'border-red-300' : 'border-slate-200'
              }`}
              placeholder="Create a password (min 6 characters)"
            />
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                errors.confirmPassword ? 'border-red-300' : 'border-slate-200'
              }`}
              placeholder="Confirm your password"
            />
            {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm font-medium text-slate-700 mb-3">Security Questions</p>

            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                What is your mother's maiden name?
              </label>
              <input
                type="text"
                value={form.securityAnswer1}
                onChange={handleChange('securityAnswer1')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                  errors.securityAnswer1 ? 'border-red-300' : 'border-slate-200'
                }`}
                placeholder="Your answer"
              />
              {errors.securityAnswer1 && <p className="text-red-500 text-xs mt-1">{errors.securityAnswer1}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                What is your pet's name?
              </label>
              <input
                type="text"
                value={form.securityAnswer2}
                onChange={handleChange('securityAnswer2')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${
                  errors.securityAnswer2 ? 'border-red-300' : 'border-slate-200'
                }`}
                placeholder="Your answer"
              />
              {errors.securityAnswer2 && <p className="text-red-500 text-xs mt-1">{errors.securityAnswer2}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <LoadingSpinner size="sm" />}
            {loading ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-green-600 font-medium hover:text-green-700">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
