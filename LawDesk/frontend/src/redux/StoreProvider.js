"use client";

import { Provider } from "react-redux";
import { useState } from "react";
import { makeStore } from "@/redux/store";

// Next.js server components can render this client provider around the app.
export default function StoreProvider({ children }) {
  const [store] = useState(makeStore);

  return <Provider store={store}>{children}</Provider>;
}
