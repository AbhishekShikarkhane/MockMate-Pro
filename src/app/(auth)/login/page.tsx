"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BrainCircuit,
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  UserCheck,
  ShieldAlert,
  AlertCircle,
} from "lucide-react";
import { authService } from "@/lib/services/authService";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Please provide a valid email address.");
      return;
    }
    if (!password || password.length < 4) {
      setError("Please enter a valid password (at least 4 characters).");
      return;
    }

    const res = authService.login(email, password);
    if (res.success) {
      router.push("/dashboard");
    } else {
      setError(res.error || "Unable to sign in. Please verify your credentials.");
    }
  };

  const handleOneClickDemo = () => {
    authService.loginAsDemo();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-600/30">
          <BrainCircuit className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Sign in to MockMate Pro
        </h2>
        <p className="text-xs text-slate-500">
          The AI-powered interview preparation suite for technical students.
        </p>

        {/* Local Prototype Authentication Disclaimer Notice */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/80 text-slate-600 text-[11px] font-medium mt-1">
          <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
          <span>Local Client-Side Prototype Authentication</span>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-3xl border border-slate-200/90 sm:px-10 space-y-5">
          {/* Quick Demo Access Hero Button */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Fast-Track Evaluator Access
            </span>
            <button
              onClick={handleOneClickDemo}
              type="button"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              <UserCheck className="w-4 h-4" /> 1-Click Demo Account Login
            </button>
            <p className="text-[10px] text-emerald-900/70">
              Instantly signs you in as Arjun Sharma (NIT Surathkal, 88% readiness).
            </p>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="flex-shrink mx-4 text-slate-400 text-xs">or login with credentials</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  autoComplete="username"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 font-semibold">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-emerald-700 hover:underline font-semibold"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors shadow-2xs"
            >
              Sign In <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
            Don't have an account?{" "}
            <Link href="/register" className="text-emerald-700 font-bold hover:underline">
              Register now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
