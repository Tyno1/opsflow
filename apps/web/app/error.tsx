"use client";

import { ErrorCard } from "@/app/components/ErrorCard";

export default function AppError({ reset }: { reset: () => void }) {
	return <ErrorCard reset={reset} className="min-h-svh" />;
}
