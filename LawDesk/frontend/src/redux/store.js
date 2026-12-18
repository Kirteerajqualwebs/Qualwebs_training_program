import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/redux/features/auth/authSlice";

// Create one store per app instance, which is safe for Next.js rendering.
export const makeStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
    },
  });
