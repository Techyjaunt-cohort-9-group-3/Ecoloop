import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest, getToken, setToken } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setAuthToken] = useState(() => getToken());
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const existingToken = getToken();
    if (!existingToken) {
      setAuthToken(null);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest("/auth/me");
      setAuthToken(existingToken);
      setUser(data.user || data.data || data);
    } catch {
      setToken(null);
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const applySession = (data) => {
    const nextToken = data.token || data.data?.token || null;
    const nextUser = data.user || data.data?.user || null;
    if (nextToken) {
      setToken(nextToken);
      setAuthToken(nextToken);
    }
    if (nextUser) {
      setUser(nextUser);
    }
    return data;
  };

  const login = async ({ email, password, rememberMe = false }) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, rememberMe }),
    });
    return applySession(data);
  };

  const register = async ({
    fullName,
    email,
    password,
    role,
    rememberMe = false,
  }) => {
    const payload = { fullName, email, password, rememberMe };
    if (role) payload.role = role;

    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return applySession(data);
  };

  const selectRole = async (role) => {
    const data = await apiRequest("/auth/role", {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
    if (data.user) {
      setUser(data.user);
    } else {
      setUser((prev) => (prev ? { ...prev, role } : prev));
    }
    return data;
  };

  const updateProfile = async (profileFields) => {
    const data = await apiRequest("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(profileFields),
    });
    if (data.user) {
      setUser(data.user);
    } else {
      setUser((prev) => (prev ? { ...prev, ...profileFields } : prev));
    }
    return data;
  };

  // Adopt a JWT issued outside the login form (e.g. the Google OAuth redirect).
  const loginWithToken = async (nextToken) => {
    setToken(nextToken);
    try {
      const data = await apiRequest("/auth/me");
      setAuthToken(nextToken);
      setUser(data.user);
      return data;
    } catch (err) {
      setToken(null);
      setAuthToken(null);
      setUser(null);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Clear local session even if token was already expired/invalid
    } finally {
      setToken(null);
      setAuthToken(null);
      setUser(null);
      localStorage.removeItem("ecoloop_role");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        loginWithToken,
        register,
        selectRole,
        updateProfile,
        logout,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
};

export default AuthContext;
