const jwt = require("jsonwebtoken");

function signToken(user) {
  return jwt.sign(
    { userId: user._id, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

module.exports = { signToken };
