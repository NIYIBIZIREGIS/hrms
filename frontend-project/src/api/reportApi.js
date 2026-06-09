import api from './axios';

export const getEmployeeReport = (params) => api.get('/reports/employees', { params });
export const downloadEmployeeCSV = () => api.get('/reports/employees/csv', { responseType: 'blob' });
export const getCreatedByStats = (params) => api.get('/reports/created-by', { params });
export const getReportUsers = (params) => api.get('/reports/users-for-report', { params });
