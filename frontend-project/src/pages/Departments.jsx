import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from '../api/departmentApi';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchFilter from '../components/SearchFilter';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';

const Departments = () => {
  const { canCreate, canEdit, canDelete } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ DepartName: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const itemsPerPage = 5;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      if (search) params.search = search;
      const res = await getDepartments(params);
      const data = res.data;
      if (data.data) {
        setDepartments(data.data);
        setTotalItems(data.total || data.data.length);
        setTotalPages(data.totalPages || Math.ceil((data.total || data.data.length) / itemsPerPage));
      } else if (Array.isArray(data)) {
        setDepartments(data);
        setTotalItems(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else {
        setDepartments(data.departments || []);
        setTotalItems(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch {
      toast.error('Could not load department list. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ DepartName: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingId(dept.DepartID || dept.id);
    setForm({ DepartName: dept.DepartName || dept.name || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.DepartName.trim()) errs.DepartName = 'Department name is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateDepartment(editingId, form);
        toast.success(`Department "${form.DepartName}" has been updated.`);
      } else {
        await createDepartment(form);
        toast.success(`Department "${form.DepartName}" has been created.`);
      }
      setModalOpen(false);
      setPage(1);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save department. Please check your input and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDepartment(id);
      toast.success('Department has been removed from the system.');
      setPage(1);
      fetchData();
    } catch {
      toast.error('Could not delete department. Please try again.');
    }
  };

  const columns = [
    { key: 'DepartID', label: 'DepartID', render: (val) => val || '—' },
    { key: 'DepartName', label: 'DepartName', render: (val) => val || '—' },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (canEdit || canDelete) ? (
        <div className="flex items-center gap-2">
          {canEdit && (
            <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors" title="Edit">
              <Pencil size={16} />
            </button>
          )}
          {canDelete && (
            <button onClick={() => setDeleteTarget(row)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title="Delete">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ) : null,
    },
  ];

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Departments</h1>
        {canCreate && (
          <button onClick={openAdd} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors">
            <Plus size={18} /> Add Department
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <SearchFilter searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name..." />
        <DataTable columns={columns} data={departments} loading={loading} emptyMessage="No departments found." />
        <Pagination currentPage={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} itemsPerPage={itemsPerPage} />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Department' : 'Add Department'} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Department Name</label>
            <input type="text" value={form.DepartName} onChange={(e) => setForm({...form, DepartName: e.target.value})}
              className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.DepartName ? 'border-red-300' : 'border-slate-200'}`}
            />
            {formErrors.DepartName && <p className="text-red-500 text-xs mt-1">{formErrors.DepartName}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2.5 bg-green-600 text-white rounded-xl font-medium text-sm hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center gap-2">
              {saving && <LoadingSpinner size="sm" />}
              {editingId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => { const id = deleteTarget?.DepartID || deleteTarget?.id; if (id) handleDelete(id); setDeleteTarget(null); }}
        title="Delete Department"
        message={`Are you sure you want to delete ${deleteTarget?.DepartName || deleteTarget?.name || 'this department'}? This action cannot be undone.`}
      />
    </div>
  );
};

export default Departments;
