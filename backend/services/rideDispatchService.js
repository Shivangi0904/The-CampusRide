const Ride = require("../models/Ride");
const { getSortedAvailableDrivers } = require("./matchService");
const { getIO } = require("../sockets/socketHandler");

const OFFER_TIMEOUT_MS = 20 * 1000;
const activeOfferTimers = new Map();

function clearRideOfferTimer(rideId) {
  const existingTimer = activeOfferTimers.get(rideId.toString());
  if (existingTimer) {
    clearTimeout(existingTimer);
    activeOfferTimers.delete(rideId.toString());
  }
}

async function populateRide(rideId) {
  return Ride.findById(rideId)
    .populate("userId", "name phone")
    .populate({
      path: "driverId",
      select: "vehicleNumber qrCodeUrl upiId userId",
      populate: { path: "userId", select: "name rating phone" },
    })
    .populate({
      path: "offeredDriverId",
      select: "vehicleNumber userId",
      populate: { path: "userId", select: "name rating phone" },
    });
}

async function offerRideToNextDriver(rideId) {
  clearRideOfferTimer(rideId);

  const ride = await Ride.findById(rideId);
  if (!ride || ride.status !== "requested") {
    return null;
  }

  const excludedDriverIds = (ride.attemptedDriverIds || []).map((id) => id.toString());
  const candidates = await getSortedAvailableDrivers(ride.pickupLocation, excludedDriverIds);

  if (!candidates.length) {
    ride.offeredDriverId = null;
    ride.offerExpiresAt = null;
    await ride.save();
    getIO().to(`student_${ride.userId}`).emit("rideSearchUpdate", {
      rideId: ride._id.toString(),
      message: "No drivers have accepted yet. We will keep trying when someone comes online.",
    });
    return null;
  }

  const nextCandidate = candidates[0];
  const attemptIds = new Set((ride.attemptedDriverIds || []).map((id) => id.toString()));
  attemptIds.add(nextCandidate.driver._id.toString());

  ride.offeredDriverId = nextCandidate.driver._id;
  ride.attemptedDriverIds = Array.from(attemptIds);
  ride.offerExpiresAt = new Date(Date.now() + OFFER_TIMEOUT_MS);
  ride.etaMinutes = Math.max(2, Math.ceil(nextCandidate.distanceFromPickup * 4));
  await ride.save();

  const populatedRide = await populateRide(ride._id);
  const io = getIO();

  console.log(
  "Offering ride",
  ride._id,
  "to driver",
  nextCandidate.driver.userId._id
);

  io.to(`driver_${nextCandidate.driver.userId._id}`).emit("newRide", {
    ...populatedRide.toObject(),
    offerTimeoutSeconds: OFFER_TIMEOUT_MS / 1000,
  });

  io.to(`student_${ride.userId}`).emit("rideSearchUpdate", {
    rideId: ride._id.toString(),
    message: `Offering your ride to the nearest available driver near ${ride.pickup}.`,
  });

  const timer = setTimeout(async () => {
    const currentRide = await Ride.findById(ride._id);
    if (!currentRide || currentRide.status !== "requested") {
      clearRideOfferTimer(ride._id);
      return;
    }

    if (!currentRide.offeredDriverId || currentRide.offeredDriverId.toString() !== nextCandidate.driver._id.toString()) {
      return;
    }

    currentRide.offeredDriverId = null;
    currentRide.offerExpiresAt = null;
    await currentRide.save();

    io.to(`driver_${nextCandidate.driver.userId._id}`).emit("rideExpired", {
      rideId: currentRide._id.toString(),
    });

    clearRideOfferTimer(currentRide._id);
    await offerRideToNextDriver(currentRide._id);
  }, OFFER_TIMEOUT_MS);

  activeOfferTimers.set(ride._id.toString(), timer);
  return populatedRide;
}

async function declineCurrentRideOffer(rideId, driverId) {
  console.log("DECLINE CALLED", rideId, driverId);
  const ride = await Ride.findById(rideId);
  if (!ride || ride.status !== "requested" || !ride.offeredDriverId) {
    console.log("Return 1");
    return null;
  }

  if (ride.offeredDriverId.toString() !== driverId.toString()) {
    console.log("Return 2");
    return null;
  }

  clearRideOfferTimer(ride._id);
  ride.offeredDriverId = null;
  ride.offerExpiresAt = null;
  await ride.save();
  console.log("redispatching");
  return offerRideToNextDriver(ride._id);
}

module.exports = {
  OFFER_TIMEOUT_MS,
  clearRideOfferTimer,
  offerRideToNextDriver,
  declineCurrentRideOffer,
  populateRide,
};
