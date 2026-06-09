import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getEmployees, createEmployee, updateEmployee, deleteEmployee } from '../api/employeeApi';
import { getDepartments } from '../api/departmentApi';
import { getPositions } from '../api/positionApi';
const today = new Date().toISOString().slice(0, 10);
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchFilter from '../components/SearchFilter';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getStatusColor } from '../utils/formatters';

const initialForm = {
  EmpFirstName: '',
  EmpLastName: '',
  EmpGender: 'Male',
  EmpDateOfBirth: '',
  EmpEmail: '',
  EmpTelephone: '',
  EmpAddress: '',
  EmpHireDate: '',
  EmpStatus: 'Active',
  DepartmentID: '',
  PositionID: '',
};

const Employees = () => {
  const { canCreate, canEdit, canDelete } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewData, setViewData] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const itemsPerPage = 5;

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      if (search) params.search = search;
      if (deptFilter) params.department = deptFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await getEmployees(params);
      const data = res.data;
      if (data.data) {
        setEmployees(data.data);
        setTotalItems(data.total || data.data.length);
        setTotalPages(data.totalPages || Math.ceil((data.total || data.data.length) / itemsPerPage));
      } else if (Array.isArray(data)) {
        setEmployees(data);
        setTotalItems(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else {
        setEmployees(data.employees || []);
        setTotalItems(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch {
      toast.error('Could not load employee list. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, statusFilter]);

  const fetchDepartments = async () => {
    try {
      const res = await getDepartments({ limit: 100 });
      const data = res.data.data || res.data.departments || res.data || [];
      setDepartments(Array.isArray(data) ? data : []);
    } catch {
      //
    }
  };

  const fetchPositions = async (availableOnly = false) => {
    try {
      const params = { limit: 100 };
      if (availableOnly) params.available = 'true';
      const res = await getPositions(params);
      const data = res.data.data || res.data.positions || res.data || [];
      setPositions(Array.isArray(data) ? data : []);
    } catch {
      //
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchDepartments();
    fetchPositions();
  }, [fetchEmployees]);

  const openAddModal = async () => {
    setEditingId(null);
    setForm(initialForm);
    setFormErrors({});
    await Promise.all([fetchDepartments(), fetchPositions(true)]);
    setModalOpen(true);
  };

  const openEditModal = async (emp) => {
    setEditingId(emp.EmpID || emp.id);
    setForm({
      EmpFirstName: emp.EmpFirstName || '',
      EmpLastName: emp.EmpLastName || '',
      EmpGender: emp.EmpGender || 'Male',
      EmpDateOfBirth: emp.EmpDateOfBirth ? emp.EmpDateOfBirth.slice(0, 10) : '',
      EmpEmail: emp.EmpEmail || '',
      EmpTelephone: emp.EmpTelephone || '',
      EmpAddress: emp.EmpAddress || '',
      EmpHireDate: emp.EmpHireDate ? emp.EmpHireDate.slice(0, 10) : '',
      EmpStatus: emp.EmpStatus || 'Active',
      DepartmentID: emp.DepartmentID || '',
      PositionID: emp.PositionID || '',
    });
    setFormErrors({});
    await Promise.all([fetchDepartments(), fetchPositions(false)]);
    setModalOpen(true);
  };

  const openViewModal = async (emp) => {
    setViewData(emp);
    setViewModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.EmpFirstName.trim()) errs.EmpFirstName = 'First name is required';
    if (!form.EmpLastName.trim()) errs.EmpLastName = 'Last name is required';
    if (!form.EmpEmail.trim()) errs.EmpEmail = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.EmpEmail)) errs.EmpEmail = 'Invalid email';
    if (!form.DepartmentID) errs.DepartmentID = 'Department is required';
    if (!form.PositionID) errs.PositionID = 'Position is required';
    if (!form.EmpHireDate) {
      errs.EmpHireDate = 'Hire date is required';
    } else if (form.EmpHireDate > today) {
      errs.EmpHireDate = 'Hire date cannot be in the future';
    }
    if (form.EmpDateOfBirth && form.EmpDateOfBirth > today) {
      errs.EmpDateOfBirth = 'Date of birth cannot be in the future';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const payload = {
      EmpFirstName: form.EmpFirstName,
      EmpLastName: form.EmpLastName,
      EmpGender: form.EmpGender,
      EmpDateOfBirth: form.EmpDateOfBirth,
      EmpEmail: form.EmpEmail,
      EmpTelephone: form.EmpTelephone,
      EmpAddress: form.EmpAddress,
      EmpHireDate: form.EmpHireDate,
      EmpStatus: form.EmpStatus,
      DepartmentID: form.DepartmentID || null,
      PositionID: form.PositionID || null,
    };
    try {
      if (editingId) {
        await updateEmployee(editingId, payload);
        toast.success(`Employee ${payload.EmpFirstName} ${payload.EmpLastName} has been updated.`);
      } else {
        await createEmployee(payload);
        toast.success(`Employee ${payload.EmpFirstName} ${payload.EmpLastName} has been created.`);
      }
      setModalOpen(false);
      setPage(1);
      fetchEmployees();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save employee. Please check your input and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteEmployee(id);
      toast.success('Employee has been removed from the system.');
      setPage(1);
      fetchEmployees();
    } catch {
      toast.error('Could not delete employee. Please try again.');
    }
  };

  const columns = [
    { key: 'EmpID', label: 'EmpID', render: (val) => val || '—' },
    { key: 'EmpFirstName', label: 'First Name' },
    { key: 'EmpLastName', label: 'Last Name' },
    { key: 'EmpEmail', label: 'Email' },
    {
      key: 'EmpTelephone',
      label: 'Telephone',
      render: (val) => val || '—',
    },
    {
      key: 'DepartName',
      label: 'Department',
      render: (val) => val || '—',
    },
    {
      key: 'PosName',
      label: 'Position',
      render: (val) => val || '—',
    },
    {
      key: 'EmpStatus',
      label: 'Status',
      render: (val) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(val)}`}>
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => openViewModal(row)}
            className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 transition-colors"
            title="View"
          >
            <Eye size={16} />
          </button>
          {canEdit && (
            <button
              onClick={() => openEditModal(row)}
              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
              title="Edit"
            >
              <Pencil size={16} />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => setDeleteTarget(row)}
              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const filterOptions = [
    { key: 'DepartmentID', label: 'Department', options: [
      { value: '', label: 'All Departments' },
      ...departments.map((d) => ({
        value: d.DepartID || d.id,
        label: d.DepartName || d.name || d,
      })),
    ], value: deptFilter, onChange: (v) => { setDeptFilter(v); setPage(1); }},
    { key: 'EmpStatus', label: 'Status', options: [
      { value: '', label: 'All Statuses' },
      { value: 'Active', label: 'Active' },
      { value: 'On Leave', label: 'On Leave' },
      { value: 'On Mission', label: 'On Mission' },
      { value: 'Left', label: 'Left' },
      { value: 'Deceased', label: 'Deceased' },
      { value: 'Blacklisted', label: 'Blacklisted' },
    ], value: statusFilter, onChange: (v) => { setStatusFilter(v); setPage(1); }},
  ];

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
        {canCreate && (
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors"
          >
            <Plus size={18} /> Add Employee
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <SearchFilter
          searchValue={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          filters={filterOptions}
          placeholder="Search by name, email, or telephone..."
        />

        <DataTable
          columns={columns}
          data={employees}
          loading={loading}
          emptyMessage="No employees found."
        />

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={setPage}
          itemsPerPage={itemsPerPage}
        />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Employee' : 'Add Employee'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
              <input type="text" value={form.EmpFirstName} onChange={(e) => setForm({...form, EmpFirstName: e.target.value})}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.EmpFirstName ? 'border-red-300' : 'border-slate-200'}`}
              />
              {formErrors.EmpFirstName && <p className="text-red-500 text-xs mt-1">{formErrors.EmpFirstName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
              <input type="text" value={form.EmpLastName} onChange={(e) => setForm({...form, EmpLastName: e.target.value})}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.EmpLastName ? 'border-red-300' : 'border-slate-200'}`}
              />
              {formErrors.EmpLastName && <p className="text-red-500 text-xs mt-1">{formErrors.EmpLastName}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
              <select value={form.EmpGender} onChange={(e) => setForm({...form, EmpGender: e.target.value})}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
              <input type="date" value={form.EmpDateOfBirth} onChange={(e) => setForm({...form, EmpDateOfBirth: e.target.value})} max={today}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.EmpDateOfBirth ? 'border-red-300' : 'border-slate-200'}`}
              />
              {formErrors.EmpDateOfBirth && <p className="text-red-500 text-xs mt-1">{formErrors.EmpDateOfBirth}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="email" value={form.EmpEmail} onChange={(e) => setForm({...form, EmpEmail: e.target.value})}
              className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.EmpEmail ? 'border-red-300' : 'border-slate-200'}`}
            />
            {formErrors.EmpEmail && <p className="text-red-500 text-xs mt-1">{formErrors.EmpEmail}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telephone</label>
              <input type="text" value={form.EmpTelephone} onChange={(e) => setForm({...form, EmpTelephone: e.target.value})}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
              <input type="text" value={form.EmpAddress} onChange={(e) => setForm({...form, EmpAddress: e.target.value})}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
              <select value={form.DepartmentID} onChange={(e) => setForm({...form, DepartmentID: e.target.value})}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.DepartmentID ? 'border-red-300' : 'border-slate-200'}`}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.DepartID || d.id} value={d.DepartID || d.id}>
                    {d.DepartName || d.name || d}
                  </option>
                ))}
              </select>
              {formErrors.DepartmentID && <p className="text-red-500 text-xs mt-1">{formErrors.DepartmentID}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Position</label>
              <select value={form.PositionID} onChange={(e) => setForm({...form, PositionID: e.target.value})}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.PositionID ? 'border-red-300' : 'border-slate-200'}`}
              >
                <option value="">Select position</option>
                {positions.map((p) => (
                  <option key={p.PosID || p.id} value={p.PosID || p.id}>
                    {p.PosName || p.name || p}
                  </option>
                ))}
              </select>
              {formErrors.PositionID && <p className="text-red-500 text-xs mt-1">{formErrors.PositionID}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hire Date</label>
              <input type="date" value={form.EmpHireDate} onChange={(e) => setForm({...form, EmpHireDate: e.target.value})} max={today}
                className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.EmpHireDate ? 'border-red-300' : 'border-slate-200'}`}
              />
              {formErrors.EmpHireDate && <p className="text-red-500 text-xs mt-1">{formErrors.EmpHireDate}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select value={form.EmpStatus} onChange={(e) => setForm({...form, EmpStatus: e.target.value})}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="On Mission">On Mission</option>
                <option value="Left">Left</option>
                <option value="Deceased">Deceased</option>
                <option value="Blacklisted">Blacklisted</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors"
            >Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2.5 bg-green-600 text-white rounded-xl font-medium text-sm hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {saving && <LoadingSpinner size="sm" />}
              {editingId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={viewModalOpen} onClose={() => setViewModalOpen(false)} title="Employee Details" size="md">
        {viewData && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-xs text-slate-500">EmpID</label><p className="text-sm font-medium text-slate-900">{viewData.EmpID || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Status</label><p className="text-sm font-medium">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(viewData.EmpStatus)}`}>{viewData.EmpStatus || '—'}</span>
              </p></div>
              <div><label className="text-xs text-slate-500">First Name</label><p className="text-sm font-medium text-slate-900">{viewData.EmpFirstName || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Last Name</label><p className="text-sm font-medium text-slate-900">{viewData.EmpLastName || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Gender</label><p className="text-sm font-medium text-slate-900">{viewData.EmpGender || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Date of Birth</label><p className="text-sm font-medium text-slate-900">{formatDate(viewData.EmpDateOfBirth)}</p></div>
              <div className="col-span-2"><label className="text-xs text-slate-500">Email</label><p className="text-sm font-medium text-slate-900">{viewData.EmpEmail || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Telephone</label><p className="text-sm font-medium text-slate-900">{viewData.EmpTelephone || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Hire Date</label><p className="text-sm font-medium text-slate-900">{formatDate(viewData.EmpHireDate)}</p></div>
              <div><label className="text-xs text-slate-500">Department</label><p className="text-sm font-medium text-slate-900">{viewData.DepartName || '—'}</p></div>
              <div><label className="text-xs text-slate-500">Position</label><p className="text-sm font-medium text-slate-900">{viewData.PosName || '—'}</p></div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          const id = deleteTarget?.EmpID || deleteTarget?.id;
          if (id) handleDelete(id);
          setDeleteTarget(null);
        }}
        title="Delete Employee"
        message={`Are you sure you want to delete ${deleteTarget?.EmpFirstName || ''} ${deleteTarget?.EmpLastName || ''}? This action cannot be undone.`}
      />
    </div>
  );
};

export default Employees;
