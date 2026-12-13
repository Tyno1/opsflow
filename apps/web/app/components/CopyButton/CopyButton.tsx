"use client";

import { MButton, type MButtonProps } from "@repo/ui/components/atoms";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";

type CopyButtonProps = Omit<MButtonProps, "onClick" | "children"> & {
	text: string;
	label?: string;
};

const COPIED_FOR_MS = 2000;

export function CopyButton({
	text,
	label = "Copy",
	...props
}: CopyButtonProps) {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS);
		return () => clearTimeout(timeout);
	}, [copied]);

	async function copyText() {
		await navigator.clipboard.writeText(text);
		setCopied(true);
	}

	return (
		<MButton
			variant="outline"
			startIcon={copied ? <CheckIcon /> : <CopyIcon />}
			onClick={copyText}
			{...props}
		>
			<span aria-live="polite">{copied ? "Copied" : label}</span>
		</MButton>
	);
}
