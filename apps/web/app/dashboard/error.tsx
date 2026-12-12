"use client";

import { ErrorCard } from "@/app/components/ErrorCard";

export default function DashboardError({ reset }: { reset: () => void }) {
	return <ErrorCard reset={reset} className="min-h-[60svh]" />;
}
