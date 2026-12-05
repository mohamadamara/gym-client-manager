import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  loading: true,
  demo: false,
  startDemo: () => {},
  stopDemo: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
