import React, { useState, useEffect } from 'react';
import { Users, Building2, Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getEmployees } from '../api/employeeApi';
import { getDepartments } from '../api/departmentApi';
import { getPositions } from '../api/positionApi';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    totalDepartments: 0,
    totalPositions: 0,
  });
  const [loading, setLoading] = useState(true);

  const getTotal = (res) => res.data.pagination?.total || res.data.total || (Array.isArray(res.data) ? res.data.length : res.data.data?.length) || 0;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [empRes, deptRes, posRes] = await Promise.all([
          getEmployees({ limit: 1 }),
          getDepartments({ limit: 1 }),
          getPositions({ limit: 1 }),
        ]);
        setStats({
          totalEmployees: getTotal(empRes),
          totalDepartments: getTotal(deptRes),
          totalPositions: getTotal(posRes),
        });
      } catch {
        //
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const cards = [
    { icon: Users, label: 'Total Employees', value: stats.totalEmployees, color: 'text-green-600' },
    { icon: Building2, label: 'Departments', value: stats.totalDepartments, color: 'text-green-600' },
    { icon: Briefcase, label: 'Positions', value: stats.totalPositions, color: 'text-green-600' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="fade-in">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">
        Welcome back, {user?.UserName || user?.name || 'User'}
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200"
          >
            <card.icon size={28} className={card.color + ' mb-3'} />
            <p className="text-3xl font-bold text-slate-900 mb-1">{card.value}</p>
            <p className="text-sm text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
