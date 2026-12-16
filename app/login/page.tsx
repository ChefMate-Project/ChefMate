"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faAt,
  faBolt,
  faChartPie,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faEnvelope,
  faEye,
  faEyeSlash,
  faFireFlameCurved,
  faKey,
  faLock,
  faMobileScreenButton,
  faPause,
  faPlay,
  faRotateRight,
  faScaleBalanced,
  faSpinner,
  faUser,
  faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import { LoginStudioReel } from "../components/LoginStudioReel";
import { useAuth } from "../context/AuthContext";

type ViewMode = "login" | "signup" | "forgot";
type OtpChannel = "mobile" | "gmail";
type SignupStep = "choose" | "details" | "otp";
type ForgotStep = "identify" | "verify";

const KITCHEN_SHOWCASE = [
  {
    id: "pantry",
    tab: "Pantry Magic",
    icon: faUtensils,
    dish: "Smoky Paneer Tikka Masala",
    time: "25 min",
    servings: "2 servings",
    calories: "420 kcal",
    protein: "24g protein",
    tags: ["Paneer", "Tomatoes", "Kasuri Methi", "Garam Masala"],
    tip: "ChefMate turns leftover fridge items into authentic Indian meals in seconds.",
  },
  {
    id: "scaling",
    tab: "Spice Scaling",
    icon: faScaleBalanced,
    dish: "Homestyle Dal Tadka",
    time: "30 min",
    servings: "6 servings (3×)",
    calories: "290 kcal",
    protein: "16g protein",
    tags: ["Toor Dal", "3 tsp Jeera", "6 Garlic Cloves", "Desi Ghee"],
    tip: "Hosting family? Spice ratios and prep quantities auto-scale with zero guesswork.",
  },
  {
    id: "macros",
    tab: "Macro Balance",
    icon: faChartPie,
    dish: "Masala Oats & Moong Chilla",
    time: "15 min",
    servings: "1 serving",
    calories: "340 kcal",
    protein: "21g protein",
    tags: ["Moong Dal", "Rolled Oats", "Spinach", "Green Chili"],
    tip: "Log meals in one tap and watch daily calories, protein, carbs, and fats update live.",
  },
] as const;

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) return { score: 0, label: "", barClass: "bg-gray-200" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", barClass: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", barClass: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", barClass: "bg-lime-500" };
  return { score: 4, label: "Strong", barClass: "bg-emerald-600" };
}

function formatTimer(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isValidUsernameFormat(value: string) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value.trim().replace(/^@+/, ""));
}

function isValidGmail(value: string) {
  return /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/i.test(value.trim());
}

function isValidMobile(value: string) {
  const cleaned = value.replace(/[\s\-().]/g, "");
  return (
    /^[6-9]\d{9}$/.test(cleaned) ||
    /^0[6-9]\d{9}$/.test(cleaned) ||
    /^91[6-9]\d{9}$/.test(cleaned) ||
    /^\+[1-9]\d{9,14}$/.test(cleaned)
  );
}

function extractMobileDigitsCount(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length > 10) return digits.slice(2).length;
  return digits.length;
}

export default function LoginPage() {
  const {
    signInWithUsername,
    requestSignupOtp,
    signUpWithOtp,
    requestPasswordReset,
    confirmPasswordReset,
    completeGoogleSignIn,
    isSigningIn,
    authError,
    clearAuthError,
  } = useAuth();

  const [view, setView] = useState<ViewMode>("login");
  const [signupStep, setSignupStep] = useState<SignupStep>("choose");
  const [forgotStep, setForgotStep] = useState<ForgotStep>("identify");
  const [otpChannel, setOtpChannel] = useState<OtpChannel>("mobile");
  const [activeShowcase, setActiveShowcase] = useState(0);
  const [isReelPlaying, setIsReelPlaying] = useState(true);

  // Sign In fields
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Create Account fields
  const [signupUsername, setSignupUsername] = useState("");
  const [name, setName] = useState("");
  const [gmail, setGmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password fields
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [resetChannel, setResetChannel] = useState<OtpChannel>("mobile");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Shared OTP state + live timers
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [maskedTarget, setMaskedTarget] = useState("");
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Handle Google OAuth redirect back to /login
  useEffect(() => {
    try {
      localStorage.removeItem("chefmate_remembered_username");
      const params = new URLSearchParams(window.location.search);
      const googleStatus = params.get("google");
      const googleErr = params.get("google_error");
      if (googleStatus === "success") {
        window.history.replaceState({}, "", "/login");
        void completeGoogleSignIn();
      } else if (googleErr) {
        setFormError(googleErr);
        window.history.replaceState({}, "", "/login");
      }
    } catch {
      // Ignore URL/storage access failures
    }
  }, [completeGoogleSignIn]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  // OTP validity countdown timer (05:00 -> 00:00)
  useEffect(() => {
    const onOtpScreen =
      (view === "signup" && signupStep === "otp") ||
      (view === "forgot" && forgotStep === "verify");
    if (!onOtpScreen || otpExpiresIn <= 0) return;
    const t = setTimeout(() => setOtpExpiresIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [view, signupStep, forgotStep, otpExpiresIn]);

  useEffect(() => {
    if ((view === "signup" && signupStep === "otp") || (view === "forgot" && forgotStep === "verify")) {
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    }
  }, [view, signupStep, forgotStep]);

  useEffect(() => {
    if (!isReelPlaying) return;
    const timer = window.setInterval(() => {
      setActiveShowcase((prev) => (prev + 1) % KITCHEN_SHOWCASE.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isReelPlaying]);

  const currentShowcase = KITCHEN_SHOWCASE[activeShowcase];
  const displayError = formError || authError;
  const strength = useMemo(() => getPasswordStrength(signupPassword), [signupPassword]);
  const usernameValid = signupUsername.trim().length > 0 && isValidUsernameFormat(signupUsername);
  const gmailValid = gmail.trim().length > 0 && isValidGmail(gmail);
  const mobileValid = mobile.trim().length > 0 && isValidMobile(mobile);
  const mobileDigits = extractMobileDigitsCount(mobile);

  const clearOtpState = () => {
    setOtpDigits(["", "", "", "", "", ""]);
    setMaskedTarget("");
    setOtpExpiresIn(0);
    setResendSeconds(0);
    setFormError(null);
    clearAuthError();
  };

  const switchView = (nextView: ViewMode) => {
    setView(nextView);
    setSuccessNotice(null);
    setLoginUsername("");
    setLoginPassword("");
    setSignupUsername("");
    setName("");
    setGmail("");
    setMobile("");
    setSignupPassword("");
    setConfirmPassword("");
    if (nextView === "signup") {
      setSignupStep("choose");
    }
    if (nextView === "forgot") {
      setForgotStep("identify");
    }
    clearOtpState();
  };

  const handleChooseSignupChannel = (channel: OtpChannel) => {
    setOtpChannel(channel);
    setSignupUsername("");
    setName("");
    setGmail("");
    setMobile("");
    setSignupPassword("");
    setConfirmPassword("");
    setFormError(null);
    clearAuthError();
    setSignupStep("details");
  };

  // SIGN IN: Username + Password
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessNotice(null);
    clearAuthError();

    const cleanUser = loginUsername.trim().replace(/^@+/, "");
    if (!cleanUser) {
      setFormError("Please enter your username.");
      return;
    }
    if (!loginPassword) {
      setFormError("Please enter your password.");
      return;
    }

    await signInWithUsername({
      username: cleanUser,
      password: loginPassword,
      rememberMe: false,
    });
  };

  // SIGN UP STEP 2 -> STEP 3: Validate details, send OTP automatically, and open OTP page
  const handleSendSignupOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError(null);
    setSuccessNotice(null);
    clearAuthError();

    const cleanUsername = signupUsername.trim().replace(/^@+/, "");
    const cleanName = name.trim();
    const cleanGmail = gmail.trim();
    const cleanMobile = mobile.trim();

    if (otpChannel === "mobile" && (!cleanMobile || !isValidMobile(cleanMobile))) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (otpChannel === "gmail" && (!cleanGmail || !isValidGmail(cleanGmail))) {
      setFormError("Please enter a valid @gmail.com address.");
      return;
    }
    if (cleanName.length < 2) {
      setFormError("Please enter your Chef Name (at least 2 characters).");
      return;
    }
    if (!isValidUsernameFormat(cleanUsername)) {
      setFormError("Username must be 3–20 characters (letters, numbers, or underscores).");
      return;
    }
    if (signupPassword.length < 8) {
      setFormError("Password must be at least 8 characters long.");
      return;
    }
    if (signupPassword !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    const res = await requestSignupOtp({
      username: cleanUsername,
      name: cleanName,
      email: otpChannel === "gmail" ? cleanGmail : undefined,
      mobile: otpChannel === "mobile" ? cleanMobile : undefined,
      channel: otpChannel,
    });

    if (!res?.sent) return;

    setMaskedTarget(res.maskedTarget);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpExpiresIn(res.expiresInSeconds || 300);
    setResendSeconds(30);
    setSignupStep("otp");
  };

  // SIGN UP STEP 3: Verify OTP & Create Account
  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearAuthError();

    if (otpExpiresIn <= 0) {
      setFormError("Your OTP timer expired. Please click Resend OTP.");
      return;
    }

    const code = otpDigits.join("");
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      setFormError("Please enter all 6 digits of your OTP.");
      return;
    }

    await signUpWithOtp({
      username: signupUsername.trim().replace(/^@+/, ""),
      name: name.trim(),
      email: otpChannel === "gmail" ? gmail.trim() : undefined,
      mobile: otpChannel === "mobile" ? mobile.trim() : undefined,
      password: signupPassword,
      channel: otpChannel,
      otp: code,
      rememberMe: false,
    });
  };

  // FORGOT PASSWORD STEP 1: Send Reset OTP
  const handleSendResetOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError(null);
    setSuccessNotice(null);
    clearAuthError();

    if (!resetIdentifier.trim()) {
      setFormError("Please enter your username, Gmail, or mobile number.");
      return;
    }

    const res = await requestPasswordReset({
      identifier: resetIdentifier.trim(),
      channel: resetChannel,
    });

    if (!res?.sent) return;

    setMaskedTarget(res.maskedTarget);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpExpiresIn(res.expiresInSeconds || 300);
    setResendSeconds(30);
    setForgotStep("verify");
  };

  // FORGOT PASSWORD STEP 2: Verify OTP & Update Password
  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearAuthError();

    if (otpExpiresIn <= 0) {
      setFormError("Your OTP timer expired. Please click Resend OTP.");
      return;
    }
    const code = otpDigits.join("");
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      setFormError("Please enter all 6 digits of your OTP.");
      return;
    }
    if (newPassword.length < 8) {
      setFormError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFormError("New passwords do not match.");
      return;
    }

    const ok = await confirmPasswordReset({
      identifier: resetIdentifier.trim(),
      channel: resetChannel,
      otp: code,
      newPassword,
    });

    if (ok) {
      setNewPassword("");
      setConfirmNewPassword("");
      switchView("login");
      setSuccessNotice("Password updated! Sign in with your username and new password.");
    }
  };

  const handleGoogleAuth = () => {
    setFormError(null);
    clearAuthError();
    window.location.href = "/api/auth/google";
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, "");
    if (!digitsOnly) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }

    if (digitsOnly.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 6 && index + i < 6; i++) {
        next[index + i] = digitsOnly[i] || "";
      }
      setOtpDigits(next);
      const focusIdx = Math.min(index + digitsOnly.length, 5);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly[0];
    setOtpDigits(next);
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fff7e6] via-[#fffbeb] to-[#ffedd5] px-4 py-14 sm:px-6 lg:px-8 overflow-hidden">
      {/* Ambient spice & kitchen glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-orange-300/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: "radial-gradient(#92400e 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[2rem] overflow-hidden bg-white/95 backdrop-blur-md shadow-[0_24px_70px_-15px_rgba(120,53,15,0.25)] border border-amber-200/90">
        {/* Left Creative Culinary Video Showcase */}
        <section className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#2b1407] text-amber-50 p-9 relative overflow-hidden">
          <div className="absolute inset-0 z-0">
            <LoginStudioReel activeScene={activeShowcase} isPlaying={isReelPlaying} />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-24 z-10 rounded-full bg-black/35 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-medium text-amber-100 animate-slow-bounce"
          >
            🌶️ Masala Magic
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-7 bottom-24 z-10 rounded-full bg-emerald-950/60 backdrop-blur-md border border-emerald-300/30 px-3 py-1 text-[11px] font-medium text-emerald-100"
          >
            🥗 Smart Macros
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2 mb-7">
              <div className="inline-flex items-center gap-3 rounded-2xl bg-black/35 backdrop-blur-md border border-white/20 px-3.5 py-2 shadow-lg shadow-black/20">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center p-1 shadow-inner">
                  <Image
                    src="/chefmate-logo.png"
                    alt="ChefMate Logo"
                    width={36}
                    height={36}
                    className="object-contain"
                  />
                </div>
                <div>
                  <div className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
                    ChefMate
                    <FontAwesomeIcon icon={faFireFlameCurved} className="text-amber-400 text-xs" />
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-amber-200/90">
                    AI Kitchen Studio
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsReelPlaying((p) => !p)}
                title={isReelPlaying ? "Pause culinary reel" : "Play culinary reel"}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-amber-100 transition-colors"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isReelPlaying ? "bg-amber-400 animate-pulse" : "bg-amber-200/40"
                  }`}
                />
                <FontAwesomeIcon icon={isReelPlaying ? faPause : faPlay} className="text-[10px]" />
                <span>{isReelPlaying ? "Studio Reel" : "Paused"}</span>
              </button>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight text-white drop-shadow-sm mb-3">
              Turn everyday ingredients into chef-level meals.
            </h1>
            <p className="text-sm text-amber-100/90 leading-relaxed mb-6 drop-shadow-sm">
              Sign in with your <span className="text-amber-200 font-semibold">Username &amp; Password</span> or <span className="text-amber-200 font-semibold">Google</span>. New accounts verify automatically via Mobile or Gmail OTP.
            </p>

            {/* Interactive Recipe Preview Card synced with Video Reel */}
            <div className="rounded-2xl bg-black/45 backdrop-blur-md border border-white/20 p-4 shadow-2xl">
              <div className="flex gap-1.5 mb-3">
                {KITCHEN_SHOWCASE.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveShowcase(idx)}
                    className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all ${
                      activeShowcase === idx
                        ? "bg-amber-500 text-amber-950 shadow-sm"
                        : "bg-white/10 text-amber-100/85 hover:bg-white/20"
                    }`}
                  >
                    <FontAwesomeIcon icon={item.icon} className="mr-1" />
                    {item.tab}
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-black/30 border border-white/15 p-3.5 transition-all">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                      Live Recipe Preview
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">{currentShowcase.dish}</div>
                  </div>
                  <span className="rounded-full bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[10px] font-semibold text-amber-200 whitespace-nowrap">
                    {currentShowcase.time}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {currentShowcase.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-amber-50 border border-white/15"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-amber-200/90 pt-2 border-t border-white/15">
                  <span>{currentShowcase.servings}</span>
                  <span>
                    {currentShowcase.calories} · {currentShowcase.protein}
                  </span>
                </div>
              </div>

              {/* Scene reel indicators */}
              <div className="mt-3 flex items-center gap-1.5">
                {KITCHEN_SHOWCASE.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveShowcase(idx)}
                    aria-label={`Show ${item.tab}`}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                  >
                    <span
                      className={`block h-full rounded-full transition-all duration-500 ${
                        activeShowcase === idx ? "w-full bg-amber-400" : "w-0 bg-amber-400/50"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-amber-100/85 mt-3 leading-relaxed">
                <FontAwesomeIcon icon={faBolt} className="text-amber-400 mr-1.5" />
                {currentShowcase.tip}
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-white/20 flex items-center justify-between text-xs text-amber-200/90">
            <span>Google · Mobile OTP · Gmail OTP</span>
            <span>Cook Smart · Eat Better</span>
          </div>
        </section>

        {/* Right Auth Panel */}
        <section className="lg:col-span-7 p-6 sm:p-10 lg:p-11 flex flex-col justify-center bg-white">
          {/* Mobile Brand Video Header */}
          <div className="relative w-full h-28 rounded-2xl overflow-hidden lg:hidden mb-5 shadow-md border border-amber-200/80">
            <LoginStudioReel activeScene={activeShowcase} isPlaying={isReelPlaying} />
            <div className="relative z-10 h-full px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-50/95 border border-amber-200 flex items-center justify-center p-1.5 shadow-sm">
                  <Image
                    src="/chefmate-logo.png"
                    alt="ChefMate Logo"
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
                <div>
                  <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                    ChefMate
                    <FontAwesomeIcon icon={faFireFlameCurved} className="text-amber-400 text-xs" />
                  </span>
                  <span className="text-[11px] font-medium text-amber-200 block">
                    {currentShowcase.dish}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReelPlaying((p) => !p)}
                className="rounded-full bg-black/45 border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-amber-100"
              >
                <FontAwesomeIcon icon={isReelPlaying ? faPause : faPlay} className="mr-1 text-[10px]" />
                {isReelPlaying ? "Reel" : "Paused"}
              </button>
            </div>
          </div>

          <div className="max-w-md w-full mx-auto">
            {/* Heading */}
            <div className="mb-6 text-center">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {view === "login"
                  ? "Sign In to ChefMate"
                  : view === "forgot"
                  ? forgotStep === "identify"
                    ? "Forgot your password?"
                    : "Reset your password"
                  : signupStep === "choose"
                  ? "Create Account"
                  : signupStep === "details"
                  ? otpChannel === "mobile"
                    ? "Continue with Mobile No."
                    : "Continue with Gmail"
                  : "Verify OTP"}
              </h2>
              <p className="text-sm text-gray-500 mt-1.5">
                {view === "login"
                  ? "Or use your username & password"
                  : view === "forgot"
                  ? forgotStep === "identify"
                    ? "Enter your account details and choose where to receive a reset OTP."
                    : `OTP automatically sent to ${maskedTarget}`
                  : signupStep === "choose"
                  ? "Choose how you want to verify your new ChefMate account"
                  : signupStep === "details"
                  ? `Enter your ${otpChannel === "mobile" ? "Mobile No." : "Gmail"}, username, and password`
                  : `OTP automatically sent to ${maskedTarget}`}
              </p>
            </div>

            {/* Success Banner */}
            {successNotice && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                <FontAwesomeIcon icon={faCircleCheck} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>{successNotice}</span>
              </div>
            )}

            {/* Error Alert */}
            {displayError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <FontAwesomeIcon icon={faCircleExclamation} className="mt-0.5 shrink-0 text-red-500" />
                <span>{displayError}</span>
              </div>
            )}

            {/* ================= VIEW 1: SIGN IN ================= */}
            {view === "login" && (
              <div className="space-y-4">
                <form key="login-form" onSubmit={handleLoginSubmit} noValidate autoComplete="off" className="space-y-3.5">
                  <div>
                    <label htmlFor="login-username" className="sr-only">
                      Username
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                        <FontAwesomeIcon icon={faAt} className="text-sm" />
                      </span>
                      <input
                        id="login-username"
                        type="text"
                        name="login-username"
                        autoComplete="off"
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        placeholder="Username"
                        disabled={isSigningIn}
                        className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-5 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-password" className="sr-only">
                      Password
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                        <FontAwesomeIcon icon={faLock} className="text-sm" />
                      </span>
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        name="login-password"
                        autoComplete="new-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Password"
                        disabled={isSigningIn}
                        className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-12 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-amber-700 transition-colors"
                      >
                        <FontAwesomeIcon icon={showLoginPassword ? faEyeSlash : faEye} className="text-sm" />
                      </button>
                    </div>
                  </div>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => switchView("forgot")}
                      className="text-sm text-gray-600 hover:text-amber-700 transition-colors"
                    >
                      Forgot your password?
                    </button>
                  </div>

                  <div className="pt-1 flex justify-center">
                    <button
                      type="submit"
                      disabled={isSigningIn}
                      className="w-full flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3.5 px-6 shadow-md shadow-amber-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                    >
                      {isSigningIn ? (
                        <>
                          <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                          <span>Signing In...</span>
                        </>
                      ) : (
                        <span>Sign In</span>
                      )}
                    </button>
                  </div>
                </form>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-wider">
                    <span className="bg-white px-3 text-gray-400 font-medium">or</span>
                  </div>
                </div>

                {/* Sign in with Google */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isSigningIn}
                  className="w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 py-3 px-4 text-sm font-medium text-gray-700 shadow-sm transition-colors disabled:opacity-60"
                >
                  <GoogleLogo />
                  <span>Sign in with Google</span>
                </button>

                <p className="text-center text-sm text-gray-500 pt-2">
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchView("signup")}
                    className="font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2"
                  >
                    Sign up
                  </button>
                </p>
              </div>
            )}

            {/* ================= VIEW 2: FORGOT PASSWORD ================= */}
            {view === "forgot" && forgotStep === "identify" && (
              <form onSubmit={handleSendResetOtp} noValidate className="space-y-4">
                <div>
                  <label htmlFor="reset-identifier" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Username, Gmail, or Mobile No.
                  </label>
                  <input
                    id="reset-identifier"
                    type="text"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="e.g., aarav_chef or name@gmail.com"
                    disabled={isSigningIn}
                    className="w-full rounded-full border border-gray-200 bg-gray-50/80 px-5 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                    Send reset OTP to
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setResetChannel("mobile")}
                      className={`flex items-center justify-center gap-2 rounded-full border py-2.5 px-3 text-sm font-semibold transition-all ${
                        resetChannel === "mobile"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20"
                          : "border-gray-200 bg-white text-gray-600 hover:border-amber-300"
                      }`}
                    >
                      <FontAwesomeIcon icon={faMobileScreenButton} />
                      <span>Mobile No.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetChannel("gmail")}
                      className={`flex items-center justify-center gap-2 rounded-full border py-2.5 px-3 text-sm font-semibold transition-all ${
                        resetChannel === "gmail"
                          ? "border-red-400 bg-red-50 text-red-900 ring-2 ring-red-400/20"
                          : "border-gray-200 bg-white text-gray-600 hover:border-amber-300"
                      }`}
                    >
                      <FontAwesomeIcon icon={faEnvelope} />
                      <span>Gmail</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3.5 px-6 shadow-md transition-all disabled:opacity-60"
                >
                  {isSigningIn ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                      <span>Sending Reset OTP...</span>
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faKey} className="text-sm" />
                      <span>Send Reset OTP</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => switchView("login")}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-amber-700"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </form>
            )}

            {view === "forgot" && forgotStep === "verify" && (
              <form onSubmit={handleConfirmReset} noValidate className="space-y-4">
                {/* Live OTP Validity Timer */}
                <div
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    otpExpiresIn > 0
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faClock} />
                    {otpExpiresIn > 0
                      ? `OTP valid for ${formatTimer(otpExpiresIn)}`
                      : "OTP expired — request a new one"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep("identify");
                      clearOtpState();
                    }}
                    className="underline underline-offset-2 hover:text-amber-950"
                  >
                    Change
                  </button>
                </div>

                {/* 6-Digit OTP */}
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      value={digit}
                      aria-label={`Reset OTP digit ${idx + 1}`}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      disabled={isSigningIn}
                      className="h-12 w-full rounded-xl border-2 border-amber-200 bg-white text-center font-mono text-lg font-bold text-gray-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                  ))}
                </div>

                <div className="flex justify-end text-xs">
                  <button
                    type="button"
                    disabled={resendSeconds > 0 || isSigningIn}
                    onClick={() => handleSendResetOtp()}
                    className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 disabled:text-gray-400"
                  >
                    <FontAwesomeIcon icon={faRotateRight} />
                    <span>{resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend OTP"}</span>
                  </button>
                </div>

                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                    <FontAwesomeIcon icon={faLock} className="text-sm" />
                  </span>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 characters)"
                    disabled={isSigningIn}
                    className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-12 py-3 text-sm text-gray-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-amber-700"
                  >
                    <FontAwesomeIcon icon={showNewPassword ? faEyeSlash : faEye} className="text-sm" />
                  </button>
                </div>

                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                    <FontAwesomeIcon icon={faLock} className="text-sm" />
                  </span>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    disabled={isSigningIn}
                    className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-5 py-3 text-sm text-gray-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn || otpExpiresIn <= 0}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3.5 px-6 shadow-md transition-all disabled:opacity-50"
                >
                  {isSigningIn ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Verify OTP &amp; Reset Password</span>
                  )}
                </button>
              </form>
            )}

            {/* ================= VIEW 3: CREATE ACCOUNT STEP 1 (CHOOSE METHOD + GOOGLE) ================= */}
            {view === "signup" && signupStep === "choose" && (
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => handleChooseSignupChannel("mobile")}
                  className="w-full flex items-center justify-between rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-400 px-5 py-4 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                      <FontAwesomeIcon icon={faMobileScreenButton} />
                    </span>
                    <div>
                      <div className="text-sm font-bold text-gray-900">Continue with Mobile No.</div>
                      <div className="text-xs text-gray-500">Verify with SMS OTP on your phone</div>
                    </div>
                  </div>
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    className="text-emerald-600 group-hover:translate-x-1 transition-transform"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => handleChooseSignupChannel("gmail")}
                  className="w-full flex items-center justify-between rounded-2xl border-2 border-red-200 bg-red-50/40 hover:bg-red-50 hover:border-red-400 px-5 py-4 text-left transition-all group"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500 text-white shadow-sm">
                      <FontAwesomeIcon icon={faEnvelope} />
                    </span>
                    <div>
                      <div className="text-sm font-bold text-gray-900">Continue with Gmail</div>
                      <div className="text-xs text-gray-500">Verify with Email OTP on your Gmail</div>
                    </div>
                  </div>
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    className="text-red-500 group-hover:translate-x-1 transition-transform"
                  />
                </button>

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-wider">
                    <span className="bg-white px-3 text-gray-400 font-medium">or</span>
                  </div>
                </div>

                {/* Sign up with Google */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isSigningIn}
                  className="w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 py-3 px-4 text-sm font-medium text-gray-700 shadow-sm transition-colors disabled:opacity-60"
                >
                  <GoogleLogo />
                  <span>Sign up with Google</span>
                </button>

                <p className="text-center text-sm text-gray-500 pt-2">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchView("login")}
                    className="font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            )}

            {/* ================= VIEW 3: CREATE ACCOUNT STEP 2 (DETAILS + AUTO SEND OTP) ================= */}
            {view === "signup" && signupStep === "details" && (
              <form key={`signup-${otpChannel}`} onSubmit={handleSendSignupOtp} noValidate autoComplete="off" className="space-y-3.5">
                <div className="flex items-center justify-between text-xs mb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSignupStep("choose");
                      clearOtpState();
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="text-[10px]" />
                    Change option
                  </button>
                  <span className="font-medium text-gray-400">Step 2 of 3</span>
                </div>

                {otpChannel === "mobile" ? (
                  <div>
                    <div className="flex items-center justify-between mb-1 px-1">
                      <label htmlFor="signup-mobile" className="text-xs font-semibold text-gray-700">
                        Mobile Number
                      </label>
                      {mobile.trim().length > 0 && (
                        <span className={`text-[11px] font-medium ${mobileValid ? "text-emerald-600" : "text-amber-700"}`}>
                          {mobileValid ? "Valid number" : `${mobileDigits}/10 digits`}
                        </span>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <span className="inline-flex items-center gap-1.5 rounded-l-full border border-r-0 border-gray-200 bg-emerald-50/70 pl-4 pr-3 py-3 text-sm font-semibold text-emerald-900">
                        +91
                      </span>
                      <input
                        id="signup-mobile"
                        name="signup-phone-number"
                        type="tel"
                        inputMode="tel"
                        autoComplete="off"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="98765 43210"
                        disabled={isSigningIn}
                        className="w-full rounded-r-full border border-gray-200 bg-gray-50/80 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1 px-1">
                      <label htmlFor="signup-gmail" className="text-xs font-semibold text-gray-700">
                        Your Email
                      </label>
                      {gmail.trim().length > 0 && (
                        <span className={`text-[11px] font-medium ${gmailValid ? "text-emerald-600" : "text-amber-700"}`}>
                          {gmailValid ? "Valid email" : "Must end with @gmail.com"}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-red-500/80">
                        <FontAwesomeIcon icon={faEnvelope} className="text-sm" />
                      </span>
                      <input
                        id="signup-gmail"
                        name="signup-email-address"
                        type="email"
                        autoComplete="off"
                        value={gmail}
                        onChange={(e) => setGmail(e.target.value)}
                        placeholder="xyz@gmail.com"
                        disabled={isSigningIn}
                        className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-5 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-red-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-400/20"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-name" className="sr-only">
                      Chef Name
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                        <FontAwesomeIcon icon={faUser} className="text-xs" />
                      </span>
                      <input
                        id="signup-name"
                        name="signup-chef-name"
                        type="text"
                        autoComplete="off"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Chef Name"
                        disabled={isSigningIn}
                        className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                        <FontAwesomeIcon icon={faAt} className="text-xs" />
                      </span>
                      <input
                        id="signup-username"
                        name="signup-chef-handle"
                        type="text"
                        autoComplete="off"
                        value={signupUsername}
                        onChange={(e) => setSignupUsername(e.target.value)}
                        placeholder="Username"
                        disabled={isSigningIn}
                        className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>
                    {signupUsername.trim().length > 0 && (
                      <p className={`text-[10px] mt-1 px-2 ${usernameValid ? "text-emerald-600" : "text-amber-700"}`}>
                        {usernameValid ? "Valid username format" : "3–20 chars (letters, numbers, _)"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                    <FontAwesomeIcon icon={faLock} className="text-sm" />
                  </span>
                  <input
                    id="signup-password"
                    name="signup-new-password"
                    type={showSignupPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Password (min 8 characters)"
                    disabled={isSigningIn}
                    className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-12 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword((p) => !p)}
                    aria-label={showSignupPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-amber-700"
                  >
                    <FontAwesomeIcon icon={showSignupPassword ? faEyeSlash : faEye} className="text-sm" />
                  </button>
                </div>

                {signupPassword.length > 0 && (
                  <div className="flex items-center gap-1.5 px-2">
                    {[1, 2, 3, 4].map((s) => (
                      <div
                        key={s}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          s <= strength.score ? strength.barClass : "bg-gray-200"
                        }`}
                      />
                    ))}
                    <span className="text-xs font-medium text-gray-600 ml-1">{strength.label}</span>
                  </div>
                )}

                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
                    <FontAwesomeIcon icon={faLock} className="text-sm" />
                  </span>
                  <input
                    id="signup-confirm"
                    name="signup-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    disabled={isSigningIn}
                    className="w-full rounded-full border border-gray-200 bg-gray-50/80 pl-10 pr-12 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-amber-700"
                  >
                    <FontAwesomeIcon icon={showConfirmPassword ? faEyeSlash : faEye} className="text-sm" />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold py-3.5 px-6 shadow-md shadow-amber-600/25 transition-all disabled:opacity-60"
                >
                  {isSigningIn ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                      <span>Sending OTP to {otpChannel === "mobile" ? "Mobile" : "Gmail"}...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue &amp; Send OTP</span>
                      <FontAwesomeIcon icon={faArrowRight} className="text-sm" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ================= VIEW 3: CREATE ACCOUNT STEP 3 (NEXT PAGE: OTP + VALIDATION TIMER) ================= */}
            {view === "signup" && signupStep === "otp" && (
              <form onSubmit={handleVerifySignupOtp} noValidate className="space-y-5">
                {/* Live OTP Validation Timer */}
                <div
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold ${
                    otpExpiresIn > 0
                      ? "border-amber-200 bg-amber-50 text-amber-950"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faClock} className={otpExpiresIn > 0 ? "text-amber-600" : "text-red-500"} />
                    <span>
                      {otpExpiresIn > 0
                        ? `OTP valid for ${formatTimer(otpExpiresIn)}`
                        : "OTP expired — please resend"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSignupStep("details");
                      clearOtpState();
                    }}
                    className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-amber-900"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="text-[10px]" />
                    Edit
                  </button>
                </div>

                {/* 6-Digit OTP Input Boxes */}
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-2 text-center">
                    Enter 6-Digit OTP
                  </label>
                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        value={digit}
                        aria-label={`OTP digit ${idx + 1}`}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        disabled={isSigningIn}
                        className="h-12 sm:h-14 w-full rounded-xl border-2 border-amber-200 bg-gray-50/70 text-center font-mono text-lg sm:text-xl font-bold text-gray-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>
                    Channel: <strong>{otpChannel === "mobile" ? "Mobile SMS" : "Gmail"}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={resendSeconds > 0 || isSigningIn}
                    onClick={() => handleSendSignupOtp()}
                    className="inline-flex items-center gap-1.5 font-semibold text-amber-700 hover:text-amber-900 disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    <FontAwesomeIcon icon={faRotateRight} />
                    <span>
                      {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : "Resend OTP"}
                    </span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSigningIn || otpExpiresIn <= 0}
                  className="w-full flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3.5 px-6 shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSigningIn ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin" />
                      <span>Verifying OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Verify OTP &amp; Create Account</span>
                      <FontAwesomeIcon icon={faArrowRight} className="text-sm" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Terms & Discovery */}
            <p className="text-gray-400 text-xs text-center mt-6 leading-relaxed">
              By continuing, you agree to our{" "}
              <Link
                href="/terms"
                className="text-amber-700 hover:text-amber-900 underline underline-offset-2"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="text-amber-700 hover:text-amber-900 underline underline-offset-2"
              >
                Privacy Policy
              </Link>
              .
            </p>

            <nav
              className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-amber-800/85"
              aria-label="Discover ChefMate"
            >
              <Link href="/explore" className="hover:text-amber-950 underline underline-offset-4">
                Explore Recipes
              </Link>
              <Link href="/assistant" className="hover:text-amber-950 underline underline-offset-4">
                Kitchen Assistant
              </Link>
              <Link href="/blog" className="hover:text-amber-950 underline underline-offset-4">
                Blog
              </Link>
            </nav>
          </div>
        </section>
      </div>
    </main>
  );
}
