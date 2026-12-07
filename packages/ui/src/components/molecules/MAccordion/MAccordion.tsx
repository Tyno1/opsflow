import type * as React from "react";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "../../primitives/accordion";

export type MAccordionItem = {
	value: string;
	title: React.ReactNode;
	content: React.ReactNode;
	disabled?: boolean;
};

export type MAccordionProps = Omit<
	React.ComponentProps<typeof Accordion>,
	"children"
> & {
	items: MAccordionItem[];
	itemClassName?: string;
	triggerClassName?: string;
	contentClassName?: string;
};

export const MAccordion = ({
	items,
	itemClassName,
	triggerClassName,
	contentClassName,
	...props
}: MAccordionProps) => {
	return (
		<Accordion {...props}>
			{items.map((item) => (
				<AccordionItem
					key={item.value}
					value={item.value}
					disabled={item.disabled}
					className={itemClassName}
				>
					<AccordionTrigger className={triggerClassName}>
						{item.title}
					</AccordionTrigger>
					<AccordionContent className={contentClassName}>
						{item.content}
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
};
