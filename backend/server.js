require("dotenv").config();

const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const { initSocket } = require("./sockets/socketHandler");

const PORT = process.env.PORT || 2020;

async function start() {
  await connectDB();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`CampusRide backend running on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
