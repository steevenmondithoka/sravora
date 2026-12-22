import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  apiRequest,
  onSessionExpired,
  refreshAuthSession,
  setAccessToken,
} from "../services/apiClient.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateSession = useCallback(async () => {
    setLoading(true);
    try {
      const refreshed = await refreshAuthSession();
      if (refreshed?.user) {
        setUser(refreshed.user);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
    });
  }, []);

  // Keep access token fresh silently every 12 minutes while user is signed in
  useEffect(() => {
    if (!user) return undefined;
    const id = setInterval(
      () => {
        refreshAuthSession().then((refreshed) => {
          if (refreshed?.user) {
            setUser(refreshed.user);
          }
        });
      },
      12 * 60 * 1000,
    );
    return () => clearInterval(id);
  }, [user]);

  const login = async (email, password) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
      skipRefresh: true,
    });

    if (res.data?.otpRequired) {
      return {
        otpRequired: true,
        challengeToken: res.data.challengeToken,
        email: res.data.email || email,
        expiresInSeconds: res.data.expiresInSeconds || 600,
      };
    }

    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return {
      otpRequired: false,
      user: res.data.user,
    };
  };

  const verifyLoginOtp = async (
    email,
    challengeToken,
    otp,
    rememberDevice = false,
  ) => {
    const res = await apiRequest("/auth/verify-login-otp", {
      method: "POST",
      body: { email, challengeToken, otp, rememberDevice },
      skipRefresh: true,
    });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  };

  const resendLoginOtp = async (email, challengeToken) => {
    const res = await apiRequest("/auth/resend-login-otp", {
      method: "POST",
      body: { email, challengeToken },
      skipRefresh: true,
    });
    return res.data;
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        skipRefresh: true,
      });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const logoutAll = async () => {
    try {
      await apiRequest("/auth/logout-all", { method: "POST" });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const refreshUser = async () => {
    const res = await apiRequest("/auth/me");
    setUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        verifyLoginOtp,
        resendLoginOtp,
        logout,
        logoutAll,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}
