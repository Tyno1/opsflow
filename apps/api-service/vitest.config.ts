import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
	throw new Error(
		"Set TEST_DATABASE_URL to a dedicated, disposable Postgres database to run the API tests.",
	);
}
const databaseName = new URL(testDatabaseUrl).pathname.slice(1);
if (!databaseName.includes("test")) {
	throw new Error(
		`TEST_DATABASE_URL points at "${databaseName}". Its name must contain "test", because every test wipes it.`,
	);
}

export default defineConfig({
	resolve: {
		alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
	},
	test: {
		include: ["test/**/*.test.ts"],
		env: {
			DATABASE_URL: testDatabaseUrl,
			NODE_ENV: "test",
			LOG_LEVEL: "silent",
		},
		globalSetup: ["./test/global-setup.ts"],
		setupFiles: ["./test/setup.ts"],
		fileParallelism: false,
	},
});
