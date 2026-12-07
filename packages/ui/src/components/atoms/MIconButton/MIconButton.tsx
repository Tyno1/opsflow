import type * as React from "react";
import { Button } from "../../primitives/button";

type IconSize = "icon" | "icon-xs" | "icon-sm" | "icon-lg";

export type MIconButtonProps = Omit<
	React.ComponentProps<typeof Button>,
	"size" | "children"
> & {
	/** The icon to render. */
	icon: React.ReactNode;
	/** Accessible name; icon-only buttons have no visible text. */
	label: string;
	size?: IconSize;
};

export const MIconButton = ({
	icon,
	label,
	size = "icon",
	variant = "ghost",
	...props
}: MIconButtonProps) => {
	return (
		<Button
			size={size}
			variant={variant}
			aria-label={label}
			title={label}
			{...props}
		>
			{icon}
		</Button>
	);
};
