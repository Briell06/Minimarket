import { Show, SignInButton, UserButton } from "@clerk/tanstack-react-start";
import { UserRoundIcon } from "lucide-react";
import { Button } from "#/components/ui/button";

export default function HeaderUser() {
	return (
		<>
			<Show when="signed-in">
				<UserButton
					userProfileMode="modal"
					appearance={{
						elements: {
							avatarBox: "size-9",
							userButtonTrigger:
								"inline-flex size-11 items-center justify-center rounded-md text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground",
						},
					}}
				/>
			</Show>
			<Show when="signed-out">
				<SignInButton mode="modal">
					<Button
						variant="header"
						size="icon-xl"
						className="sm:w-auto sm:px-4"
						aria-label="Iniciar sesión"
					>
						<UserRoundIcon data-icon="inline-start" aria-hidden="true" />
						<span className="hidden sm:inline">Entrar</span>
					</Button>
				</SignInButton>
			</Show>
		</>
	);
}
