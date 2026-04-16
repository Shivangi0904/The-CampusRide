const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Driver = require("../models/Driver");
const { signToken } = require("../utils/jwt");

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    rating: user.rating,
    ratingsCount: user.ratingsCount,
  };
}

async function signup(req, res) {
  const { name, phone, password, role, vehicleNumber } = req.body;
  const existing = await User.findOne({ phone });
  if (existing) {
    return res.status(400).json({ message: "Phone already registered" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, phone, password: hashedPassword, role });

  if (role === "driver") {
    await Driver.create({
      userId: user._id,
      vehicleNumber: vehicleNumber || "IISER-CAMPUS-01",
    });
  }

  return res.status(201).json({
    token: signToken(user),
    user: sanitizeUser(user),
  });
}

async function login(req, res) {
  const { phone, password, role } = req.body;
  const user = await User.findOne({ phone });

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid || user.role !== role) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  return res.json({
    token: signToken(user),
    user: sanitizeUser(user),
  });
}

module.exports = { signup, login };
