import axiosInstance from './axiosInstance';

export const createItem = (itemData) => {
  return axiosInstance.post('/items', itemData);
};

export const getItemsByBusiness = (businessId) => {
  return axiosInstance.get(`/items/business/${businessId}`);
};

export const updateItem = (id, itemData) => {
  return axiosInstance.put(`/items/${id}`, itemData);
};

export const getItemById = (id) => {
  return axiosInstance.get(`/items/${id}`);
};

export const deleteItem = (id) => {
  return axiosInstance.delete(`/items/${id}`);
};
