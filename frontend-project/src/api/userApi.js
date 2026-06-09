import api from './axios';

export const getUsers = (params) => api.get('/users', { params });
export const getUser = (id) => api.get(`/users/${id}`);
export const approveUser = (id) => api.post(`/users/${id}/approve`);
export const suspendUser = (id) => api.post(`/users/${id}/suspend`);
export const deleteUser = (id) => api.delete(`/users/${id}`);
export const getUnpermittedEmployees = () => api.get('/users/unpermitted');
export const permitEmployee = (employeeId) => api.post(`/users/${employeeId}/permit`);
