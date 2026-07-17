import { createSlice } from '@reduxjs/toolkit';

const hasToken = () => {
  try {
    return !!sessionStorage.getItem('token');
  } catch {
    return false;
  }
};

const initialState = {
  businesses: [],
  activeBusiness: null,
  loading: hasToken(),
  error: null,
};

const businessSlice = createSlice({
  name: 'business',
  initialState,
  reducers: {
    setBusinesses: (state, action) => {
      state.businesses = action.payload;
      state.loading = false;
    },
    setActiveBusiness: (state, action) => {
      state.activeBusiness = action.payload;
      state.loading = false;
    },
    addBusiness: (state, action) => {
      state.businesses.push(action.payload);
    },
    setLoading: (state) => {
      state.loading = true;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    clearBusiness: (state) => {
      state.businesses = [];
      state.activeBusiness = null;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase('auth/logout', (state) => {
        state.businesses = [];
        state.activeBusiness = null;
        state.loading = false;
        state.error = null;
      })
      .addCase('auth/loginSuccess', (state) => {
        state.businesses = [];
        state.activeBusiness = null;
        state.loading = false;
        state.error = null;
      });
  },
});

export const { setBusinesses, setActiveBusiness, addBusiness, setLoading, setError, clearBusiness } = businessSlice.actions;
export default businessSlice.reducer;

