import API from './axiosInstance';

export const createTax = (taxData) => API.post('/taxes', taxData);
export const getTaxesByBusiness = (businessId) => API.get(`/taxes/business/${businessId}`);
export const updateTax = (id, taxData) => API.put(`/taxes/${id}`, taxData);
export const deleteTax = (id) => API.delete(`/taxes/${id}`);
