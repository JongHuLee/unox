import express, { type ErrorRequestHandler } from "express";
import { db } from "./db.ts";
import { mesa } from "./mesa.ts";
import { voz } from "./voz.ts";

const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "no-referrer");
  res.set(
    "Content-Security-Policy",
    "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
  );
  next();
});
app.get("/healthz", (_req, res) => {
  db.prepare("SELECT 1 FROM rooms LIMIT 1").get();
  res.set("Cache-Control", "no-store").json({ ok: true });
});
app.use(
  "/api",
  (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
  express.json({ limit: "24kb", inflate: false }),
);
app.post("/api/mesa", (req, res) => res.json(mesa(req.body)));
app.post("/api/voz", (req, res) => res.json(voz(req.body)));
app.use(
  "/assets",
  express.static("dist/assets", { immutable: true, maxAge: "1y" }),
);
app.use(express.static("dist"));
app.use((_req, res) => res.sendStatus(404));
const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const internal =
    err.code?.startsWith("ERR_SQLITE") || err instanceof TypeError;
  if (internal) console.error("UNOX", err.code || err.name);
  res
    .status(internal ? 500 : 400)
    .json({
      error: internal
        ? "No se pudo consultar la sala."
        : err.type
          ? "Solicitud inválida."
          : err.message,
    });
};
app.use(onError);
const server = app.listen(
  Number(process.env.PORT ?? 10000),
  process.env.HOST || "0.0.0.0",
  () => {
    const addr = server.address();
    if (addr && typeof addr !== "string")
      console.log("UNOX listening on port " + addr.port);
  },
);
for (const sig of ["SIGINT", "SIGTERM"])
  process.once(sig, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );
