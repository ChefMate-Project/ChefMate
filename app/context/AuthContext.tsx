"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { usePlanDebug } from "./PlanDebugContext";
import {
  signIn as signInLocal,
  requestSignupOtp as requestSignupOtpLocal,
  requestPasswordResetOtp as requestPasswordResetOtpLocal,
  confirmPasswordReset as confirmPasswordResetLocal,
  activateGoogleSession as activateGoogleSessionLocal,
  deleteCurrentAccount as deleteCurrentAccountLocal,
  onAuthStateChanged,
  signOut,
  type SignupOtpPayload,
  type SignupOtpResponse,
  type PasswordResetRequestPayload,
  type PasswordResetRequestResponse,
  type PasswordResetConfirmPayload,
} from "../lib/backend/auth";
import { auth, db } from "../lib/backend/client";
import { useRouter, usePathname } from "next/navigation"; // Import Next.js router & usePathname
import { ProfileMenu } from "../components/ProfileMenu";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserCircle, faSpoon } from "@fortawesome/free-solid-svg-icons";
import { SpoonHistoryMenu } from "../components/SpoonHistoryMenu";
import { doc, onSnapshot, updateDoc } from "../lib/backend/database";

interface AuthContextType {
  user: any;
  /** Actual session user (for admin check when simulating logged out) */
  realUser: any;
  signIn: () => Promise<void>;
  signInWithUsername: (input: {
    username: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<boolean>;
  requestSignupOtp: (input: SignupOtpPayload) => Promise<SignupOtpResponse | null>;
  signUpWithOtp: (input: {
    username: string;
    name: string;
    email?: string;
    mobile?: string;
    password: string;
    channel: "gmail" | "mobile";
    otp: string;
    rememberMe?: boolean;
  }) => Promise<boolean>;
  requestPasswordReset: (input: PasswordResetRequestPayload) => Promise<PasswordResetRequestResponse | null>;
  confirmPasswordReset: (input: PasswordResetConfirmPayload) => Promise<boolean>;
  completeGoogleSignIn: () => Promise<boolean>;
  logOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  loading: boolean;
  isSigningIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  realUser: null,
  signIn: async () => {},
  signInWithUsername: async () => false,
  requestSignupOtp: async () => null,
  signUpWithOtp: async () => false,
  requestPasswordReset: async () => null,
  confirmPasswordReset: async () => false,
  completeGoogleSignIn: async () => false,
  logOut: async () => {},
  deleteAccount: async () => {},
  loading: true,
  isSigningIn: false,
  authError: null,
  clearAuthError: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const planDebug = usePlanDebug();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSpoonMenuOpen, setIsSpoonMenuOpen] = useState(false);
  const [spoonData, setSpoonData] = useState<any>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const spoonMenuRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      // Redirect to home once authenticated on '/login'
      if (currentUser && pathname === "/login") {
        router.push("/");
      }
    });

    return () => unsubscribe();
  }, [router, pathname]);

  // Subscribe to spoon data updates
  useEffect(() => {
    if (!user) {
      setSpoonData(null);
      return;
    }

    const unsubscribe = onSnapshot(doc(db, "spoonPoints", user.uid), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        // Add read status to transactions if not present
        const transactions = data.transactions?.map((t: any) => ({
          ...t,
          read: t.read ?? false
        })) || [];
        setSpoonData({ ...data, transactions });
      } else {
        setSpoonData({ totalPoints: 0, transactions: [] });
      }
    });

    return () => unsubscribe();
  }, [user]);

  const clearAuthError = () => setAuthError(null);

  const signIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInLocal();
    } catch {
      setAuthError("Local sign-in failed. Check that npm run dev is running.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const signInWithUsername = async (input: {
    username: string;
    password: string;
    rememberMe?: boolean;
  }) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInLocal({ mode: "login", ...input });
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid username or password.");
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const requestSignupOtp = async (input: SignupOtpPayload) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      return await requestSignupOtpLocal(input);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not send verification OTP.");
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signUpWithOtp = async (input: {
    username: string;
    name: string;
    email?: string;
    mobile?: string;
    password: string;
    channel: "gmail" | "mobile";
    otp: string;
    rememberMe?: boolean;
  }) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInLocal({ mode: "signup", ...input });
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Account verification failed. Please try again.");
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const requestPasswordReset = async (input: PasswordResetRequestPayload) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      return await requestPasswordResetOtpLocal(input);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not send password reset OTP.");
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const confirmPasswordReset = async (input: PasswordResetConfirmPayload) => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await confirmPasswordResetLocal(input);
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Password reset failed.");
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const completeGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await activateGoogleSessionLocal();
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not complete Google sign-in.");
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };
  const logOut = async () => {
    try {
      await signOut(auth);
      console.log("User successfully logged out");
      router.push("/login");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const deleteAccount = async () => {
    await deleteCurrentAccountLocal();
    router.replace("/login");
  };

  const toggleProfileMenu = () => {
    setIsProfileMenuOpen((prev) => !prev);
    setIsSpoonMenuOpen(false);
  };

  const toggleSpoonMenu = () => {
    setIsSpoonMenuOpen((prev) => !prev);
    setIsProfileMenuOpen(false);
  };

  const closeProfileMenu = () => {
    setIsProfileMenuOpen(false);
  };

  const closeSpoonMenu = () => {
    setIsSpoonMenuOpen(false);
  };

  const handleTransactionRead = async (transactionId: string) => {
    if (!user || !spoonData) return;

    // Find the transaction and mark it as read
    const updatedTransactions = spoonData.transactions.map((t: any) => {
      // Create the same ID format as in the SpoonHistoryMenu
      const tId = `${t.timestamp.toDate().getTime()}-${t.actionType}-${t.targetId || ''}`;
      if (tId === transactionId) {
        return { ...t, read: true };
      }
      return t;
    });

    // Update local state
    setSpoonData({ ...spoonData, transactions: updatedTransactions });

    // Update database
    try {
      const userPointsRef = doc(db, "spoonPoints", user.uid);
      await updateDoc(userPointsRef, {
        transactions: updatedTransactions
      });
    } catch (error) {
      console.error("Error updating transaction read status:", error);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user || !spoonData) return;

    // Mark all transactions as read
    const updatedTransactions = spoonData.transactions.map((t: any) => ({
      ...t,
      read: true
    }));

    // Update local state
    setSpoonData({ ...spoonData, transactions: updatedTransactions });

    // Update database
    try {
      const userPointsRef = doc(db, "spoonPoints", user.uid);
      await updateDoc(userPointsRef, {
        transactions: updatedTransactions
      });
    } catch (error) {
      console.error("Error marking all transactions as read:", error);
    }
  };

  // Calculate unread notifications count
  const unreadCount = spoonData?.transactions?.filter((t: any) => !t.read).length || 0;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) &&
        (spoonMenuRef.current && !spoonMenuRef.current.contains(event.target as Node))
      ) {
        closeProfileMenu();
        closeSpoonMenu();
      }
    };

    if (isProfileMenuOpen || isSpoonMenuOpen) {
      document.addEventListener("click", handleClickOutside);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [isProfileMenuOpen, isSpoonMenuOpen]);

  const effectiveUser = planDebug?.simulateLoggedOut ? null : user;

  return (
    <AuthContext.Provider value={{ user: effectiveUser, realUser: user, signIn, signInWithUsername, requestSignupOtp, signUpWithOtp, requestPasswordReset, confirmPasswordReset, completeGoogleSignIn, logOut, deleteAccount, loading, isSigningIn, authError, clearAuthError }}>
      {pathname !== "/login" && (
      <div className="fixed top-4 right-8 z-30 flex items-center gap-2">
        {effectiveUser && (
          /* Spoon Menu Button - only shown for authenticated users */
          <button
            onClick={toggleSpoonMenu}
            className="relative w-10 h-10 flex items-center justify-center rounded-xl hover:bg-amber-50 bg-white shadow-md border border-amber-200/80 hover:border-amber-300 hover:shadow-amber-900/5 transition-colors"
          >
            <FontAwesomeIcon icon={faSpoon} className="text-amber-700 text-lg" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>
        )}

        {/* Profile Menu Button - shown for all users */}
        <button
          onClick={toggleProfileMenu}
          className="relative w-10 h-10 flex items-center justify-center rounded-xl hover:bg-amber-50 bg-white shadow-md border border-amber-200/80 hover:border-amber-300 hover:shadow-amber-900/5 transition-colors"
        >
          <FontAwesomeIcon icon={faUserCircle} className="text-amber-700 text-lg" />
        </button>

        {/* Menus */}
        {user && (
          <SpoonHistoryMenu
            isOpen={isSpoonMenuOpen}
            onClose={closeSpoonMenu}
            transactions={spoonData?.transactions || []}
            totalPoints={spoonData?.totalPoints || 0}
            onTransactionRead={handleTransactionRead}
            onMarkAllRead={handleMarkAllRead}
            unreadCount={unreadCount}
          />
        )}

        <ProfileMenu
          isOpen={isProfileMenuOpen}
          onClose={closeProfileMenu}
          onLogout={logOut}
        />
      </div>
      )}

      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
