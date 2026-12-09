const express = require('express');
const assistantRouter = express.Router();
const userMiddleware = require("../middleware/userMiddleware");
const {chatWithAssistant} = require("../controllers/assistant");

assistantRouter.post('/chat', userMiddleware, chatWithAssistant);

module.exports = assistantRouter;
