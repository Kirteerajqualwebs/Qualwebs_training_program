import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  isLoadingUser: true,
  authError: "",
  isLoggingOut: false,
};

// Reducers describe synchronous state changes; API requests stay in components
// and service files as requested.
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
    },
    setIsLoadingUser(state, action) {
      state.isLoadingUser = action.payload;
    },
    setAuthError(state, action) {
      state.authError = action.payload;
    },
    setIsLoggingOut(state, action) {
      state.isLoggingOut = action.payload;
    },
  },
});

export const {
  setUser,
  setIsLoadingUser,
  setAuthError,
  setIsLoggingOut,
} = authSlice.actions;

export default authSlice.reducer;
