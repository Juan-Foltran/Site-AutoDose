import express from "express";
import routes from "./src/routes/routes.js";
import { frontendCors } from "./src/middleware/frontend-cors.js";

const app = express();

app.use(frontendCors);
app.use(express.json());
app.use("/api", routes);
app.use(routes);

export default app;
