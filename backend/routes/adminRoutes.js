const router = require("express").Router();
const { auth, allowRoles } = require("../middleware/auth");
const { overview } = require("../controllers/adminController");

router.get("/overview", auth, allowRoles("admin"), overview);

module.exports = router;
