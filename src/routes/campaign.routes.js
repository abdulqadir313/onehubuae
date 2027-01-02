const express = require("express");
const router = express.Router();
const CampaignController = require("../controllers/campaign.controller");
const jwtController = require("../config/jwtVerify");

const { getCampaigns,registerCampaign,registerCampaignWithAdmin, getCampaignDetails,editCampaign,deleteCampaign, saveCampaignPorposal, getCampaignsByFilters } = CampaignController();
router.post("/add-campaign-with-admin", registerCampaignWithAdmin);
router.get("/get-campaign-details", getCampaignDetails); 
router.use(jwtController.protect);
router.post("/add-campaign", registerCampaign);
router.get("/get-campaigns", getCampaigns);
router.get("/get-campaigns-by-filters", getCampaignsByFilters);
router.put("/edit-campaign", editCampaign);
router.delete("/delete-campaign", deleteCampaign);
router.post("/add-campaign-proposal", saveCampaignPorposal);

module.exports = router;
