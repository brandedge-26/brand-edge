import { setVapidDetails, sendNotification } from "web-push";
import { PushSubscription } from "../models/PushSubscription.js";
import { FinanceClient } from "../models/FinanceClient.js";
import { Notification } from "../models/Notification.js";
import { ENV } from "../config/envs.js";
import { startOfToday } from "../utils/dateDay.js";

const vapidConfigured = !!(ENV.VAPID_PUBLIC_KEY && ENV.VAPID_PRIVATE_KEY && ENV.VAPID_SUBJECT);
if (vapidConfigured) {
    setVapidDetails(ENV.VAPID_SUBJECT, ENV.VAPID_PUBLIC_KEY, ENV.VAPID_PRIVATE_KEY);
}

// From the day AFTER the one-time "just became overdue" alert, remind up to
// 4x/day — only from 2pm onward — for as long as the client stays unpaid.
const REMINDER_SLOT_HOURS = [14, 16, 18, 20];

export const subscribe = async (req, res, next) => {
    try {
        const { endpoint, keys } = req.body;
        if (!endpoint || !keys?.p256dh || !keys?.auth) {
            return res.status(400).json({ success: false, message: "Invalid subscription" });
        }
        await PushSubscription.findOneAndUpdate(
            { endpoint },
            { endpoint, keys, userAgent: req.headers["user-agent"] || "", lastSeenAt: new Date() },
            { upsert: true, setDefaultsOnInsert: true }
        );
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
};

export const unsubscribe = async (req, res, next) => {
    try {
        const { endpoint } = req.body;
        if (endpoint) await PushSubscription.deleteOne({ endpoint });
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
};

export const checkOverdueAndNotify = async (req, res, next) => {
    try {
        if (!ENV.CRON_SECRET || req.headers["x-cron-secret"] !== ENV.CRON_SECRET) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        if (!vapidConfigured) {
            return res.status(500).json({ success: false, message: "Push notifications not configured" });
        }

        const now = new Date();
        const today = startOfToday(now);
        // Local calendar-day string — NOT toISOString(), which converts to
        // UTC first and can shift the date backward a day in positive-offset
        // timezones (e.g. local midnight in PKT is still "yesterday" in UTC).
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const currentHour = now.getHours();

        const overdueClients = await FinanceClient.find({
            status: "active",
            nextDueDate: { $lt: today },
        });

        if (overdueClients.length === 0) {
            return res.json({ success: true, notified: 0, pruned: 0 });
        }

        const subscriptions = await PushSubscription.find().lean();
        const staleEndpoints = new Set();
        let notifiedCount = 0;

        for (const client of overdueClients) {
            const isFirstAlert = !client.lastOverdueNotifiedFor
                || client.lastOverdueNotifiedFor.getTime() !== client.nextDueDate.getTime();

            let reminderDate = client.overdueReminderDate;
            let reminderCount = client.overdueReminderCount || 0;
            if (reminderDate !== todayStr) {
                reminderDate = todayStr;
                reminderCount = 0; // new day — counter starts over
            }

            let shouldNotify = isFirstAlert;
            if (!isFirstAlert && reminderCount < REMINDER_SLOT_HOURS.length && currentHour >= REMINDER_SLOT_HOURS[reminderCount]) {
                shouldNotify = true;
                reminderCount += 1;
            }

            if (!shouldNotify) continue;

            const dueDateStr = new Date(client.nextDueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
            const payload = JSON.stringify({
                title: "Payment Overdue",
                body: `${client.name} — Rs ${Math.round(client.monthlyAmount).toLocaleString("en-US")} overdue since ${dueDateStr}`,
                url: "/finance",
            });

            await Promise.all(subscriptions.map(async (sub) => {
                try {
                    await sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload);
                } catch (err) {
                    if (err.statusCode === 404 || err.statusCode === 410) staleEndpoints.add(sub.endpoint);
                }
            }));

            // Mirror the same alert inside the admin's own notification bell
            // (/notifications) — not just as a device push.
            await Notification.create({
                type: "Finance",
                title: "Payment Overdue",
                description: `${client.name} — Rs ${Math.round(client.monthlyAmount).toLocaleString("en-US")} overdue since ${dueDateStr}`,
                refId: String(client._id),
            });

            await FinanceClient.updateOne(
                { _id: client._id, nextDueDate: client.nextDueDate },
                { $set: {
                    lastOverdueNotifiedFor: client.nextDueDate,
                    overdueReminderDate: reminderDate,
                    overdueReminderCount: reminderCount,
                } }
            );
            notifiedCount++;
        }

        if (staleEndpoints.size) {
            await PushSubscription.deleteMany({ endpoint: { $in: [...staleEndpoints] } });
        }

        res.json({ success: true, notified: notifiedCount, pruned: staleEndpoints.size });
    } catch (err) {
        next(err);
    }
};
