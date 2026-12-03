import { Message } from "../models/Message.js";

const PAGE_SIZE = 25;

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getReplies = async (req, res, next) => {
    try {
        const { tab = "all", category = "", inbox = "", search = "", page = "1" } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);

        const match = { direction: "inbound" };
        if (tab === "unread") match.is_read = { $ne: true };
        if (tab === "read") match.is_read = true;
        if (category) match.category = category;
        if (inbox) match.inbox = inbox;

        const basePipeline = [
            { $match: match },
            // Join with the single most-recent lead for this email — if the
            // leads collection ever has more than one document sharing the
            // same email (e.g. after a collection copy/merge), a plain
            // localField/foreignField $lookup fans out and duplicates this
            // reply once per matching lead. Capping at 1 here prevents that.
            {
                $lookup: {
                    from: "leads",
                    let: { email: "$lead_email" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$email", "$$email"] } } },
                        { $sort: { _id: -1 } },
                        { $limit: 1 },
                    ],
                    as: "lead",
                },
            },
            { $unwind: { path: "$lead", preserveNullAndEmptyArrays: true } },
        ];

        if (search.trim()) {
            const re = new RegExp(escapeRegex(search.trim()), "i");
            basePipeline.push({
                $match: {
                    $or: [
                        { "lead.first_name": re },
                        { "lead.last_name": re },
                        { "lead.company": re },
                        { lead_email: re },
                    ],
                },
            });
        }

        const [items, totalAgg, countsAgg] = await Promise.all([
            Message.aggregate([
                ...basePipeline,
                { $sort: { _id: -1 } },
                { $skip: (pageNum - 1) * PAGE_SIZE },
                { $limit: PAGE_SIZE },
            ]),
            Message.aggregate([...basePipeline, { $count: "total" }]),
            Message.aggregate([
                { $match: { direction: "inbound" } },
                { $group: { _id: { $eq: ["$is_read", true] }, count: { $sum: 1 } } },
            ]),
        ]);

        const total = totalAgg[0]?.total || 0;
        const readCount = countsAgg.find((c) => c._id === true)?.count || 0;
        const unreadCount = countsAgg.find((c) => c._id === false)?.count || 0;

        res.json({
            success: true,
            data: items,
            pagination: {
                page: pageNum,
                pageSize: PAGE_SIZE,
                total,
                pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
            },
            counts: { all: readCount + unreadCount, unread: unreadCount, read: readCount },
        });
    } catch (err) {
        next(err);
    }
};

export const getUnreadReplyCount = async (req, res, next) => {
    try {
        const count = await Message.countDocuments({ direction: "inbound", is_read: { $ne: true } });
        res.json({ success: true, data: { count } });
    } catch (err) {
        next(err);
    }
};

export const markAllRepliesRead = async (req, res, next) => {
    try {
        await Message.updateMany({ direction: "inbound", is_read: { $ne: true } }, { $set: { is_read: true } });
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
};

export const updateReplyReadStatus = async (req, res, next) => {
    try {
        const { is_read } = req.body;
        if (typeof is_read !== "boolean") {
            return res.status(400).json({ success: false, message: "is_read must be a boolean" });
        }
        const message = await Message.findByIdAndUpdate(
            req.params.id,
            { is_read },
            { returnDocument: "after" }
        ).lean();
        if (!message) return res.status(404).json({ success: false, message: "Message not found" });
        res.json({ success: true, data: message });
    } catch (err) {
        next(err);
    }
};
