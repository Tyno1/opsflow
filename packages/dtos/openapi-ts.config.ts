import { $, defineConfig } from "@hey-api/openapi-ts";

// One generator, one run: TypeScript types and Zod schemas are produced from
// openapi.yaml together, so they cannot disagree with each other.
export default defineConfig({
	input: "openapi.yaml",
	output: {
		path: "src/generated",
		// Consumers import the generated files directly (see package.json
		// "exports"), so no index file with relative imports is needed.
		entryFile: false,
	},
	plugins: [
		"@hey-api/typescript",
		{
			name: "zod",
			"~resolvers": {
				// Objects are strict: unknown keys are rejected rather than silently
				// stripped. This is what lets the development response check catch
				// database columns that should not be in a response.
				object(ctx) {
					const { z } = ctx.plugin.imports;
					const additional = ctx.nodes.additionalProperties(ctx);
					const shape = ctx.nodes.shape(ctx);
					if (additional) {
						return $(z)
							.attr("record")
							.call($(z).attr("string").call(), additional);
					}
					return $(z).attr("strictObject").call(shape);
				},
			},
		},
	],
});
