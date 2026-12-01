import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api.me().then((u) => { setUser(u); setReady(true); });
    const expired = () => setUser(null);              // api.js fires this when the server rejects the token
    window.addEventListener('auth:expired', expired);
    return () => window.removeEventListener('auth:expired', expired);
  }, []);
  const login = async (email, pw) => setUser(await api.login(email, pw));
  const logout = () => { api.logout(); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}
