import { Router } from "express";
import {
    getFinanceClients,
    getFinanceStats,
    getFinanceClientDetail,
    createFinanceClient,
    updateFinanceClient,
    deleteFinanceClient,
    markClientPaid,
    getInvoice,
} from "../controllers/finance.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

const router = Router();

router.get("/clients", authenticate, getFinanceClients);
router.get("/stats", authenticate, getFinanceStats);
router.get("/clients/:id", authenticate, getFinanceClientDetail);
router.post("/clients", authenticate, createFinanceClient);
router.patch("/clients/:id", authenticate, updateFinanceClient);
router.delete("/clients/:id", authenticate, deleteFinanceClient);
router.post("/clients/:id/mark-paid", authenticate, markClientPaid);
router.get("/invoices/:invoiceId", authenticate, getInvoice);

export default router;
