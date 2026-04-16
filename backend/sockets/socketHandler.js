const { Server } = require("socket.io");
const Driver = require("../models/Driver");
const Ride = require("../models/Ride");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*",
    },
  });

  io.on("connection", (socket) => {
    socket.on("joinStudent", (userId) => {
      socket.join(`student_${userId}`);
    });

    socket.on("joinDriver", (userId) => {
      socket.join(`driver_${userId}`);
      socket.join("onlineDrivers");
    });

    socket.on("acceptRide", async ({ rideId, driverId }) => {
      const ride = await Ride.findById(rideId).populate("userId").populate({
        path: "driverId",
        populate: { path: "userId", select: "name rating phone" },
      });
      if (!ride) {
        return;
      }

      io.to(`student_${ride.userId._id}`).emit("rideAccepted", ride);
      io.to("onlineDrivers").emit("rideTaken", { rideId, driverId });
    });

    socket.on("updateRideStatus", async ({ rideId, status }) => {
      const ride = await Ride.findById(rideId).populate("userId");
      if (!ride) {
        return;
      }

      io.to(`student_${ride.userId._id}`).emit("rideStatusUpdated", { rideId, status });
    });

    socket.on("updateLocation", async ({ driverId, rideId, lat, lng }) => {
      await Driver.findOneAndUpdate({ userId: driverId }, { currentLocation: { lat, lng } });
      const ride = await Ride.findById(rideId);
      if (!ride) {
        return;
      }

      io.to(`student_${ride.userId}`).emit("driverLocation", { lat, lng, rideId });
    });

    socket.on("goOffline", (userId) => {
      socket.leave("onlineDrivers");
      socket.leave(`driver_${userId}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.io is not initialized");
  }
  return io;
}

module.exports = { initSocket, getIO };
