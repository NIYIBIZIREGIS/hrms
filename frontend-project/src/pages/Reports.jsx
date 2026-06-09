import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Download, FileSpreadsheet, Search, Users, Building2, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { useAuth } from '../context/AuthContext';
import { getEmployeeReport, getCreatedByStats, getReportUsers } from '../api/reportApi';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatDate, getStatusColor } from '../utils/formatters';

const Reports = () => {
  const { isAdmin } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userStats, setUserStats] = useState(null);
  const [detailsData, setDetailsData] = useState({ employees: [], departments: [], positions: [] });
  const [activeTab, setActiveTab] = useState('employees');
  const dropdownRef = useRef(null);

  const itemsPerPage = 5;

  const fetchUsers = useCallback(async (search = '') => {
    setUsersLoading(true);
    try {
      const res = await getReportUsers({ search });
      setUsers(res.data.data || []);
    } catch {
      //
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin, fetchUsers]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      const res = await getEmployeeReport(params);
      const d = res.data;
      if (d.data) {
        setData(d.data);
        setTotalItems(d.total || d.data.length);
        setTotalPages(d.totalPages || Math.ceil((d.total || d.data.length) / itemsPerPage));
      } else if (Array.isArray(d)) {
        setData(d);
        setTotalItems(d.length);
        setTotalPages(Math.ceil(d.length / itemsPerPage));
      } else {
        setData(d.reports || d.employees || []);
        setTotalItems(d.total || 0);
        setTotalPages(d.totalPages || 1);
      }
    } catch {
      toast.error('Could not load report data.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { if (!isAdmin || !selectedUserId) fetchData(); }, [fetchData, isAdmin, selectedUserId]);

  const fetchUserStats = async (userId) => {
    setLoading(true);
    try {
      const res = await getCreatedByStats({ userId });
      setUserStats(res.data.stats);
      setDetailsData(res.data.details);
    } catch {
      toast.error('Could not load user stats.');
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (userId) => {
    setSelectedUserId(userId);
    setDropdownOpen(false);
    setUserSearch('');
    if (userId) {
      fetchUserStats(userId);
    } else {
      setUserStats(null);
      setDetailsData({ employees: [], departments: [], positions: [] });
      setPage(1);
    }
  };

  const selectedUser = users.find((u) => String(u.UserID) === String(selectedUserId));

  const filteredUsers = users.filter((u) => {
    if (!userSearch) return true;
    const q = userSearch.toLowerCase();
    return u.UserName.toLowerCase().includes(q) ||
      (u.EmpFirstName || '').toLowerCase().includes(q) ||
      (u.EmpLastName || '').toLowerCase().includes(q);
  });

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await getEmployeeReport({ limit: 10000 });
      const d = res.data;
      const rows = d.data || d.employees || d.reports || (Array.isArray(d) ? d : []);
      const headers = ['EmpID', 'Full Name', 'Email', 'Department', 'Position', 'Status', 'Hire Date'];
      const csvRows = [headers.join(',')];
      rows.forEach((row) => {
        const fullName = `${row.EmpFirstName || row.firstName || ''} ${row.EmpLastName || row.lastName || ''}`.trim();
        const dept = row.DepartName || (typeof row.department === 'object' ? (row.department.name || row.department.DepartName || '') : (row.department || ''));
        const pos = row.PosName || (typeof row.position === 'object' ? (row.position.name || row.position.PosName || '') : (row.position || ''));
        csvRows.push([
          row.EmpID || row.empId || '',
          `"${fullName}"`,
          row.EmpEmail || row.email || '',
          `"${dept}"`,
          `"${pos}"`,
          row.EmpStatus || row.status || '',
          (row.EmpHireDate || row.hireDate) ? formatDate(row.EmpHireDate || row.hireDate) : '',
        ].join(','));
      });
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, 'employee_report.csv');
      toast.success(`CSV report exported with ${rows.length} employee(s).`);
    } catch {
      toast.error('Could not export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await getEmployeeReport({ limit: 10000 });
      const d = res.data;
      const rows = d.data || d.employees || d.reports || (Array.isArray(d) ? d : []);
      const excelData = rows.map((row) => ({
        EmpID: row.EmpID || row.empId || '',
        'Full Name': `${row.EmpFirstName || row.firstName || ''} ${row.EmpLastName || row.lastName || ''}`.trim(),
        Email: row.EmpEmail || row.email || '',
        Department: row.DepartName || '',
        Position: row.PosName || '',
        Status: row.EmpStatus || row.status || '',
        'Hire Date': (row.EmpHireDate || row.hireDate) ? formatDate(row.EmpHireDate || row.hireDate) : '',
      }));
      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Employees');
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
      saveAs(blob, 'employee_report.xlsx');
      toast.success(`Excel report exported with ${rows.length} employee(s).`);
    } catch {
      toast.error('Could not export Excel.');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    { key: 'EmpID', label: 'EmpID', render: (val) => val || '—' },
    {
      key: 'fullName', label: 'Full Name',
      render: (_, row) => { const n = `${row.EmpFirstName || ''} ${row.EmpLastName || ''}`.trim(); return n || '—'; },
    },
    { key: 'EmpEmail', label: 'Email', render: (val) => val || '—' },
    { key: 'DepartName', label: 'Department', render: (val) => val || '—' },
    { key: 'PosName', label: 'Position', render: (val) => val || '—' },
    {
      key: 'EmpStatus', label: 'Status',
      render: (val) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(val)}`}>{val || '—'}</span>
      ),
    },
    { key: 'EmpHireDate', label: 'Hire Date', render: (val) => formatDate(val) },
  ];

  const detailCols = {
    employees: [
      { key: 'EmpID', label: 'ID' },
      { key: 'EmpFirstName', label: 'First Name' },
      { key: 'EmpLastName', label: 'Last Name' },
      { key: 'EmpEmail', label: 'Email' },
      { key: 'DepartName', label: 'Department', render: (v) => v || '—' },
      { key: 'PosName', label: 'Position', render: (v) => v || '—' },
    ],
    departments: [
      { key: 'DepartID', label: 'ID' },
      { key: 'DepartName', label: 'Department Name' },
    ],
    positions: [
      { key: 'PosID', label: 'ID' },
      { key: 'PosName', label: 'Position Name' },
      { key: 'RequiredQualification', label: 'Qualification', render: (v) => v || '—' },
    ],
  };

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <div className="flex items-center gap-3">
          <button onClick={handleExportCSV} disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-60"
          ><Download size={16} /> CSV</button>
          <button onClick={handleExportExcel} disabled={exporting}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-60"
          >{exporting ? <LoadingSpinner size="sm" /> : <FileSpreadsheet size={16} />}{exporting ? 'Exporting...' : 'Excel'}</button>
        </div>
      </div>

      {isAdmin && (
        <div className="mb-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <label className="block text-sm font-medium text-slate-700 mb-2">View records created by a specific user</label>
          <div className="relative" ref={dropdownRef}>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={dropdownOpen ? userSearch : selectedUser ? `${selectedUser.UserName}${selectedUser.EmpFirstName ? ` (${selectedUser.EmpFirstName} ${selectedUser.EmpLastName || ''})` : ''}` : ''}
                onChange={(e) => { setUserSearch(e.target.value); setDropdownOpen(true); }}
                onFocus={() => setDropdownOpen(true)}
                placeholder="Search and select a user..."
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 cursor-pointer"
                readOnly={!dropdownOpen && !!selectedUser}
              />
              {selectedUserId && (
                <button onClick={() => handleUserSelect('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 text-xs">✕</button>
              )}
            </div>
            {dropdownOpen && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {usersLoading ? (
                  <div className="flex items-center justify-center py-4"><LoadingSpinner size="sm" /></div>
                ) : filteredUsers.length === 0 ? (
                  <div className="px-3 py-4 text-sm text-slate-500 text-center">No users found.</div>
                ) : (
                  <>
                    <button onClick={() => handleUserSelect('')}
                      className={`w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 transition-colors ${!selectedUserId ? 'bg-green-50 text-green-700 font-medium' : 'text-slate-600'}`}
                    >All records (no filter)</button>
                    {filteredUsers.map((u) => (
                      <button key={u.UserID} onClick={() => handleUserSelect(u.UserID)}
                        className={`w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 transition-colors ${String(u.UserID) === String(selectedUserId) ? 'bg-green-50 text-green-700 font-medium' : 'text-slate-700'}`}
                      >{u.UserName}{u.EmpFirstName ? ` — ${u.EmpFirstName} ${u.EmpLastName || ''}` : ''}</button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          {userStats && (
            <div className="mt-4">
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="bg-green-50 rounded-xl p-4 text-center">
                  <Users size={24} className="text-green-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-slate-900">{userStats.employees}</p>
                  <p className="text-xs text-slate-500">Employees</p>
                </div>
                <div className="bg-blue-50 rounded-xl p-4 text-center">
                  <Building2 size={24} className="text-blue-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-slate-900">{userStats.departments}</p>
                  <p className="text-xs text-slate-500">Departments</p>
                </div>
                <div className="bg-amber-50 rounded-xl p-4 text-center">
                  <Briefcase size={24} className="text-amber-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-slate-900">{userStats.positions}</p>
                  <p className="text-xs text-slate-500">Positions</p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex gap-2 mb-3">
                  {['employees', 'departments', 'positions'].map((tab) => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTab === tab ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >{tab.charAt(0).toUpperCase() + tab.slice(1)} ({detailsData[tab]?.length || 0})</button>
                  ))}
                </div>
                <DataTable columns={detailCols[activeTab]} data={detailsData[activeTab] || []} loading={false} emptyMessage={`No ${activeTab} found for this user.`} />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">All Employee Records</h2>
        <DataTable columns={columns} data={data} loading={loading} emptyMessage="No report data available." />
        <Pagination currentPage={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} itemsPerPage={itemsPerPage} />
      </div>
    </div>
  );
};

export default Reports;