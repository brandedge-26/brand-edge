import { FinanceClient } from "../models/FinanceClient.js";
import { Invoice } from "../models/Invoice.js";
import { Counter } from "../models/Counter.js";
import { addOneMonthClamped } from "../utils/dateMonth.js";
import { startOfToday } from "../utils/dateDay.js";

const PAGE_SIZE = 25;

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveItemLabel = (item) => (item.packageType === "custom" ? (item.customPackageName || "Custom Package") : "Growth Package");

const sanitizeItems = (items) => (Array.isArray(items) ? items : []).map((it) => ({
    packageType: it.packageType === "custom" ? "custom" : "growth",
    customPackageName: it.customPackageName || "",
    price: Number(it.price) || 0,
    qty: Math.max(1, Number(it.qty) || 1),
}));

const computeMonthlyAmount = (items) => items.reduce((sum, it) => sum + it.price * it.qty, 0);

const plusDays = (date, days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
};

// Shared by createFinanceClient (first invoice, generated immediately so
// there's something to download right away) and markClientPaid (every
// invoice after that) — one invoice-number sequence either way.
const generateInvoiceForClient = async (client) => {
    const cycleDate = new Date(client.nextDueDate);
    const periodStart = new Date(cycleDate.getFullYear(), cycleDate.getMonth(), 1);
    const periodEnd = new Date(cycleDate.getFullYear(), cycleDate.getMonth() + 1, 0);
    const periodLabel = `${MONTH_NAMES[cycleDate.getMonth()]} ${cycleDate.getFullYear()}`;

    const counter = await Counter.findByIdAndUpdate(
        "invoice",
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: "after" }
    );
    const invoiceNumber = `BEC- ${counter.seq}`;

    const invoiceItems = client.items.map((it) => ({
        label: resolveItemLabel(it),
        price: it.price,
        qty: it.qty,
        total: it.price * it.qty,
    }));
    const amount = invoiceItems.reduce((sum, it) => sum + it.total, 0);
    const taxPercent = client.taxPercent || 0;
    const taxAmount = Math.round((amount * taxPercent) / 100);
    const totalAmount = amount + taxAmount;
    const generatedAt = new Date();

    return Invoice.create({
        invoiceNumber,
        financeClient: client._id,
        clientNameSnapshot: client.name,
        clientEmailSnapshot: client.email,
        clientPhoneSnapshot: client.phone,
        items: invoiceItems,
        amount,
        taxPercent,
        taxAmount,
        totalAmount,
        currency: client.currency,
        periodLabel,
        periodStart,
        periodEnd,
        generatedAt,
        dueDate: plusDays(generatedAt, 7),
    });
};

// Overdue/due-soon/pending is derived on read, never stored — this keeps the
// table, the filter, and the stat cards all agreeing on the same boundaries
// without a background job to keep a stored flag in sync.
const deriveDueStatus = (client, now = new Date()) => {
    if (client.status === "paused") return "paused";
    const today = startOfToday(now);
    if (new Date(client.nextDueDate) < today) return "overdue";
    if (new Date(client.nextDueDate) <= plusDays(today, 7)) return "due_soon";
    return "pending";
};

export const getFinanceClients = async (req, res, next) => {
    try {
        const { search = "", status = "", dueStatus = "", page = "1" } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const now = new Date();
        const today = startOfToday(now);
        const weekFromNow = plusDays(today, 7);

        const filter = {};
        if (search.trim()) {
            const re = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [{ name: re }, { email: re }, { phone: re }];
        }

        if (dueStatus === "overdue") {
            filter.status = "active";
            filter.nextDueDate = { $lt: today };
        } else if (dueStatus === "due_soon") {
            filter.status = "active";
            filter.nextDueDate = { $gte: today, $lte: weekFromNow };
        } else if (dueStatus === "pending") {
            filter.status = "active";
            filter.nextDueDate = { $gt: weekFromNow };
        } else if (status && ["active", "paused"].includes(status)) {
            filter.status = status;
        }

        const [clients, total] = await Promise.all([
            FinanceClient.find(filter).sort({ nextDueDate: 1 }).skip((pageNum - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
            FinanceClient.countDocuments(filter),
        ]);

        const data = clients.map((c) => ({ ...c, dueStatus: deriveDueStatus(c, now) }));

        res.json({
            success: true,
            data,
            pagination: {
                page: pageNum,
                pageSize: PAGE_SIZE,
                total,
                pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
            },
        });
    } catch (err) {
        next(err);
    }
};

export const getFinanceStats = async (req, res, next) => {
    try {
        const now = new Date();
        const today = startOfToday(now);
        const weekFromNow = plusDays(today, 7);

        const [activeClients, overdueCount, dueThisWeek, revenueAgg] = await Promise.all([
            FinanceClient.countDocuments({ status: "active" }),
            FinanceClient.countDocuments({ status: "active", nextDueDate: { $lt: today } }),
            FinanceClient.countDocuments({ status: "active", nextDueDate: { $gte: today, $lte: weekFromNow } }),
            FinanceClient.aggregate([
                { $match: { status: "active" } },
                { $group: { _id: null, total: { $sum: "$monthlyAmount" } } },
            ]),
        ]);

        res.json({
            success: true,
            data: {
                activeClients,
                overdueCount,
                dueThisWeek,
                totalMonthlyRevenue: revenueAgg[0]?.total || 0,
            },
        });
    } catch (err) {
        next(err);
    }
};

export const getFinanceClientDetail = async (req, res, next) => {
    try {
        const client = await FinanceClient.findById(req.params.id).lean();
        if (!client) return res.status(404).json({ success: false, message: "Client not found" });

        const invoices = await Invoice.find({ financeClient: client._id }).sort({ generatedAt: -1 }).lean();

        res.json({ success: true, data: { client: { ...client, dueStatus: deriveDueStatus(client) }, invoices } });
    } catch (err) {
        next(err);
    }
};

export const createFinanceClient = async (req, res, next) => {
    try {
        const { name, email, phone, items, taxPercent, nextDueDate, status, notes } = req.body;
        const cleanItems = sanitizeItems(items);
        if (cleanItems.length === 0) {
            return res.status(400).json({ success: false, message: "At least one item is required" });
        }
        const client = await FinanceClient.create({
            name, email, phone, items: cleanItems,
            monthlyAmount: computeMonthlyAmount(cleanItems),
            taxPercent, nextDueDate, status, notes,
        });

        // First invoice — generated immediately so there's something to
        // download right away, before any payment has come in.
        const invoice = await generateInvoiceForClient(client);
        client.latestInvoiceId = invoice._id;
        await client.save();

        res.status(201).json({ success: true, data: { ...client.toObject(), dueStatus: deriveDueStatus(client) } });
    } catch (err) {
        next(err);
    }
};

export const updateFinanceClient = async (req, res, next) => {
    try {
        const { name, email, phone, items, taxPercent, nextDueDate, status, notes } = req.body;

        const update = {};
        if (name !== undefined) update.name = name;
        if (email !== undefined) update.email = email;
        if (phone !== undefined) update.phone = phone;
        if (items !== undefined) {
            const cleanItems = sanitizeItems(items);
            if (cleanItems.length === 0) {
                return res.status(400).json({ success: false, message: "At least one item is required" });
            }
            update.items = cleanItems;
            update.monthlyAmount = computeMonthlyAmount(cleanItems);
        }
        if (taxPercent !== undefined) update.taxPercent = taxPercent;
        if (nextDueDate !== undefined) update.nextDueDate = nextDueDate;
        if (status !== undefined) update.status = status;
        if (notes !== undefined) update.notes = notes;

        const client = await FinanceClient.findByIdAndUpdate(
            req.params.id,
            update,
            { returnDocument: "after", runValidators: true }
        ).lean();
        if (!client) return res.status(404).json({ success: false, message: "Client not found" });

        res.json({ success: true, data: { ...client, dueStatus: deriveDueStatus(client) } });
    } catch (err) {
        next(err);
    }
};

export const deleteFinanceClient = async (req, res, next) => {
    try {
        const deleted = await FinanceClient.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ success: false, message: "Client not found" });
        res.json({ success: true });
    } catch (err) {
        next(err);
    }
};

export const markClientPaid = async (req, res, next) => {
    try {
        const client = await FinanceClient.findById(req.params.id);
        if (!client) return res.status(404).json({ success: false, message: "Client not found" });

        const invoice = await generateInvoiceForClient(client);
        client.latestInvoiceId = invoice._id;
        client.nextDueDate = addOneMonthClamped(client.nextDueDate);
        await client.save();

        res.status(201).json({
            success: true,
            data: { client: { ...client.toObject(), dueStatus: deriveDueStatus(client) }, invoice },
        });
    } catch (err) {
        next(err);
    }
};

export const getInvoice = async (req, res, next) => {
    try {
        const invoice = await Invoice.findById(req.params.invoiceId).lean();
        if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
        res.json({ success: true, data: invoice });
    } catch (err) {
        next(err);
    }
};
