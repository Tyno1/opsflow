import "dotenv/config";
import { app } from "./app.js";
import { logger } from "./helpers/pino-logger.js";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
	logger.info(`Backend listening on http://localhost:${port}`);
});
