import API from './axiosInstance';

export const getDashboardStats = (businessId) => API.get(`/reports/stats/${businessId}`);
export const getGlobalSummary = (businessId) => API.get(`/reports/summary/${businessId}`);
