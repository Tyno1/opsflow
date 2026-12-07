import { cn } from "cn";
import type * as React from "react";
import type { Size } from "../../../lib/size";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "../../primitives/card";

const sizeStyles: Record<
	Size,
	{ card: string; title: string; description: string }
> = {
	xs: {
		card: "[--card-spacing:--spacing(2)] text-xs",
		title: "text-sm",
		description: "text-xs",
	},
	sm: {
		card: "[--card-spacing:--spacing(3)] text-sm",
		title: "text-sm",
		description: "text-sm",
	},
	md: {
		card: "[--card-spacing:--spacing(4)] text-sm",
		title: "text-base",
		description: "text-sm",
	},
	lg: {
		card: "[--card-spacing:--spacing(6)] text-base",
		title: "text-lg",
		description: "text-base",
	},
	xl: {
		card: "[--card-spacing:--spacing(8)] text-base",
		title: "text-xl font-semibold",
		description: "text-base",
	},
};

export type MCardWidth = Size | "full";

/** Width caps the card at a max-width but lets it shrink on smaller screens. */
const widthStyles: Record<MCardWidth, string> = {
	xs: "w-full max-w-xs",
	sm: "w-full max-w-sm",
	md: "w-full max-w-md",
	lg: "w-full max-w-lg",
	xl: "w-full max-w-xl",
	full: "w-full",
};

export type MCardProps = Omit<
	React.ComponentProps<typeof Card>,
	"title" | "size"
> & {
	size?: Size;
	width?: MCardWidth;
	title?: React.ReactNode;
	description?: React.ReactNode;
	action?: React.ReactNode;
	footer?: React.ReactNode;
	headerClassName?: string;
	contentClassName?: string;
	footerClassName?: string;
};

export const MCard = ({
	size = "md",
	width = "md",
	title,
	description,
	action,
	footer,
	children,
	className,
	headerClassName,
	contentClassName,
	footerClassName,
	...props
}: MCardProps) => {
	const hasHeader = title != null || description != null || action != null;
	const styles = sizeStyles[size];

	return (
		<Card
			className={cn(styles.card, width && widthStyles[width], className)}
			{...props}
		>
			{hasHeader ? (
				<CardHeader className={headerClassName}>
					{title != null ? (
						<CardTitle className={styles.title}>{title}</CardTitle>
					) : null}
					{description != null ? (
						<CardDescription className={styles.description}>
							{description}
						</CardDescription>
					) : null}
					{action != null ? <CardAction>{action}</CardAction> : null}
				</CardHeader>
			) : null}
			{children != null ? (
				<CardContent className={contentClassName}>{children}</CardContent>
			) : null}
			{footer != null ? (
				<CardFooter className={footerClassName}>{footer}</CardFooter>
			) : null}
		</Card>
	);
};
