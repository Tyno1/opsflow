import { cn } from "cn";
import * as React from "react";
import type { Size } from "../../../lib/size";
import { Input } from "../../primitives/input";

/** Heights match MButton and MIconButton at the same size, so they line up in a row. */
const sizeClassName: Record<Size, string> = {
	xs: "h-6 text-xs",
	sm: "h-7 text-[0.8rem]",
	md: "h-8",
	lg: "h-9",
	xl: "h-10",
};

export type MInputProps = Omit<React.ComponentProps<typeof Input>, "size"> & {
	label?: React.ReactNode;
	description?: React.ReactNode;
	error?: React.ReactNode;
	startIcon?: React.ReactNode;
	endIcon?: React.ReactNode;
	size?: Size;
	containerClassName?: string;
};

export const MInput = ({
	label,
	description,
	error,
	startIcon,
	endIcon,
	size = "md",
	id,
	required,
	className,
	containerClassName,
	"aria-describedby": ariaDescribedBy,
	"aria-invalid": ariaInvalid,
	...props
}: MInputProps) => {
	const generatedId = React.useId();
	const inputId = id ?? generatedId;
	const descriptionId = description ? `${inputId}-description` : undefined;
	const errorId = error ? `${inputId}-error` : undefined;
	const describedBy =
		[ariaDescribedBy, descriptionId, errorId].filter(Boolean).join(" ") ||
		undefined;

	return (
		<div className={cn("grid gap-1.5", containerClassName)}>
			{label ? (
				<label
					htmlFor={inputId}
					className="text-sm font-medium text-foreground"
				>
					{label}
					{required ? (
						<span aria-hidden="true" className="text-destructive">
							{" "}
							*
						</span>
					) : null}
				</label>
			) : null}
			<div className="relative">
				{startIcon ? (
					<span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground [&_svg]:size-4">
						{startIcon}
					</span>
				) : null}
				<Input
					id={inputId}
					required={required}
					aria-invalid={error ? true : ariaInvalid}
					aria-describedby={describedBy}
					className={cn(
						sizeClassName[size],
						startIcon && "pl-8",
						endIcon && "pr-8",
						className,
					)}
					{...props}
				/>
				{endIcon ? (
					<span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-muted-foreground [&_svg]:size-4">
						{endIcon}
					</span>
				) : null}
			</div>
			{description ? (
				<p id={descriptionId} className="m-0 text-xs text-muted-foreground">
					{description}
				</p>
			) : null}
			{error ? (
				<p id={errorId} className="m-0 text-xs text-destructive">
					{error}
				</p>
			) : null}
		</div>
	);
};
