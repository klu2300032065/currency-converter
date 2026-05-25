"use client";

import { useEffect } from "react";

export default function Page() {
  useEffect(() => {
    // Redirect to the static HTML currency converter
    window.location.href = "/index.html";
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p>Loading Currency Converter...</p>
      </div>
    </main>
  );
}
