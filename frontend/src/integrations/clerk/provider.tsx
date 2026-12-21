import { esES } from "@clerk/localizations";
import { ClerkProvider } from "@clerk/tanstack-react-start";
import { clerkAppearance } from "./appearance";

export default function AppClerkProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<ClerkProvider localization={esES} appearance={clerkAppearance}>
			{children}
		</ClerkProvider>
	);
}
