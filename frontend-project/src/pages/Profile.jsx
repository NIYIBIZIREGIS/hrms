import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Save, Lock, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getProfile, updateProfile } from '../api/authApi';
import LoadingSpinner from '../components/LoadingSpinner';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    EmpTelephone: '',
    EmpAddress: '',
    Password: '',
    confirmPassword: '',
    securityAnswer1: '',
    securityAnswer2: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getProfile();
        const data = res.data;
        setProfile(data);
        setForm((prev) => ({
          ...prev,
          EmpTelephone: data.EmpTelephone || '',
          EmpAddress: data.EmpAddress || '',
          securityAnswer1: data.SecurityQuestions?.answer1 || '',
          securityAnswer2: data.SecurityQuestions?.answer2 || '',
        }));
      } catch {
        toast.error('Could not load profile.');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [navigate]);

  const validate = () => {
    const errs = {};
    if (form.Password || form.confirmPassword) {
      if (form.Password.length < 6) errs.Password = 'Password must be at least 6 characters';
      if (form.Password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    }
    if (form.securityAnswer1.trim() && form.securityAnswer1.trim().length < 2) errs.securityAnswer1 = 'Answer too short';
    if (form.securityAnswer2.trim() && form.securityAnswer2.trim().length < 2) errs.securityAnswer2 = 'Answer too short';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {};
      if (form.EmpTelephone !== profile?.EmpTelephone) payload.EmpTelephone = form.EmpTelephone;
      if (form.EmpAddress !== profile?.EmpAddress) payload.EmpAddress = form.EmpAddress;
      if (form.Password) payload.Password = form.Password;
      if (form.securityAnswer1.trim() || form.securityAnswer2.trim()) {
        payload.SecurityQuestions = JSON.stringify({
          answer1: form.securityAnswer1.trim(),
          answer2: form.securityAnswer2.trim(),
        });
      }
      await updateProfile(payload);
      toast.success('Profile updated successfully.');
      setForm((prev) => ({ ...prev, Password: '', confirmPassword: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  if (loading) return <div className="flex items-center justify-center py-20"><LoadingSpinner size="lg" /></div>;
  if (!profile) return null;

  return (
    <div className="fade-in max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Profile</h1>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-200">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <User size={32} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{profile.EmpFirstName} {profile.EmpLastName}</h2>
            <p className="text-sm text-slate-500">{profile.UserName} · {profile.Role}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-slate-500">Email:</span> <span className="text-slate-900 font-medium">{profile.EmpEmail || profile.Email}</span></div>
          <div><span className="text-slate-500">Telephone:</span> <span className="text-slate-900 font-medium">{profile.EmpTelephone || '—'}</span></div>
          <div><span className="text-slate-500">Gender:</span> <span className="text-slate-900 font-medium">{profile.EmpGender || '—'}</span></div>
          <div><span className="text-slate-500">Department:</span> <span className="text-slate-900 font-medium">{profile.DepartName || '—'}</span></div>
          <div><span className="text-slate-500">Position:</span> <span className="text-slate-900 font-medium">{profile.PosName || '—'}</span></div>
          <div><span className="text-slate-500">Status:</span> <span className="text-slate-900 font-medium">{profile.EmpStatus || '—'}</span></div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
        <div className="flex items-center gap-2 text-lg font-semibold text-slate-900 pb-2 border-b border-slate-200">
          <Save size={20} className="text-green-600" /> Edit Profile
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telephone</label>
            <input type="text" value={form.EmpTelephone} onChange={handleChange('EmpTelephone')}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm"
              placeholder="Enter telephone number"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <input type="text" value={form.EmpAddress} onChange={handleChange('EmpAddress')}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm"
              placeholder="Enter address"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 mb-4">
            <Lock size={18} className="text-green-600" /> Change Password
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input type="password" value={form.Password} onChange={handleChange('Password')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${errors.Password ? 'border-red-300' : 'border-slate-200'}`}
                placeholder="Leave blank to keep current"
              />
              {errors.Password && <p className="text-red-500 text-xs mt-1">{errors.Password}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
              <input type="password" value={form.confirmPassword} onChange={handleChange('confirmPassword')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${errors.confirmPassword ? 'border-red-300' : 'border-slate-200'}`}
                placeholder="Confirm new password"
              />
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 mb-4">
            <Shield size={18} className="text-green-600" /> Security Questions
          </div>
          <p className="text-xs text-slate-500 mb-3">Set security questions for password recovery.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">What is your mother's maiden name?</label>
              <input type="text" value={form.securityAnswer1} onChange={handleChange('securityAnswer1')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${errors.securityAnswer1 ? 'border-red-300' : 'border-slate-200'}`}
                placeholder="Your answer"
              />
              {errors.securityAnswer1 && <p className="text-red-500 text-xs mt-1">{errors.securityAnswer1}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">What is your pet's name?</label>
              <input type="text" value={form.securityAnswer2} onChange={handleChange('securityAnswer2')}
                className={`w-full px-4 py-2.5 border rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm ${errors.securityAnswer2 ? 'border-red-300' : 'border-slate-200'}`}
                placeholder="Your answer"
              />
              {errors.securityAnswer2 && <p className="text-red-500 text-xs mt-1">{errors.securityAnswer2}</p>}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="submit" disabled={saving}
            className="px-6 py-2.5 bg-green-600 text-white rounded-xl font-medium text-sm hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {saving && <LoadingSpinner size="sm" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;