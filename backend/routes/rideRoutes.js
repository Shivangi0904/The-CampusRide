const router = require("express").Router();
const { auth, allowRoles } = require("../middleware/auth");
const {
  createRide,
  getMyHistory,
  getRide,
  cancelRide,
  acceptRide,
  declineRide,
  updateRideStatus,
  rateDriver,
} = require("../controllers/rideController");

router.post("/", auth, allowRoles("student"), createRide);
router.get("/history/me", auth, allowRoles("student"), getMyHistory);
router.get("/:id", auth, getRide);
router.put("/cancel/:rideId", auth, allowRoles("student"), cancelRide);
router.post("/accept/:rideId", auth, allowRoles("driver"), acceptRide);
router.post("/decline/:rideId", auth, allowRoles("driver"), declineRide);
router.put("/status/:rideId", auth, allowRoles("driver"), updateRideStatus);
router.post("/rate/:rideId", auth, allowRoles("student"), rateDriver);

module.exports = router;
