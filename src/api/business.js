import API from './axiosInstance';

export const createBusiness = (businessData) => API.post('/businesses', businessData);
export const getMyBusinesses = () => API.get('/businesses');
export const updateBusiness = (id, businessData) => API.put(`/businesses/${id}`, businessData);
