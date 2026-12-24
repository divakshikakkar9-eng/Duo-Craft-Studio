import dns from "node:dns";
import mongoose from "mongoose";

const connectDB = async (uri = process.env.MONGO_URI) => {
    const connectionUri = uri?.trim();
    if (!connectionUri) {
        throw new Error("MONGO_URI must be configured before connecting to MongoDB.");
    }

    const dnsServers = process.env.MONGO_DNS_SERVERS
        ?.split(",")
        .map((server) => server.trim())
        .filter(Boolean);
    if (dnsServers?.length) dns.setServers(dnsServers);

    try {
        await mongoose.connect(connectionUri, {
            serverSelectionTimeoutMS: 10000,
            maxPoolSize: 10
        });
    } catch (error) {
        throw new Error("Could not connect to MongoDB. Verify MONGO_URI and database availability.", { cause: error });
    }

    console.info("MongoDB connected.");
    return mongoose.connection;
};

export default connectDB;