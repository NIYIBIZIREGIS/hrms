import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Building2, Briefcase, ShieldCheck, ArrowRight } from 'lucide-react';

const features = [
  {
    icon: Users,
    title: 'Employee Management',
    description: 'Easily manage employee records, track statuses, and maintain comprehensive profiles.',
  },
  {
    icon: Building2,
    title: 'Department Oversight',
    description: 'Organize and oversee departments with efficient categorization and reporting tools.',
  },
  {
    icon: Briefcase,
    title: 'Position Tracking',
    description: 'Define and manage job positions, qualifications, and organizational roles.',
  },
  {
    icon: ShieldCheck,
    title: 'User Administration',
    description: 'Secure user management with role-based access control and approval workflows.',
  },
];

const steps = [
  { number: '01', title: 'Admin creates employee records', description: 'Administrators add employee profiles with all necessary details.' },
  { number: '02', title: 'Admin permits employee access', description: 'Admin permits the employee, generating a username and default password.' },
  { number: '03', title: 'Employee logs in and updates profile', description: 'Employee logs in with given credentials and customizes their profile.' },
];

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="fade-in">
      <header className="px-6 py-4 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-xl font-bold text-slate-900">
            <span className="text-green-600">HRMS</span>
          </span>
          <button
            onClick={() => navigate('/login')}
            className="px-5 py-2 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Sign In
          </button>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold text-slate-900 mb-4">HRMS</h1>
        <p className="text-xl text-slate-600 mb-2 font-medium">Human Resource Management System</p>
        <p className="text-slate-500 mb-10 max-w-2xl mx-auto">
          Streamline your workforce management with our comprehensive HR solution
        </p>
        <button
          onClick={() => navigate('/login')}
          className="inline-flex items-center gap-2 bg-green-600 text-white px-8 py-4 rounded-2xl text-lg font-semibold hover:bg-green-700 transition-colors shadow-sm"
        >
          Get Started <ArrowRight size={20} />
        </button>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-12">System Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow"
            >
              <feature.icon size={28} className="text-green-600 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">{feature.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-12">How It Works</h2>
        <div className="space-y-8">
          {steps.map((step) => (
            <div key={step.number} className="flex gap-6 items-start">
              <div className="w-12 h-12 rounded-xl bg-green-600 text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                {step.number}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-1">{step.title}</h3>
                <p className="text-slate-500 text-sm">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 py-6 text-center text-slate-500 text-sm">
        © 2026 HRMS. All rights reserved. Powered by Regis
      </footer>
    </div>
  );
};

export default Landing;
