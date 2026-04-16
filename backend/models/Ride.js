const mongoose = require("mongoose");

const pointSchema = new mongoose.Schema(
  {
    lat: Number,
    lng: Number,
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", default: null },
    pickup: { type: String, required: true },
    drop: { type: String, required: true },
    pickupLocation: { type: pointSchema, required: true },
    dropLocation: { type: pointSchema, required: true },
    distance: { type: Number, required: true },
    fare: { type: Number, required: true },
    etaMinutes: { type: Number, default: null },
    studentRating: { type: Number, min: 1, max: 5, default: null },
    status: {
      type: String,
      enum: ["requested", "accepted", "ongoing", "completed", "cancelled"],
      default: "requested",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ride", rideSchema);
