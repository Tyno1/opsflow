"use client";

import type * as React from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../../primitives/dialog";

export type MDialogProps = Omit<
	React.ComponentProps<typeof Dialog>,
	"children"
> & {
	/** The element that opens the dialog, e.g. an MButton. */
	trigger?: React.ReactElement;
	title: React.ReactNode;
	description?: React.ReactNode;
	children?: React.ReactNode;
	footer?: React.ReactNode;
	showCloseButton?: boolean;
	contentClassName?: string;
};

export const MDialog = ({
	trigger,
	title,
	description,
	children,
	footer,
	showCloseButton = true,
	contentClassName,
	...props
}: MDialogProps) => (
	<Dialog {...props}>
		{trigger ? <DialogTrigger render={trigger} /> : null}
		<DialogContent
			showCloseButton={showCloseButton}
			className={contentClassName}
		>
			<DialogHeader>
				<DialogTitle>{title}</DialogTitle>
				{description != null ? (
					<DialogDescription>{description}</DialogDescription>
				) : null}
			</DialogHeader>
			{children}
			{footer != null ? <DialogFooter>{footer}</DialogFooter> : null}
		</DialogContent>
	</Dialog>
);
