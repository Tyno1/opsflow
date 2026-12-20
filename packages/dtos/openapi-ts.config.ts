import { $, defineConfig } from "@hey-api/openapi-ts";

/** True for a schema under paths.<path>.<method>.query: a query parameter. */
function isQueryParameter(path: ReadonlyArray<string | number>): boolean {
	return path[0] === "paths" && path[3] === "query";
}

export default defineConfig({
	input: "openapi.yaml",
	output: {
		path: "src/generated",
		entryFile: false,
	},
	plugins: [
		"@hey-api/typescript",
		{ name: "@hey-api/client-fetch", throwOnError: true },
		{ name: "@hey-api/sdk", validator: { response: "zod" } },
		{
			name: "zod",
			"~resolvers": {
				// Query strings arrive as text, so numbers there are coerced.
				number(ctx) {
					if (!isQueryParameter(ctx.path["~ref"])) return undefined;
					const { z } = ctx.plugin.imports;
					ctx.chain.current = $(z).attr("coerce").attr("number").call();
					if (ctx.schema.type === "integer") {
						ctx.chain.current = ctx.chain.current.attr("int").call();
					}
					for (const node of [ctx.nodes.min, ctx.nodes.max]) {
						const next = node(ctx);
						if (next) ctx.chain.current = next;
					}
					return ctx.chain.current;
				},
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
