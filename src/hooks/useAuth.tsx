import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import {
  auth,
  googleProvider,
} from "@/integrations/firebase/client";
import {
  User,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from "firebase/auth";

interface AuthContextType {
  session: any; // Keep this for compatibility
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  signOut: async () => {},
  getToken: async () => "",
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("=== useAuth.tsx signInWithGoogle Error ===");
      console.error("Error Code:", error.code);
      console.error("Error Message:", error.message);
      console.error("Error Stack:", error.stack);
      console.error("Full Error Object:", error);
      throw error; // Re-throw to let LoginPage handle the toast
    }
  };

  const getToken = async () => {
    if (!user) {
      throw new Error("Not authenticated");
    }
    const token = await user.getIdToken();
    return token;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        session: user,
        user,
        loading,
        signInWithGoogle,
        signOut,
        getToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
