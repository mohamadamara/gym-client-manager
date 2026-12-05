import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/firebase";
import { DEMO_USER, isDemo, setDemo } from "../services/demo";
import { AuthContext } from "./auth";

// Firebase restores the session asynchronously, so pages wait for this
// instead of reading auth.currentUser directly (which is null right after a refresh).
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demo, setDemoState] = useState(isDemo);

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
  }, []);

  const startDemo = () => {
    setDemo(true);
    setDemoState(true);
  };

  const stopDemo = () => {
    setDemo(false);
    setDemoState(false);
  };

  const value = demo
    ? { user: DEMO_USER, loading: false, demo, startDemo, stopDemo }
    : { user, loading, demo, startDemo, stopDemo };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
