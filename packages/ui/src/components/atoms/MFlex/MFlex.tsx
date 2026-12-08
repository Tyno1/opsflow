import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { Size } from "../../../lib/size";

const flexVariants = cva("", {
	variants: {
		inline: {
			true: "inline-flex",
			false: "flex",
		},
		direction: {
			row: "flex-row",
			col: "flex-col",
			"row-reverse": "flex-row-reverse",
			"col-reverse": "flex-col-reverse",
		},
		gap: {
			none: "gap-0",
			xs: "gap-1",
			sm: "gap-2",
			md: "gap-4",
			lg: "gap-6",
			xl: "gap-8",
		} satisfies Record<"none" | Size, string>,
		align: {
			start: "items-start",
			center: "items-center",
			end: "items-end",
			stretch: "items-stretch",
			baseline: "items-baseline",
		},
		justify: {
			start: "justify-start",
			center: "justify-center",
			end: "justify-end",
			between: "justify-between",
			around: "justify-around",
			evenly: "justify-evenly",
		},
		wrap: {
			true: "flex-wrap",
			false: "flex-nowrap",
		},
	},
	defaultVariants: {
		inline: false,
		direction: "row",
		gap: "md",
	},
});

type FlexElement =
	| "div"
	| "section"
	| "article"
	| "aside"
	| "header"
	| "footer"
	| "nav";

export type MFlexProps = ComponentProps<"div"> &
	VariantProps<typeof flexVariants> & {
		/** Element to render. Defaults to `div`. */
		as?: FlexElement;
	};

export const MFlex = ({
	as: Component = "div",
	inline,
	direction,
	gap,
	align,
	justify,
	wrap,
	className,
	...props
}: MFlexProps) => (
	<Component
		className={cn(
			flexVariants({ inline, direction, gap, align, justify, wrap }),
			className,
		)}
		{...props}
	/>
);
