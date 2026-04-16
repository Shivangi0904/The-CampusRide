const Driver = require("../models/Driver");
const Ride = require("../models/Ride");
const User = require("../models/User");

async function overview(_req, res) {
  const [totalRides, activeDrivers, allUsers, completedRides] = await Promise.all([
    Ride.countDocuments(),
    Driver.countDocuments({ isOnline: true }),
    User.find().select("-password").sort({ createdAt: -1 }),
    Ride.find({ status: "completed" }),
  ]);

  return res.json({
    stats: {
      totalRides,
      activeDrivers,
      revenue: completedRides.reduce((sum, ride) => sum + ride.fare, 0),
      totalUsers: allUsers.length,
    },
    users: allUsers,
  });
}

module.exports = { overview };
