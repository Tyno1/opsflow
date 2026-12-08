"use client";

import type * as React from "react";
import { Button } from "../../primitives/button";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "../../primitives/dropdown-menu";

type ItemProps = React.ComponentProps<typeof DropdownMenuItem>;
type CheckboxProps = React.ComponentProps<typeof DropdownMenuCheckboxItem>;
type RadioGroupProps = React.ComponentProps<typeof DropdownMenuRadioGroup>;
type ContentProps = React.ComponentProps<typeof DropdownMenuContent>;

type Base = {
	/** Stable key; required when labels are not unique strings. */
	id?: string;
};

export type MDropdownMenuEntry =
	| (Base & {
			type?: "item";
			label: React.ReactNode;
			icon?: React.ReactNode;
			shortcut?: string;
			onClick?: ItemProps["onClick"];
			disabled?: boolean;
			variant?: ItemProps["variant"];
			inset?: boolean;
	  })
	| (Base & { type: "separator" })
	| (Base & { type: "label"; label: React.ReactNode; inset?: boolean })
	| (Base & {
			type: "checkbox";
			label: React.ReactNode;
			checked?: CheckboxProps["checked"];
			onCheckedChange?: CheckboxProps["onCheckedChange"];
			disabled?: boolean;
	  })
	| (Base & {
			type: "radio";
			value?: RadioGroupProps["value"];
			onValueChange?: RadioGroupProps["onValueChange"];
			options: { value: string; label: React.ReactNode; disabled?: boolean }[];
	  })
	| (Base & {
			type: "submenu";
			label: React.ReactNode;
			icon?: React.ReactNode;
			items: MDropdownMenuEntry[];
	  });

export type MDropdownMenuProps = Omit<
	React.ComponentProps<typeof DropdownMenu>,
	"children"
> & {
	/** Content of the trigger button. */
	trigger: React.ReactNode;
	/** Props for the trigger button (variant, size, className, aria-label…). */
	triggerProps?: React.ComponentProps<typeof Button>;
	items: MDropdownMenuEntry[];
	align?: ContentProps["align"];
	side?: ContentProps["side"];
	contentClassName?: string;
};

const entryKey = (entry: MDropdownMenuEntry, position: number) =>
	entry.id ??
	("label" in entry && typeof entry.label === "string"
		? `${entry.type ?? "item"}:${entry.label}`
		: `${entry.type ?? "item"}#${position}`);

const renderEntries = (entries: MDropdownMenuEntry[]) =>
	entries.map((entry, position) => {
		const key = entryKey(entry, position);

		switch (entry.type) {
			case "separator":
				return <DropdownMenuSeparator key={key} />;
			case "label":
				return (
					<DropdownMenuGroup key={key}>
						<DropdownMenuLabel inset={entry.inset}>
							{entry.label}
						</DropdownMenuLabel>
					</DropdownMenuGroup>
				);
			case "checkbox":
				return (
					<DropdownMenuCheckboxItem
						key={key}
						checked={entry.checked}
						onCheckedChange={entry.onCheckedChange}
						disabled={entry.disabled}
					>
						{entry.label}
					</DropdownMenuCheckboxItem>
				);
			case "radio":
				return (
					<DropdownMenuRadioGroup
						key={key}
						value={entry.value}
						onValueChange={entry.onValueChange}
					>
						{entry.options.map((option) => (
							<DropdownMenuRadioItem
								key={option.value}
								value={option.value}
								disabled={option.disabled}
							>
								{option.label}
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				);
			case "submenu":
				return (
					<DropdownMenuSub key={key}>
						<DropdownMenuSubTrigger>
							{entry.icon}
							{entry.label}
						</DropdownMenuSubTrigger>
						<DropdownMenuSubContent>
							{renderEntries(entry.items)}
						</DropdownMenuSubContent>
					</DropdownMenuSub>
				);
			default:
				return (
					<DropdownMenuItem
						key={key}
						onClick={entry.onClick}
						disabled={entry.disabled}
						variant={entry.variant}
						inset={entry.inset}
					>
						{entry.icon}
						{entry.label}
						{entry.shortcut ? (
							<DropdownMenuShortcut>{entry.shortcut}</DropdownMenuShortcut>
						) : null}
					</DropdownMenuItem>
				);
		}
	});

export const MDropdownMenu = ({
	trigger,
	triggerProps,
	items,
	align,
	side,
	contentClassName,
	...props
}: MDropdownMenuProps) => {
	return (
		<DropdownMenu {...props}>
			<DropdownMenuTrigger
				render={<Button variant="outline" {...triggerProps} />}
			>
				{trigger}
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align={align}
				side={side}
				className={contentClassName}
			>
				{renderEntries(items)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
