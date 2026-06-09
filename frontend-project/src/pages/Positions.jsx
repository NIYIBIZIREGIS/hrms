import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getPositions, createPosition, updatePosition, deletePosition } from '../api/positionApi';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import SearchFilter from '../components/SearchFilter';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';

const Positions = () => {
  const { canCreate, canEdit, canDelete } = useAuth();
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ PosName: '', RequiredQualification: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const itemsPerPage = 5;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      if (search) params.search = search;
      const res = await getPositions(params);
      const data = res.data;
      if (data.data) {
        setPositions(data.data);
        setTotalItems(data.total || data.data.length);
        setTotalPages(data.totalPages || Math.ceil((data.total || data.data.length) / itemsPerPage));
      } else if (Array.isArray(data)) {
        setPositions(data);
        setTotalItems(data.length);
        setTotalPages(Math.ceil(data.length / itemsPerPage));
      } else {
        setPositions(data.positions || []);
        setTotalItems(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch {
      toast.error('Could not load position list. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ PosName: '', RequiredQualification: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (pos) => {
    setEditingId(pos.PosID || pos.id);
    setForm({ PosName: pos.PosName || pos.name || '', RequiredQualification: pos.RequiredQualification || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.PosName.trim()) errs.PosName = 'Position name is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updatePosition(editingId, form);
        toast.success(`Position "${form.PosName}" has been updated.`);
      } else {
        await createPosition(form);
        toast.success(`Position "${form.PosName}" has been created.`);
      }
      setModalOpen(false);
      setPage(1);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save position. Please check your input and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deletePosition(id);
      toast.success('Position has been removed from the system.');
      setPage(1);
      fetchData();
    } catch {
      toast.error('Could not delete position. Please try again.');
    }
  };

  const columns = [
    { key: 'PosID', label: 'PosID', render: (val) => val || '—' },
    { key: 'PosName', label: 'PosName', render: (val) => val || '—' },
    { key: 'RequiredQualification', label: 'RequiredQualification', render: (val) => val || '—' },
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
        <h1 className="text-2xl font-bold text-slate-900">Positions</h1>
        {canCreate && (
          <button onClick={openAdd} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors">
            <Plus size={18} /> Add Position
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <SearchFilter searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name..." />
        <DataTable columns={columns} data={positions} loading={loading} emptyMessage="No positions found." />
        <Pagination currentPage={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} itemsPerPage={itemsPerPage} />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Position' : 'Add Position'} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Position Name</label>
            <input type="text" value={form.PosName} onChange={(e) => setForm({...form, PosName: e.target.value})}
              className={`w-full px-3 py-2 border rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 ${formErrors.PosName ? 'border-red-300' : 'border-slate-200'}`}
            />
            {formErrors.PosName && <p className="text-red-500 text-xs mt-1">{formErrors.PosName}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Required Qualification</label>
            <input type="text" value={form.RequiredQualification} onChange={(e) => setForm({...form, RequiredQualification: e.target.value})}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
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
        onConfirm={() => { const id = deleteTarget?.PosID || deleteTarget?.id; if (id) handleDelete(id); setDeleteTarget(null); }}
        title="Delete Position"
        message={`Are you sure you want to delete ${deleteTarget?.PosName || deleteTarget?.name || 'this position'}? This action cannot be undone.`}
      />
    </div>
  );
};

export default Positions;
