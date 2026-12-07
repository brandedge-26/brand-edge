import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
    {
        packageType: { type: String, enum: ["growth", "custom"], default: "growth" },
        customPackageName: { type: String, trim: true, default: "" },
        price: { type: Number, required: true, min: 0 },
        qty: { type: Number, required: true, min: 1, default: 1 },
    },
    { _id: false }
);

const financeClientSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, trim: true, lowercase: true, default: "" },
        phone: { type: String, required: true, trim: true },
        items: { type: [itemSchema], required: true, validate: (v) => Array.isArray(v) && v.length > 0 },
        // Auto-computed sum of items' (price * qty) — kept as a stored field so
        // stats/sort queries don't need to re-aggregate the items array.
        monthlyAmount: { type: Number, default: 0, min: 0 },
        taxPercent: { type: Number, default: 0, min: 0 },
        currency: { type: String, default: "PKR" },
        nextDueDate: { type: Date, required: true },
        // Denormalized pointer to the most recently generated invoice — lets
        // the clients table show a working "download invoice" link without
        // a separate lookup query per row.
        latestInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: "Invoice", default: null },
        // Set to the `nextDueDate` value that was already push-notified as
        // overdue — becomes stale (no longer equal to nextDueDate) the moment
        // markClientPaid advances the due date, so it never needs resetting.
        lastOverdueNotifiedFor: { type: Date, default: null },
        // Day-by-day reminder tracking (4x/day from 2pm onward, starting the
        // day AFTER the one-time overdue alert above). overdueReminderDate
        // is a "YYYY-MM-DD" string; the count resets whenever it no longer
        // matches today, so nothing needs an explicit daily reset job.
        overdueReminderDate: { type: String, default: null },
        overdueReminderCount: { type: Number, default: 0 },
        status: { type: String, enum: ["active", "paused"], default: "active" },
        notes: { type: String, trim: true, default: "" },
    },
    { timestamps: true }
);

financeClientSchema.index({ status: 1, nextDueDate: 1 });

export const FinanceClient = mongoose.model("FinanceClient", financeClientSchema);
