const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const userRoutes = require("./routes/userRoutes");
const rideRoutes = require("./routes/rideRoutes");
const driverRoutes = require("./routes/driverRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "CampusRide API" });
});

app.use("/api/users", userRoutes);
app.use("/api/rides", rideRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "QR image must be 5MB or smaller" });
  }
  res.status(status).json({
    message: err.message || "Internal server error",
  });
});

module.exports = app;
