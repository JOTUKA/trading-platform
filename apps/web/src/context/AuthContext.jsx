import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem("token"));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api("/auth/me", { token })
      .then((d) => setUser(d.user))
      .catch(() => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const authenticate = (d) => {
    localStorage.setItem("token", d.token);
    setUser(d.user);
    setToken(d.token);
  };

  // Returns { requires2fa, challenge } when a second step is needed
  const login = async (email, password, captchaToken) => {
    const d = await api("/auth/login", { method: "POST", body: { email, password, captchaToken } });
    if (d.requires2fa) return d;
    authenticate(d);
    return d;
  };

  const verify2fa = async (challenge, code) =>
    authenticate(await api("/auth/2fa/verify", { method: "POST", body: { challenge, code } }));

  const signup = async (fields) => authenticate(await api("/auth/signup", { method: "POST", body: fields }));

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, verify2fa, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
