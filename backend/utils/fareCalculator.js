function calculateFare(distanceKm) {
  return Number((30 + distanceKm * 10).toFixed(2));
}

module.exports = { calculateFare };
