"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "./ThemeProvider";

export function ProvidersWrapper({ children }: { children: ReactNode }) {
	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			{children}
		</ThemeProvider>
	);
}
