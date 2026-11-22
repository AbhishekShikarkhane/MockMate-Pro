"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { interviewService } from "@/lib/services/interviewService";

export default function EvaluationIndexPage() {
  const router = useRouter();

  useEffect(() => {
    const sessions = interviewService.getSessions();
    if (sessions && sessions.length > 0) {
      router.replace(`/evaluation/${sessions[0].id}`);
    } else {
      router.replace("/history");
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
      Loading evaluation summary...
    </div>
  );
}
