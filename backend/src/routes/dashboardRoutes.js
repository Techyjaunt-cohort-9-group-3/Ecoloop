import { Router } from "express";
import {
  getCollectorDashboard,
  getRecyclerDashboard,
  getSupplierDashboard,
} from "../controllers/dashboardController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/supplier", requireRole("supplier"), getSupplierDashboard);
router.get("/collector", requireRole("collector"), getCollectorDashboard);
router.get("/recycler", requireRole("recycler"), getRecyclerDashboard);

export default router;
