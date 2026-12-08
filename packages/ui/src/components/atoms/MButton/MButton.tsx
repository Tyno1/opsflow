import { clsx } from "cn";
import { LoaderCircleIcon } from "lucide-react";
import type * as React from "react";
import { Button } from "../../primitives/button";

export type MButtonProps = React.ComponentProps<typeof Button> & {
	loading?: boolean;
	startIcon?: React.ReactNode;
	endIcon?: React.ReactNode;
};

export const MButton = ({
	loading = false,
	startIcon,
	endIcon,
	disabled,
	children,
	className,
	...props
}: MButtonProps) => {
    const defaultStyle = "cursor-pointer";

	const leading = loading ? (
		<LoaderCircleIcon className="animate-spin" aria-hidden="true" />
	) : (
		startIcon
	);

	return (
		<Button
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			className={clsx(`${defaultStyle} ${className}`)}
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
