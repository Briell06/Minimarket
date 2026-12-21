export const clerkAppearance = {
	variables: {
		colorPrimary: "var(--primary)",
		colorPrimaryForeground: "var(--primary-foreground)",
		colorBackground: "var(--card)",
		colorForeground: "var(--foreground)",
		colorMuted: "var(--muted)",
		colorMutedForeground: "var(--muted-foreground)",
		colorInput: "var(--background)",
		colorInputForeground: "var(--foreground)",
		colorBorder: "var(--border)",
		colorRing: "var(--ring)",
		colorDanger: "var(--destructive)",
		colorSuccess: "var(--success)",
		colorWarning: "var(--warning)",
		fontFamily: '"Manrope", ui-sans-serif, system-ui, sans-serif',
		fontFamilyButtons: "inherit",
		borderRadius: "var(--radius)",
	},
	elements: {
		card: "border border-border bg-card text-card-foreground shadow-xl",
		headerTitle: "font-display text-2xl font-bold text-foreground",
		headerSubtitle: "text-muted-foreground",
		formFieldLabel: "text-sm font-semibold text-foreground",
		formFieldInput: "border-input bg-background text-foreground shadow-none",
		formFieldInputShowPasswordButton:
			"text-muted-foreground hover:text-foreground",
		formButtonPrimary:
			"bg-primary text-primary-foreground shadow-none transition-colors hover:bg-primary/90",
		socialButtonsBlockButton:
			"border-border bg-background text-foreground shadow-none transition-colors hover:bg-muted",
		footerActionLink:
			"font-semibold text-accent transition-colors hover:text-accent/80",
		modalBackdrop: "bg-foreground/60 backdrop-blur-[2px]",
		userButtonPopoverCard:
			"border border-border bg-popover text-popover-foreground shadow-xl",
		userButtonPopoverActionButton:
			"text-popover-foreground transition-colors hover:bg-muted",
		userButtonPopoverActionButtonText: "text-popover-foreground",
		userButtonPopoverFooter: "border-border",
	},
};
