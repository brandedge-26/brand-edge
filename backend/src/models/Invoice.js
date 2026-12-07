import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
    {
        label: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, required: true },
        total: { type: Number, required: true },
    },
    { _id: false }
);

const invoiceSchema = new mongoose.Schema(
    {
        invoiceNumber: { type: String, required: true, unique: true },
        financeClient: { type: mongoose.Schema.Types.ObjectId, ref: "FinanceClient", required: true },
        clientNameSnapshot: { type: String, required: true },
        clientEmailSnapshot: { type: String, default: "" },
        clientPhoneSnapshot: { type: String, default: "" },
        items: { type: [invoiceItemSchema], required: true },
        amount: { type: Number, required: true },
        taxPercent: { type: Number, default: 0 },
        taxAmount: { type: Number, default: 0 },
        totalAmount: { type: Number, required: true },
        currency: { type: String, default: "PKR" },
        periodLabel: { type: String, required: true },
        periodStart: { type: Date, required: true },
        periodEnd: { type: Date, required: true },
        generatedAt: { type: Date, default: Date.now },
        // Payment terms: always exactly 7 days from the invoice (generatedAt)
        // date — independent of periodEnd/the billing cycle's calendar month.
        dueDate: { type: Date, required: true },
    },
    { timestamps: true }
);

invoiceSchema.index({ financeClient: 1, generatedAt: -1 });

export const Invoice = mongoose.model("Invoice", invoiceSchema);
