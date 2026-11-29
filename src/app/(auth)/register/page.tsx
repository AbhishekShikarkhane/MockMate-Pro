"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BrainCircuit,
  Lock,
  Mail,
  User,
  GraduationCap,
  ArrowRight,
  ShieldAlert,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { authService } from "@/lib/services/authService";
import { validateRegistration } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [college, setCollege] = useState("");
  const [education, setEducation] = useState("B.Tech in Computer Science");
  const [branch, setBranch] = useState("Computer Science");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setFieldErrors({});
    setGlobalError(null);

    const val = validateRegistration({
      name,
      email,
      password,
      confirmPassword,
      college,
      education,
      branch,
    });

    if (!val.isValid) {
      setFieldErrors(val.errors);
      setGlobalError(val.firstError || "Please correct the highlighted errors.");
      return;
    }

    setLoading(true);
    try {
      const res = authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        college: college.trim(),
        education: education.trim(),
        branch: branch.trim(),
      });

      if (!res.success) {
        setGlobalError(res.error || "Registration failed. Please check your inputs.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
    } catch (err: any) {
      setGlobalError("An unexpected error occurred during account registration.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-600/30">
          <BrainCircuit className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Create Student Account
        </h2>
        <p className="text-xs text-slate-500">
          Start your personalized AI mock interview preparation.
        </p>

        {/* Local Prototype Authentication Disclaimer Notice */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/80 text-slate-600 text-[11px] font-medium mt-1">
          <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
          <span>Local Client-Side Prototype Authentication</span>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-3xl border border-slate-200/90 sm:px-10 space-y-4">
          {globalError && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{globalError}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. Sneha Patel"
                  autoComplete="name"
                  required
                  className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    fieldErrors.name
                      ? "border-red-300 focus:ring-red-500/20"
                      : "border-slate-200 focus:ring-emerald-500/20"
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  placeholder="student@college.edu"
                  autoComplete="email"
                  required
                  className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    fieldErrors.email
                      ? "border-red-300 focus:ring-red-500/20"
                      : "border-slate-200 focus:ring-emerald-500/20"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }}
                    placeholder="Min 6 chars"
                    autoComplete="new-password"
                    required
                    className={`w-full pl-8 pr-8 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      fieldErrors.password
                        ? "border-red-300 focus:ring-red-500/20"
                        : "border-slate-200 focus:ring-emerald-500/20"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[10px] text-red-600 mt-1 font-medium">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Confirm</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                    }}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    required
                    className={`w-full pl-8 pr-8 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      fieldErrors.confirmPassword
                        ? "border-red-300 focus:ring-red-500/20"
                        : "border-slate-200 focus:ring-emerald-500/20"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="text-[10px] text-red-600 mt-1 font-medium">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Password Validation Hints */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1 text-slate-500">
              <div className="flex items-center gap-1.5">
                <span className={password.length >= 6 ? "text-emerald-600 font-bold" : "text-slate-400"}>
                  {password.length >= 6 ? "✓" : "○"} At least 6 characters
                </span>
                <span className="text-slate-300">•</span>
                <span className={password && confirmPassword && password === confirmPassword ? "text-emerald-600 font-bold" : "text-slate-400"}>
                  {password && confirmPassword && password === confirmPassword ? "✓ Passwords match" : "○ Passwords must match"}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">College / University</label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={college}
                  onChange={(e) => {
                    setCollege(e.target.value);
                    if (fieldErrors.college) setFieldErrors((prev) => ({ ...prev, college: "" }));
                  }}
                  placeholder="e.g. IIT Bombay / NIT Surathkal"
                  required
                  className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    fieldErrors.college
                      ? "border-red-300 focus:ring-red-500/20"
                      : "border-slate-200 focus:ring-emerald-500/20"
                  }`}
                />
              </div>
              {fieldErrors.college && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.college}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Degree</label>
                <input
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Branch</label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Creating Account...
                </>
              ) : (
                <>
                  Create Account & Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
            Already have an account?{" "}
            <Link href="/login" className="text-emerald-700 font-bold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
