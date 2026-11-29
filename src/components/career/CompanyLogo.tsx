"use client";

import React, { useState, useEffect, useRef } from "react";
import { Building2 } from "lucide-react";

interface CompanyLogoProps {
  name: string;
  logoUrl?: string;
  size?: "sm" | "md" | "lg";
}

export function CompanyLogo({ name, logoUrl, size = "md" }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    // Catch cached broken images whose error fired before React hydration
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth === 0) {
      setFailed(true);
    }
  }, [logoUrl, name]);

  const sizeClasses =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : size === "lg"
      ? "w-14 h-14 rounded-2xl"
      : "w-12 h-12 rounded-xl";

  const iconClasses =
    size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-6 h-6" : "w-5 h-5";

  return (
    <div
      className={`${sizeClasses} bg-slate-50 border border-slate-200/90 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs`}
    >
      {logoUrl && !failed ? (
        <img
          ref={imgRef}
          src={logoUrl}
          alt={`${name} company logo`}
          onError={() => setFailed(true)}
          className="w-2/3 h-2/3 object-contain"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-600"
          role="img"
          aria-label={`${name} company logo fallback`}
        >
          <Building2 className={iconClasses} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
