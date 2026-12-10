import { $, defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "openapi.yaml",
	output: {
		path: "src/generated",
		entryFile: false,
	},
	plugins: [
		"@hey-api/typescript",
		{
			name: "zod",
			"~resolvers": {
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
