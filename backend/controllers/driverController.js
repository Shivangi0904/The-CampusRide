const Driver = require("../models/Driver");
const Ride = require("../models/Ride");

async function toggleStatus(req, res) {
  const { isOnline } = req.body;
  const driver = await Driver.findOneAndUpdate({ userId: req.user._id }, { isOnline }, { new: true });
  return res.json(driver);
}

async function updateLocation(req, res) {
  const { lat, lng } = req.body;
  const driver = await Driver.findOneAndUpdate(
    { userId: req.user._id },
    { currentLocation: { lat, lng } },
    { new: true }
  );
  return res.json(driver);
}

async function earnings(req, res) {
  const driver = await Driver.findOne({ userId: req.user._id }).populate("userId", "name rating");
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const completedToday = await Ride.find({
    driverId: driver?._id,
    status: "completed",
    updatedAt: { $gte: todayStart },
  });

  return res.json({
    todayEarnings: completedToday.reduce((sum, ride) => sum + ride.fare, 0),
    totalRides: await Ride.countDocuments({ driverId: driver?._id, status: "completed" }),
    vehicleNumber: driver?.vehicleNumber,
    qrCodeUrl: driver?.qrCodeUrl || "",
    upiId: driver?.upiId || "",
    rating: driver?.userId?.rating || 5,
  });
}

async function getMyDriverProfile(req, res) {
  const driver = await Driver.findOne({ userId: req.user._id }).populate("userId", "name rating phone");
  if (!driver) {
    return res.status(404).json({ message: "Driver profile not found" });
  }
  return res.json(driver);
}

async function updateQrCode(req, res) {
  const { qrCodeUrl, upiId } = req.body;
  const driver = await Driver.findOneAndUpdate(
    { userId: req.user._id },
    { qrCodeUrl: qrCodeUrl || "", upiId: upiId || "" },
    { new: true }
  ).populate("userId", "name rating phone");

  if (!driver) {
    return res.status(404).json({ message: "Driver profile not found" });
  }

  return res.json(driver);
}

async function updatePaymentDetails(req, res) {
  const { qrCodeUrl, upiId } = req.body;
  const normalizedUpiId = (upiId || "").trim();
  const normalizedQrCodeUrl = (qrCodeUrl || "").trim();

  if (normalizedUpiId && !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(normalizedUpiId)) {
    return res.status(400).json({ message: "Please enter a valid UPI ID like name@bank" });
  }

  const driver = await Driver.findOneAndUpdate(
    { userId: req.user._id },
    { qrCodeUrl: normalizedQrCodeUrl, upiId: normalizedUpiId },
    { new: true }
  ).populate("userId", "name rating phone");

  if (!driver) {
    return res.status(404).json({ message: "Driver profile not found" });
  }

  return res.json(driver);
}

async function uploadQrCode(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "QR image is required" });
  }

  const qrCodeUrl = `${req.protocol}://${req.get("host")}/uploads/qr/${req.file.filename}`;
  const driver = await Driver.findOneAndUpdate(
    { userId: req.user._id },
    { qrCodeUrl },
    { new: true }
  ).populate("userId", "name rating phone");

  if (!driver) {
    return res.status(404).json({ message: "Driver profile not found" });
  }

  return res.json(driver);
}

module.exports = { toggleStatus, updateLocation, earnings, getMyDriverProfile, updateQrCode, updatePaymentDetails, uploadQrCode };
