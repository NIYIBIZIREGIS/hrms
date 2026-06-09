import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle, Ban, Trash2, UserPlus, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { getUsers, approveUser, suspendUser, deleteUser, getUnpermittedEmployees, permitEmployee } from '../api/userApi';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchFilter from '../components/SearchFilter';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { getStatusColor } from '../utils/formatters';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [permitModalOpen, setPermitModalOpen] = useState(false);
  const [unpermittedEmployees, setUnpermittedEmployees] = useState([]);
  const [permitLoading, setPermitLoading] = useState(false);
  const [permittedResult, setPermittedResult] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const itemsPerPage = 5;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (roleFilter) params.role = roleFilter;
      const res = await getUsers(params);
      const data = res.data;
      if (data.data) {
        setUsers(data.data);
        setTotalItems(data.total || data.data.length);
        setTotalPages(data.totalPages || Math.ceil((data.total || data.data.length) / itemsPerPage));
      } else if (Array.isArray(data)) {
        setUsers(data);
        setTotalItems(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else {
        setUsers(data.users || []);
        setTotalItems(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch {
      toast.error('Could not load user list. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, roleFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleApprove = async (id) => {
    try {
      await approveUser(id);
      toast.success('User has been approved and can now log in.');
      fetchData();
    } catch {
      toast.error('Could not approve user. Please try again.');
    }
  };

  const handleSuspend = async (id) => {
    try {
      await suspendUser(id);
      toast.success('User has been suspended from the system.');
      fetchData();
    } catch {
      toast.error('Could not suspend user. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteUser(id);
      toast.success('User has been removed from the system.');
      setPage(1);
      fetchData();
    } catch {
      toast.error('Could not delete user. Please try again.');
    }
  };

  const openPermitModal = async () => {
    setPermitModalOpen(true);
    setPermittedResult(null);
    setPermitLoading(true);
    try {
      const res = await getUnpermittedEmployees();
      setUnpermittedEmployees(res.data.data || []);
    } catch {
      toast.error('Could not load unpermitted employees.');
    } finally {
      setPermitLoading(false);
    }
  };

  const handlePermit = async (empId, empFirstName, empLastName) => {
    try {
      const res = await permitEmployee(empId);
      const creds = res.data.credentials;
      const username = creds?.username || (empFirstName + empLastName).toLowerCase();
      setPermittedResult({ username, password: 'Employee@123', name: `${empFirstName} ${empLastName}` });
      setUnpermittedEmployees((prev) => prev.filter((e) => e.EmpID !== empId));
      toast.success(`${empFirstName} ${empLastName} has been permitted.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not permit employee.');
    }
  };

  const columns = [
    { key: 'UserID', label: 'UserID', render: (val) => val || '—' },
    { key: 'UserName', label: 'UserName', render: (val) => val || '—' },
    { key: 'Email', label: 'Email', render: (val) => val || '—' },
    {
      key: 'Role',
      label: 'Role',
      render: (val) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'Status',
      label: 'Status',
      render: (val) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(val)}`}>
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'EmpFirstName',
      label: 'Employee',
      render: (val, row) => {
        if (!val && !row.EmpLastName) return '—';
        return [val, row.EmpLastName].filter(Boolean).join(' ') || '—';
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => {
        const id = row.UserID;
        const status = (row.Status || '').toLowerCase();
        return (
          <div className="flex items-center gap-2">
            {status === 'pending' && (
              <button
                onClick={() => handleApprove(id)}
                className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 transition-colors"
                title="Approve"
              >
                <CheckCircle size={16} />
              </button>
            )}
            {status === 'active' && (
              <button
                onClick={() => handleSuspend(id)}
                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                title="Suspend"
              >
                <Ban size={16} />
              </button>
            )}
            <button
              onClick={() => setDeleteTarget(row)}
              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          </div>
        );
      },
    },
  ];

  const filters = [
    {
      key: 'status', label: 'Status', options: [
        { value: '', label: 'All Statuses' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Active', label: 'Active' },
        { value: 'Suspended', label: 'Suspended' },
      ], value: statusFilter, onChange: (v) => { setStatusFilter(v); setPage(1); },
    },
    {
      key: 'role', label: 'Role', options: [
        { value: '', label: 'All Roles' },
        { value: 'Admin', label: 'Admin' },
        { value: 'Employee', label: 'Employee' },
      ], value: roleFilter, onChange: (v) => { setRoleFilter(v); setPage(1); },
    },
  ];

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <button onClick={openPermitModal} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors">
          <UserPlus size={18} /> Permit Employee
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <SearchFilter
          searchValue={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          filters={filters}
          placeholder="Search by username or email..."
        />
        <DataTable columns={columns} data={users} loading={loading} emptyMessage="No users found." />
        <Pagination currentPage={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} itemsPerPage={itemsPerPage} />
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => { const id = deleteTarget?.UserID; if (id) handleDelete(id); setDeleteTarget(null); }}
        title="Delete User"
        message={`Are you sure you want to delete user "${deleteTarget?.UserName || ''}"? This action cannot be undone.`}
      />

      <Modal isOpen={permitModalOpen} onClose={() => { setPermitModalOpen(false); setPermittedResult(null); }} title="Permit Employee" size="lg">
        {permitLoading ? (
          <div className="flex items-center justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : permittedResult ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <UserPlus size={32} className="text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">{permittedResult.name} has been permitted!</h3>
            <div className="bg-slate-50 rounded-xl p-4 mt-4 text-left space-y-2">
              <p className="text-sm text-slate-600">Username: <span className="font-mono font-medium text-slate-900">{permittedResult.username}</span></p>
              <div className="flex items-center gap-2">
                <p className="text-sm text-slate-600">Password: <span className="font-mono font-medium text-slate-900">{showPassword ? permittedResult.password : '••••••••••••'}</span></p>
                <button onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-slate-600">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button onClick={() => { setPermitModalOpen(false); setPermittedResult(null); }}
              className="mt-6 px-4 py-2.5 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
            >Done</button>
          </div>
        ) : unpermittedEmployees.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-500">All employees already have user accounts.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {unpermittedEmployees.map((emp) => (
              <div key={emp.EmpID} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-900">{emp.EmpFirstName} {emp.EmpLastName}</p>
                  <p className="text-xs text-slate-500">{emp.EmpEmail}</p>
                </div>
                <button onClick={() => handlePermit(emp.EmpID, emp.EmpFirstName, emp.EmpLastName)}
                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition-colors"
                >Permit</button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Users;
