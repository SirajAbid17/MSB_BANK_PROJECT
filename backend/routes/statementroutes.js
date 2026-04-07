const express = require("express");
const { Authmiddleware } = require("../middlewae/Authmiddleware");
const { GetStatement, DownloadStatementPDF } = require("../controllers/statementcontroller");

const router = express.Router();

router.get("/:accountId", Authmiddleware, GetStatement);
router.get("/:accountId/pdf", Authmiddleware, DownloadStatementPDF);

module.exports = router;