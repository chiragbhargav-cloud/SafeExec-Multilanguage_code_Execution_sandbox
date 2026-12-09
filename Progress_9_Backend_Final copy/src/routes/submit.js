
const express = require('express');
const submitRouter = express.Router();
const userMiddleware = require("../middleware/userMiddleware");
const {submitCode,runCode,getMySubmissions} = require("../controllers/userSubmission");

submitRouter.get("/mine", userMiddleware, getMySubmissions);
submitRouter.post("/submit/:id", userMiddleware, submitCode);
submitRouter.post("/run/:id",userMiddleware,runCode);

module.exports = submitRouter;
