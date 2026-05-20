const express = require("express");
const { supabase } = require("../config/supabase");
const { asyncHandler } = require("../utils/async-handler");
const { ok, fail } = require("../utils/http");
const {
  listUsers,
  createUser,
  deleteUserById,
  updateUserById,
} = require("../utils/user-repo");

function isMissingTableError(error) {
  if (!error) return false;
  const message = String(error.message || "").toLowerCase();
  return (
    message.includes("could not find the table") ||
    message.includes("relation") ||
    message.includes("does not exist")
  );
}

const router = express.Router();

router.get(
  "/:zpId/setup",
  asyncHandler(async (req, res) => {
    const { zpId } = req.params;
    const { data, error } = await supabase
      .from("zps")
      .select("*")
      .eq("id", zpId)
      .maybeSingle();
    if (error) return fail(res, error.message, 500);
    return ok(res, data);
  }),
);

router.post(
  "/setup",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const row = {
      id: payload.id || `zp-${Date.now()}`,
      zp_name: payload.zpName,
      contact: payload.contact,
      is_complete: !!payload.isComplete,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("zps")
      .upsert(row, { onConflict: "id" })
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const { data, error } = await listUsers();

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.post(
  "/users",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const { data, error } = await createUser({
      username: payload.username,
      role: payload.role,
      assignedTo: {
        talukId: payload.talukId,
        gpId: payload.gpId,
        mrfId: payload.mrfId,
      },
    });

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.get(
  "/taluks",
  asyncHandler(async (req, res) => {
    const { data, error } = await supabase
      .from("taluks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.post(
  "/taluks",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const row = {
      id: payload.id || `taluk-${Date.now()}`,
      zp_id: payload.zpId || null,
      taluk_name: payload.talukName,
      name: payload.talukName,
      contact: payload.contact,
      households: payload.households ?? 0,
      shops: payload.shops ?? 0,
      institutions: payload.institutions ?? 0,
      swm_sheds: payload.swmSheds ?? 0,
      vehicles_count: payload.vehiclesCount ?? 0,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("taluks")
      .insert(row)
      .select("*")
      .single();
    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.post(
  "/mappings",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};

    if (!payload.gpId || !payload.mrfId) {
      return fail(res, "gpId and mrfId are required", 400);
    }

    const [{ data: gp, error: gpError }, { data: mrf, error: mrfError }] =
      await Promise.all([
        supabase
          .from("gps")
          .select("id, gp_name")
          .eq("id", payload.gpId)
          .maybeSingle(),
        supabase
          .from("mrfs")
          .select("id, mrf_name")
          .eq("id", payload.mrfId)
          .maybeSingle(),
      ]);

    if (gpError) return fail(res, gpError.message, 500);
    if (mrfError) return fail(res, mrfError.message, 500);
    if (!gp) return fail(res, "Selected GP not found", 404);
    if (!mrf) return fail(res, "Selected MRF not found", 404);

    const { data: existing, error: existingError } = await supabase
      .from("gp_mrf_mappings")
      .select("id")
      .eq("gp_id", payload.gpId)
      .maybeSingle();

    if (existingError && existingError.code !== "PGRST116") {
      return fail(res, existingError.message, 500);
    }

    if (existing) {
      return fail(res, "This GP is already mapped to an MRF", 409);
    }

    const row = {
      id: payload.id || `map-${Date.now()}`,
      gp_id: payload.gpId,
      gp_name: gp.gp_name || null,
      mrf_id: payload.mrfId,
      mrf_name: mrf.mrf_name || null,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("gp_mrf_mappings")
      .insert(row)
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.get(
  "/mappings",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase
      .from("gp_mrf_mappings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.delete(
  "/mappings/:mappingId",
  asyncHandler(async (req, res) => {
    const { mappingId } = req.params;

    const { error } = await supabase
      .from("gp_mrf_mappings")
      .delete()
      .eq("id", mappingId);

    if (error) return fail(res, error.message, 500);
    return ok(res, { deleted: true });
  }),
);

router.get(
  "/gps",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase
      .from("gps")
      .select("id, gp_name, taluk_id, taluk_name")
      .order("gp_name", { ascending: true });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.get(
  "/mrfs",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase
      .from("mrfs")
      .select("id, mrf_name, taluk_id")
      .order("mrf_name", { ascending: true });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.patch(
  "/users/:userId",
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const payload = req.body || {};
    const { data, error } = await updateUserById(userId, {
      talukId: payload.talukId,
      gpId: payload.gpId,
      mrfId: payload.mrfId,
    });
    if (error) return fail(res, error.message, 500);
    return ok(res, data, 200);
  }),
);

router.delete(
  "/users/:userId",
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { error } = await deleteUserById(userId);
    if (error) return fail(res, error.message, 500);
    return ok(res, { deleted: true });
  }),
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const [taluksQ, gpsQ, wasteQ, finQ, wasteReceivedQ, swmShedsQ] =
      await Promise.all([
        supabase
          .from("taluks")
          .select("id, vehicles_count", { count: "exact" }),
        supabase.from("gps").select("households, shops, institutions"),
        supabase
          .from("daily_waste_entries")
          .select("wet_waste, dry_waste, sanitary_waste"),
        supabase
          .from("financial_entries")
          .select(
            "date, plastic_sold, rdf, road_usage, total_revenue, expenses, profit_loss, other_waste",
          ),
        supabase.from("waste_received").select("weighbridge_weight"),
        supabase.from("swm_sheds").select("id", { count: "exact", head: true }),
      ]);

    if (taluksQ.error && !isMissingTableError(taluksQ.error)) {
      return fail(res, "Failed to load total taluks", 500, {
        error: taluksQ.error.message,
      });
    }
    if (gpsQ.error && !isMissingTableError(gpsQ.error)) {
      return fail(res, "Failed to load GP metrics", 500, {
        error: gpsQ.error.message,
      });
    }
    if (wasteQ.error && !isMissingTableError(wasteQ.error)) {
      return fail(res, "Failed to load waste metrics", 500, {
        error: wasteQ.error.message,
      });
    }
    if (finQ.error && !isMissingTableError(finQ.error)) {
      return fail(res, "Failed to load financial metrics", 500, {
        error: finQ.error.message,
      });
    }
    if (wasteReceivedQ.error && !isMissingTableError(wasteReceivedQ.error)) {
      return fail(res, "Failed to load received waste metrics", 500, {
        error: wasteReceivedQ.error.message,
      });
    }
    if (swmShedsQ.error && !isMissingTableError(swmShedsQ.error)) {
      return fail(res, "Failed to load SWM sheds count", 500, {
        error: swmShedsQ.error.message,
      });
    }

    const taluks = taluksQ.data || [];
    const gps = gpsQ.data || [];
    const waste = wasteQ.data || [];
    const financials = finQ.data || [];
    const receivedWaste = wasteReceivedQ.data || [];

    const totalPlasticSold = financials.reduce(
      (s, r) => s + Number(r.plastic_sold || 0),
      0,
    );
    const totalPlasticSentToRDF = financials.reduce(
      (s, r) => s + Number(r.rdf || 0),
      0,
    );
    const totalPlasticSentForRoad = financials.reduce(
      (s, r) => s + Number(r.road_usage || 0),
      0,
    );
    const totalOtherWaste = financials.reduce(
      (s, r) => s + Number(r.other_waste || 0),
      0,
    );
    const totalOtherNonBiodegradableWaste = receivedWaste.reduce(
      (s, r) => s + Number(r.weighbridge_weight || 0),
      0,
    );
    const totalWasteHandled = totalOtherNonBiodegradableWaste;

    const monthlyBuckets = {};
    for (const row of financials) {
      if (!row.date) continue;
      const key = String(row.date).slice(0, 7);
      if (!monthlyBuckets[key]) {
        const [year, month] = key.split("-");
        const dateForLabel = new Date(Number(year), Number(month) - 1, 1);
        monthlyBuckets[key] = {
          month: dateForLabel.toLocaleString("en-US", { month: "short" }),
          revenue: 0,
          expenses: 0,
        };
      }
      monthlyBuckets[key].revenue += Number(row.total_revenue || 0);
      monthlyBuckets[key].expenses += Number(row.expenses || 0);
    }

    const monthlyFinancials = Object.keys(monthlyBuckets)
      .sort()
      .map((key) => monthlyBuckets[key]);

    const metrics = {
      totalTaluks: taluksQ.count || 0,
      totalGPs: gps.length,
      totalHouseholds: gps.reduce((s, r) => s + (r.households || 0), 0),
      totalShops: gps.reduce((s, r) => s + (r.shops || 0), 0),
      totalInstitutions: gps.reduce((s, r) => s + (r.institutions || 0), 0),
      totalVehicles: taluks.reduce(
        (s, r) => s + Number(r.vehicles_count || 0),
        0,
      ),
      totalSwmSheds: swmShedsQ.count || 0,
      totalWetWaste: waste.reduce((s, r) => s + Number(r.wet_waste || 0), 0),
      totalDryWaste: waste.reduce((s, r) => s + Number(r.dry_waste || 0), 0),
      totalSanitaryWaste: waste.reduce(
        (s, r) => s + Number(r.sanitary_waste || 0),
        0,
      ),
      totalPlasticSold,
      totalPlasticSentToRDF,
      totalPlasticSentForRoad,
      totalOtherWaste,
      totalOtherNonBiodegradableWaste,
      totalWasteHandled,
      totalRevenue: financials.reduce(
        (s, r) => s + Number(r.total_revenue || 0),
        0,
      ),
      totalProfitLoss: financials.reduce(
        (s, r) => s + Number(r.profit_loss || 0),
        0,
      ),
      monthlyFinancials,
    };

    return ok(res, metrics);
  }),
);

module.exports = router;
