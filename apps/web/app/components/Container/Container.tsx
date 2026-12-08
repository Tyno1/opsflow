import { cn } from "@repo/ui/lib/utils";
import type { ComponentProps, ElementType } from "react";

type ElementProps<T extends ElementType> = {
	as?: T;
};

export type ContainerProps<T extends ElementType = "main"> = ElementProps<T> &
	Omit<ComponentProps<T>, keyof ElementProps<T>>;

/** Generic page wrapper: renders `main` with the standard page gutters. Pages add their own layout via `className`. */
export const Container = <T extends ElementType = "main">({
	as,
	className,
	...props
}: ContainerProps<T>) => {
	const Component: ElementType = as ?? "main";

	return (
		<Component className={cn("w-full px-6 md:px-10", className)} {...props} />
	);
};
