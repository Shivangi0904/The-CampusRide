const Driver = require("../models/Driver");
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

module.exports = { findNearestDriver, PriorityQueue };
