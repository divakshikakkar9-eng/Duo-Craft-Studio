import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { defaultServices } from "../data/defaultServices.js";
import Service from "../models/Service.js";
import User from "../models/User.js";

async function seedServices() {
    const slugs = defaultServices.map((service) => service.slug);
    await Service.bulkWrite(defaultServices.map((service) => ({
        updateOne: {
            filter: { slug: service.slug },
            update: { $set: service },
            upsert: true
        }
    })));
    const archived = await Service.updateMany(
        { slug: { $nin: slugs }, isActive: { $ne: false } },
        { $set: { isActive: false } }
    );
    console.info(`Service catalog synced (${defaultServices.length} active defaults; ${archived.modifiedCount} old services archived).`);
}

async function seedAdminIfConfigured() {
    const existing = await User.exists({ role: "admin" });
    if (existing) {
        console.info("Admin account already exists; skipped.");
        return;
    }

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        console.info("ADMIN_EMAIL/ADMIN_PASSWORD not set; skipped admin creation.");
        return;
    }
    if (ADMIN_PASSWORD.length < 12) {
        throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
    }

    await User.create({
        name: (ADMIN_NAME?.trim() || "Duo Studio Admin").slice(0, 100),
        email: ADMIN_EMAIL.trim().toLowerCase(),
        passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
        role: "admin"
    });
    console.info("Initial admin account created.");
}

async function run() {
    await connectDB();
    await Service.createIndexes();
    await User.createIndexes();
    await seedServices();
    await seedAdminIfConfigured();
}

run()
    .catch((error) => {
        console.error("Seed failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
