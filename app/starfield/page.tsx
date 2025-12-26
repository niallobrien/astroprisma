"use client";

import dynamic from "next/dynamic";

const StarField = dynamic(() => import("../components/hex-grid/StarField"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-full items-center justify-center text-white">
      Loading starfield...
    </div>
  ),
});

export default function Page() {
  return <StarField />;
}
