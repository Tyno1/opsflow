import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		// Use process.env (not env()) so `prisma generate` works in CI without DATABASE_URL.
		// Commands that connect to the DB still require it to be set.
		url: process.env.DATABASE_URL,
	},
});
