const Driver = require("../models/Driver");
const Ride = require("../models/Ride");
const User = require("../models/User");
const { calculateFare } = require("../utils/fareCalculator");
const { haversineDistance } = require("../utils/distanceCalculator");
const { getIO } = require("../sockets/socketHandler");
const {
  clearRideOfferTimer,
  declineCurrentRideOffer,
  offerRideToNextDriver,
  populateRide,
} = require("../services/rideDispatchService");

async function createRide(req, res) {
  const { pickup, drop, pickupLocation, dropLocation } = req.body;
  const distance = haversineDistance(pickupLocation, dropLocation);
  const fare = calculateFare(distance);

  const ride = await Ride.create({
    userId: req.user._id,
    pickup,
    drop,
    pickupLocation,
    dropLocation,
    distance,
    fare,
    driverId: null,
    offeredDriverId: null,
    etaMinutes: null,
  });

  const populatedRide = await populateRide(ride._id);
  const offeredRide = await offerRideToNextDriver(ride._id);
  return res.status(201).json(offeredRide || populatedRide);
}

async function getMyHistory(req, res) {
  const rides = await Ride.find({ userId: req.user._id })
    .populate({
      path: "driverId",
      select: "vehicleNumber qrCodeUrl upiId userId",
      populate: { path: "userId", select: "name rating phone" },
    })
    .sort({ createdAt: -1 });

  return res.json(rides);
}

async function getRide(req, res) {
  const ride = await Ride.findById(req.params.id)
    .populate("userId", "name phone")
    .populate({
      path: "driverId",
      select: "vehicleNumber qrCodeUrl upiId userId",
      populate: { path: "userId", select: "name rating phone" },
    });

  if (!ride) {
    return res.status(404).json({ message: "Ride not found" });
  }

  return res.json(ride);
}

async function cancelRide(req, res) {
  const ride = await Ride.findById(req.params.rideId);
  if (!ride) {
    return res.status(404).json({ message: "Ride not found" });
  }

  clearRideOfferTimer(ride._id);
  ride.status = "cancelled";
  ride.offeredDriverId = null;
  ride.offerExpiresAt = null;
  await ride.save();
  getIO().to("onlineDrivers").emit("rideCancelled", { rideId: ride._id.toString() });
  return res.json(ride);
}

async function acceptRide(req, res) {
  const ride = await Ride.findById(req.params.rideId);
  const driver = await Driver.findOne({ userId: req.user._id }).populate("userId", "name rating phone");

  if (!ride || !driver) {
    return res.status(404).json({ message: "Ride or driver not found" });
  }
  if (ride.status !== "requested") {
    return res.status(400).json({ message: "Ride is no longer available" });
  }
  if (!ride.offeredDriverId || ride.offeredDriverId.toString() !== driver._id.toString()) {
    return res.status(403).json({ message: "This ride is currently being offered to another nearer driver" });
  }

  const etaDistance = haversineDistance(driver.currentLocation, ride.pickupLocation);
  clearRideOfferTimer(ride._id);
  ride.driverId = driver._id;
  ride.status = "accepted";
  ride.offeredDriverId = null;
  ride.offerExpiresAt = null;
  ride.etaMinutes = Math.max(2, Math.ceil(etaDistance * 4));
  await ride.save();

  const populatedRide = await populateRide(ride._id);

  const io = getIO();
  io.to(`student_${ride.userId}`).emit("rideAccepted", populatedRide);
  io.to("onlineDrivers").emit("rideTaken", {
    rideId: ride._id.toString(),
    driverId: req.user._id.toString(),
  });

  return res.json(populatedRide);
}

async function declineRide(req, res) {
  const driver = await Driver.findOne({ userId: req.user._id }).populate("userId", "name rating phone");
  if (!driver) {
    return res.status(404).json({ message: "Driver not found" });
  }

  const nextOffer = await declineCurrentRideOffer(req.params.rideId, driver._id);
  return res.json({
    success: true,
    nextOfferedDriverId: nextOffer?.offeredDriverId?._id?.toString() || null,
  });
}

async function updateRideStatus(req, res) {
  const { status } = req.body;
  const ride = await Ride.findById(req.params.rideId);
  if (!ride) {
    return res.status(404).json({ message: "Ride not found" });
  }

  ride.status = status;
  await ride.save();

  if (status === "completed" && ride.driverId) {
    await Driver.findByIdAndUpdate(ride.driverId, {
      $inc: {
        todayEarnings: ride.fare,
        totalCompletedRides: 1,
      },
    });
  }

  getIO().to(`student_${ride.userId}`).emit("rideStatusUpdated", {
    rideId: ride._id.toString(),
    status,
  });

  return res.json(ride);
}

async function rateDriver(req, res) {
  const { rating } = req.body;
  const ride = await Ride.findById(req.params.rideId).populate({
    path: "driverId",
    populate: { path: "userId" },
  });

  if (!ride || !ride.driverId) {
    return res.status(404).json({ message: "Ride or driver not found" });
  }

  ride.studentRating = rating;
  await ride.save();

  const driverUser = await User.findById(ride.driverId.userId._id);
  const total = driverUser.rating * driverUser.ratingsCount + rating;
  driverUser.ratingsCount += 1;
  driverUser.rating = Number((total / driverUser.ratingsCount).toFixed(1));
  await driverUser.save();

  return res.json({ ride, driverRating: driverUser.rating });
}

module.exports = {
  createRide,
  getMyHistory,
  getRide,
  cancelRide,
  acceptRide,
  declineRide,
  updateRideStatus,
  rateDriver,
};
