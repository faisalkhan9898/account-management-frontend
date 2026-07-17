import API from './axiosInstance';

export const createTransaction = (transactionData) => API.post('/transactions', transactionData);
export const getTransactionsByCustomer = (customerId) => API.get(`/transactions/customer/${customerId}`);
export const deleteTransaction = (id) => API.delete(`/transactions/${id}`);
