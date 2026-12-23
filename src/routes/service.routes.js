const express = require("express");
const router = express.Router();

const ServicesController = require("../controllers/service.controller");
const jwtController = require("../config/jwtVerify");
const { getAllServices} = ServicesController();

router.get("/get-all-services", getAllServices);
router.use(jwtController.protect);
module.exports = router;
