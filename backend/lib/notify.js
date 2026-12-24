import Notification from "../models/Notification.js";
import User from "../models/User.js";

export async function notifyUser({ recipient, type = "system", title, message, link = "/portal" }) {
    if (!recipient) return;
    try {
        await Notification.create({
            recipient,
            type,
            title: title.slice(0, 120),
            message: message.slice(0, 300),
            link: link.slice(0, 200)
        });
    } catch (error) {
        console.error("Failed to create notification:", error.name);
    }
}

export async function notifyTeam({ excludeUserId = null, type = "system", title, message, link = "/portal" }) {
    try {
        const filter = { role: "admin", isActive: true };
        if (excludeUserId) filter._id = { $ne: excludeUserId };
        const members = await User.find(filter).select("_id").lean();
        if (!members.length) return;

        await Notification.insertMany(
            members.map((member) => ({
                recipient: member._id,
                type,
                title: title.slice(0, 120),
                message: message.slice(0, 300),
                link: link.slice(0, 200)
            })),
            { ordered: false }
        );
    } catch (error) {
        console.error("Failed to notify team:", error.name);
    }
}
