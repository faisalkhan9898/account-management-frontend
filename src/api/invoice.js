import API from './axiosInstance';

export const createInvoice = (invoiceData) => API.post('/invoices', invoiceData);
export const getInvoicesByBusiness = (businessId) => API.get(`/invoices/business/${businessId}`);
export const getInvoiceById = (id) => API.get(`/invoices/${id}`);
export const payInvoice = (id, paymentData) => API.post(`/invoices/${id}/pay`, paymentData);
export const getPaymentsByBusiness = (businessId) => API.get(`/invoices/business/${businessId}/payments`);
