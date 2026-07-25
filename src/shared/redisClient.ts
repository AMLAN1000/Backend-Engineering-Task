import Redis from "ioredis";
import config from "../config";

const redisClient = new Redis(config.redis_url || "redis://localhost:6379");

redisClient.on("connect", () => console.log("Redis connected"));
redisClient.on("error", (err) => console.error("Redis error:", err));

export default redisClient;
