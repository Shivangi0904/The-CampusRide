const Driver = require("../models/Driver");
const Ride = require("../models/Ride");
const { haversineDistance } = require("../utils/distanceCalculator");

class PriorityQueue {
  constructor() {
    this.items = [];
  }

  enqueue(value, priority) {
    this.items.push({ value, priority });
    this.items.sort((a, b) => a.priority - b.priority);
  }

  dequeue() {
    return this.items.shift();
  }

  isEmpty() {
    return this.items.length === 0;
  }
}

async function findNearestDriver(pickupLocation) {
  const onlineDrivers = await Driver.find({ isOnline: true }).populate("userId", "name rating");
  const queue = new PriorityQueue();

  onlineDrivers.forEach((driver) => {
    const priority = haversineDistance(driver.currentLocation, pickupLocation);
    queue.enqueue(driver, priority);
  });

  if (queue.isEmpty()) {
    return null;
  }

  const nearest = queue.dequeue();
  return {
    driver: nearest.value,
    distanceFromPickup: nearest.priority,
  };
}

async function getSortedAvailableDrivers(pickupLocation, excludedDriverIds = []) {
  const busyDriverIds = await Ride.distinct("driverId", {
    status: { $in: ["accepted", "ongoing"] },
    driverId: { $ne: null },
  });

  const normalizedExcludedIds = excludedDriverIds.map((id) => id.toString());
  const normalizedBusyIds = busyDriverIds.map((id) => id.toString());
  const onlineDrivers = await Driver.find({ isOnline: true }).populate("userId", "name rating phone");
  const queue = new PriorityQueue();

  onlineDrivers.forEach((driver) => {
    const driverId = driver._id.toString();
    if (normalizedExcludedIds.includes(driverId) || normalizedBusyIds.includes(driverId)) {
      return;
    }

    const priority = haversineDistance(driver.currentLocation, pickupLocation);
    queue.enqueue(driver, priority);
  });

  return queue.items.map(({ value, priority }) => ({
    driver: value,
    distanceFromPickup: priority,
  }));
}

module.exports = { findNearestDriver, getSortedAvailableDrivers, PriorityQueue };
