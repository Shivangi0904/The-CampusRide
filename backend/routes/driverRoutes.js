const router = require("express").Router();
const { auth, allowRoles } = require("../middleware/auth");
const { uploadPaymentQr } = require("../middleware/upload");
const { toggleStatus, updateLocation, earnings, getMyDriverProfile, updateQrCode, updatePaymentDetails, uploadQrCode } = require("../controllers/driverController");

router.post("/status", auth, allowRoles("driver"), toggleStatus);
router.post("/location", auth, allowRoles("driver"), updateLocation);
router.get("/earnings/me", auth, allowRoles("driver"), earnings);
router.get("/me", auth, allowRoles("driver"), getMyDriverProfile);
router.put("/qr-code", auth, allowRoles("driver"), updateQrCode);
router.put("/payment-details", auth, allowRoles("driver"), updatePaymentDetails);
router.post("/qr-code/upload", auth, allowRoles("driver"), uploadPaymentQr.single("qrCode"), uploadQrCode);

module.exports = router;
