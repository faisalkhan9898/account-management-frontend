import API from './axiosInstance';

export const createCustomer = (customerData) => API.post('/customers', customerData);
export const getCustomersByBusiness = (businessId) => API.get(`/customers/business/${businessId}`);
export const getCustomerById = (id) => API.get(`/customers/${id}`);
export const updateCustomer = (id, customerData) => API.put(`/customers/${id}`, customerData);
export const deleteCustomer = (id) => API.delete(`/customers/${id}`);
