"use client";

import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

export function useCurrentUser() {
  const user = useContext(AuthContext);

  if (!user) {
    throw new Error("useCurrentUser must be used inside the authenticated app.");
  }

  return user;
}
