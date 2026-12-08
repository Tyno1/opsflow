"use client";

import { MDropdownMenu } from "@repo/ui/components/molecules/MDropdownMenu/MDropdownMenu";
import { LogOutIcon, UserIcon } from "lucide-react";
import { signOutAction } from "@/app/actions/authServerActions";

type UserMenuProps = {
	email?: string | null;
};

export function UserMenu({ email }: UserMenuProps) {
	return (
		<MDropdownMenu
			trigger={<UserIcon />}
			triggerProps={{ size: "icon", "aria-label": "Account" }}
			align="end"
			contentClassName="min-w-48"
			items={[
				{ type: "label", label: email ?? "Signed in" },
				{ type: "separator" },
				{
					label: "Sign out",
					icon: <LogOutIcon />,
					onClick: () => signOutAction(),
				},
			]}
		/>
	);
}
