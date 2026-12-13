import { cn } from "cn";
import { LoaderCircleIcon } from "lucide-react";
import type * as React from "react";
import type { Size } from "../../../lib/size";
import { Button } from "../../primitives/button";

const primitiveSize = {
	xs: "xs",
	sm: "sm",
	md: "default",
	lg: "lg",
	xl: "xl",
} as const satisfies Record<Size, React.ComponentProps<typeof Button>["size"]>;

export type MButtonProps = Omit<React.ComponentProps<typeof Button>, "size"> & {
	size?: Size;
	loading?: boolean;
	startIcon?: React.ReactNode;
	endIcon?: React.ReactNode;
};

export const MButton = ({
	size = "md",
	loading = false,
	startIcon,
	endIcon,
	disabled,
	children,
	className,
	...props
}: MButtonProps) => {
	const leading = loading ? (
		<LoaderCircleIcon className="animate-spin" aria-hidden="true" />
	) : (
		startIcon
	);

	return (
		<Button
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			size={primitiveSize[size]}
			className={cn("cursor-pointer", className)}
			{...props}
		>
			{leading ? (
				<span data-icon="inline-start" className="contents">
					{leading}
				</span>
			) : null}
			{children}
			{endIcon ? (
				<span data-icon="inline-end" className="contents">
					{endIcon}
				</span>
			) : null}
		</Button>
	);
};
