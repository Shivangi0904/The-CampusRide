const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    vehicleNumber: { type: String, default: "IISER-CAMPUS-01" },
    isOnline: { type: Boolean, default: false },
    currentLocation: {
      lat: { type: Number, default: 23.2853 },
      lng: { type: Number, default: 77.2746 },
    },
    qrCodeUrl: { type: String, default: "" },
    upiId: { type: String, default: "" },
    todayEarnings: { type: Number, default: 0 },
    totalCompletedRides: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Driver", driverSchema);
