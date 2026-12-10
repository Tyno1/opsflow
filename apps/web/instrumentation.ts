const REQUIRED_ENV = [
	"AUTH_SECRET",
	"AUTH_CIAM_TENANT_ID",
	"AUTH_ENTRA_ID_CLIENT_ID",
	"AUTH_ENTRA_ID_CLIENT_SECRET",
	"AUTH_API_SCOPE",
] as const;

export function register() {
	const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
	if (missing.length > 0) {
		throw new Error(
			`Missing environment variables: ${missing.join(", ")}. See apps/web/.env.example.`,
		);
	}
}
