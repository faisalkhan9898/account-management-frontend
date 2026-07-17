import { createSlice } from '@reduxjs/toolkit';

// Helper to get item from sessionStorage only
const getStorageItem = (key) => {
  return sessionStorage.getItem(key);
};

const initialState = {
  user: JSON.parse(getStorageItem('user')) || null,
  token: getStorageItem('token'),
  isAuthenticated: !!getStorageItem('token'),
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setLoading: (state) => {
      state.loading = true;
    },
    loginSuccess: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.loading = false;
      state.error = null;

      // Clean up localStorage completely
      try {
        localStorage.clear();
      } catch (e) {
        console.warn('Could not clear localStorage');
      }

      try {
        sessionStorage.setItem('token', action.payload.token);
        sessionStorage.setItem('user', JSON.stringify(action.payload.user));
        console.log('Token saved to SessionStorage');
      } catch (e) {
        console.error('SessionStorage blocked by browser!');
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;

      // Clean up both storages
      try {
        localStorage.clear();
      } catch (e) {}
      
      try {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
      } catch (e) {}
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setLoading, loginSuccess, logout, setError } = authSlice.actions;
export default authSlice.reducer;
