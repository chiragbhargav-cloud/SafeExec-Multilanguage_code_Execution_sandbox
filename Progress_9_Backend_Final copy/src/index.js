const express = require('express')
const app = express();
require('dotenv').config();
const main =  require('./config/db')
const cookieParser =  require('cookie-parser');
const authRouter = require("./routes/userAuth");
const redisClient = require('./config/redis');
const problemRouter = require("./routes/problemCreator");
const submitRouter = require("./routes/submit")
const assistantRouter = require("./routes/assistant");

const configuredOrigins = new Set(
    (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || "")
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean)
);
configuredOrigins.add("https://safe-exec-multilanguage-code-execut-omega.vercel.app");
configuredOrigins.add("https://safe-exec-multilanguage-code-execut-iota.vercel.app");

function isAllowedOrigin(origin) {
    if (!origin) return false;
    if (configuredOrigins.has(origin)) return true;
    if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin)) return true;
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (isAllowedOrigin(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Vary", "Origin");
    }

    if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Access-Control-Max-Age", "86400");
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());
app.use(cookieParser());

app.use('/user',authRouter);
app.use('/problem',problemRouter);
app.use('/submission',submitRouter);
app.use('/assistant',assistantRouter);


const InitalizeConnection = async ()=>{
    try{
        if (!process.env.PORT) {
            throw new Error("Missing PORT");
        }
        if (!process.env.DB_CONNECT_STRING) {
            throw new Error("Missing DB_CONNECT_STRING");
        }
        if (!process.env.JWT_KEY) {
            throw new Error("Missing JWT_KEY");
        }
        if (!process.env.RAPIDAPI_KEY) {
            throw new Error("Missing RAPIDAPI_KEY");
        }
        await Promise.all([main(),redisClient.connect()]);
        console.log("DB Connected");
        
        app.listen(process.env.PORT, ()=>{
            console.log("Server listening at port number: "+ process.env.PORT);
        })

    }
    catch(err){
        console.log("Error: "+err);
        process.exit(1);
    }
}


InitalizeConnection();

