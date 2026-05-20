const express = require("express");
const { supabase } = require("../config/supabase");
const { asyncHandler } = require("../utils/async-handler");
const { ok, fail } = require("../utils/http");
const { listUsers, updateUserById } = require("../utils/user-repo");

const router = express.Router();

function normalizeTalukId(value) {
  return String(value || "").trim();
}

// Helper function to enrich requests with GP names from the gps table
async function enrichRequestsWithGPNames(requests) {
  if (!requests || requests.length === 0) return requests;

  // Find requests with missing gp_name
  const requestsWithoutName = requests.filter((r) => !r.gp_name && r.gp_id);
  if (requestsWithoutName.length === 0) return requests;

  // Fetch missing GP names
  const gpIds = [...new Set(requestsWithoutName.map((r) => r.gp_id))];
  const { data: gps } = await supabase
    .from("gps")
    .select("id, gp_name")
    .in("id", gpIds);

  const gpMap = Object.fromEntries((gps || []).map((g) => [g.id, g.gp_name]));

  // Merge gp_name into requests
  return requests.map((r) => ({
    ...r,
    gp_name: r.gp_name || gpMap[r.gp_id] || null,
  }));
}

router.get(
  "/:gpId/setup",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;
    const { data, error } = await supabase
      .from("gps")
      .select("*")
      .eq("id", gpId)
      .maybeSingle();
    if (error) return fail(res, error.message, 500);
    return ok(res, data);
  }),
);

router.post(
  "/setup",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};

    // Check if GP name already exists in the same taluk
    const { data: matchingGPs, error: checkError } = await supabase
      .from("gps")
      .select("id", { count: "exact" })
      .eq("taluk_id", payload.talukId)
      .eq("gp_name", payload.gpName)
      .neq("id", payload.id || "")
      .limit(1);

    if (checkError) return fail(res, checkError.message, 500);
    if (matchingGPs && matchingGPs.length > 0) {
      return fail(res, "GP name already exists in this taluk", 400);
    }

    // Prevent one GP user from creating more than one GP setup
    if (payload.createdByUserId) {
      const { data: existingUserGPs, error: userGPError } = await supabase
        .from("gps")
        .select("id", { count: "exact" })
        .eq("created_by_user_id", payload.createdByUserId)
        .neq("id", payload.id || "")
        .limit(1);

      if (userGPError) return fail(res, userGPError.message, 500);
      if (existingUserGPs && existingUserGPs.length > 0) {
        return fail(res, "This user already has a GP setup", 400);
      }
    }

    // Prevent editing a completed GP setup
    if (payload.id) {
      const { data: existingGP, error: existingError } = await supabase
        .from("gps")
        .select("id, is_complete")
        .eq("id", payload.id)
        .maybeSingle();

      if (existingError) return fail(res, existingError.message, 500);
      if (existingGP?.is_complete && existingGP.id === payload.id) {
        return fail(
          res,
          "GP setup has already been completed and cannot be edited",
          400,
        );
      }
    }

    const row = {
      id: payload.id || `gp-${Date.now()}`,
      taluk_id: payload.talukId,
      taluk_name: payload.talukName,
      gp_name: payload.gpName,
      households: payload.households ?? 0,
      shops: payload.shops ?? 0,
      institutions: payload.institutions ?? 0,
      pdo_contact: payload.pdoContact,
      created_by_user_id: payload.createdByUserId || null,
      is_complete: !!payload.isComplete,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("gps")
      .upsert(row, { onConflict: "id" })
      .select("*")
      .maybeSingle();

    if (error) return fail(res, error.message, 500);
    if (!data) return fail(res, "Failed to save GP setup", 500);

    if (payload.createdByUserId) {
      await updateUserById(payload.createdByUserId, {
        gpId: data.id,
        talukId: data.taluk_id,
      }).catch(() => null);
    }

    return ok(res, data, 201);
  }),
);

router.get(
  "/user/:userId/setup",
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { data, error } = await supabase
      .from("gps")
      .select("*")
      .eq("created_by_user_id", userId)
      .maybeSingle();
    if (error) return fail(res, error.message, 500);
    return ok(res, data);
  }),
);

router.get(
  "/:gpId/waste-entries",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;
    const { data, error } = await supabase
      .from("daily_waste_entries")
      .select("*")
      .eq("gp_id", gpId)
      .order("date", { ascending: false });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.post(
  "/waste-entry",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const row = {
      id: payload.id || `we-${Date.now()}`,
      gp_id: payload.gpId,
      date: payload.date,
      households_covered: payload.householdsCovered ?? 0,
      shops_covered: payload.shopsCovered ?? 0,
      wet_waste: payload.wetWaste ?? 0,
      dry_waste: payload.dryWaste ?? 0,
      sanitary_waste: payload.sanitaryWaste ?? 0,
      stored_waste: payload.storedWaste ?? 0,
      dispatched_waste: payload.dispatchedWaste ?? 0,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("daily_waste_entries")
      .insert(row)
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.post(
  "/supervisors",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const row = {
      id: payload.id || `sup-${Date.now()}`,
      name: payload.name,
      contact: payload.contact,
      gp_id: payload.gpId,
      mrf_id: payload.mrfId || null,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("supervisors")
      .insert(row)
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.get(
  "/:gpId/supervisors",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;
    const { data, error } = await supabase
      .from("supervisors")
      .select("*")
      .eq("gp_id", gpId)
      .order("created_at", { ascending: false });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.patch(
  "/supervisors/:supervisorId",
  asyncHandler(async (req, res) => {
    const { supervisorId } = req.params;
    const payload = req.body || {};

    const updates = {
      name: payload.name,
      contact: payload.contact,
    };

    const { data, error } = await supabase
      .from("supervisors")
      .update(updates)
      .eq("id", supervisorId)
      .select("*")
      .maybeSingle();

    if (error) return fail(res, error.message, 500);
    if (!data) return fail(res, "Supervisor not found", 404);
    return ok(res, data);
  }),
);

router.delete(
  "/supervisors/:supervisorId",
  asyncHandler(async (req, res) => {
    const { supervisorId } = req.params;
    const { error } = await supabase
      .from("supervisors")
      .delete()
      .eq("id", supervisorId);

    if (error) return fail(res, error.message, 500);
    return ok(res, { id: supervisorId });
  }),
);

router.post(
  "/vehicles",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};
    const registrationNumber = String(payload.registrationNumber || "")
      .trim()
      .toUpperCase();

    if (!registrationNumber) {
      return fail(res, "Registration number is required", 400);
    }

    const { data: duplicateVehicle, error: duplicateError } = await supabase
      .from("vehicles")
      .select("id")
      .eq("gp_id", payload.gpId || payload.assignedTo)
      .eq("registration_number", registrationNumber)
      .limit(1)
      .maybeSingle();

    if (duplicateError) return fail(res, duplicateError.message, 500);
    if (duplicateVehicle) {
      return fail(
        res,
        "Vehicle registration number must be unique within this GP",
        400,
      );
    }

    const row = {
      id: payload.id || `v-${Date.now()}`,
      uuid: payload.uuid,
      registration_number: registrationNumber,
      vehicle_type: payload.vehicleType,
      condition: payload.condition,
      gp_id: payload.gpId || payload.assignedTo,
      mrf_id: null,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("vehicles")
      .insert(row)
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.patch(
  "/vehicles/:vehicleId",
  asyncHandler(async (req, res) => {
    const { vehicleId } = req.params;
    const payload = req.body || {};
    const registrationNumber =
      payload.registrationNumber !== undefined
        ? String(payload.registrationNumber || "")
            .trim()
            .toUpperCase()
        : undefined;

    const { data: existingVehicle, error: fetchError } = await supabase
      .from("vehicles")
      .select("id, gp_id, registration_number")
      .eq("id", vehicleId)
      .maybeSingle();

    if (fetchError) return fail(res, fetchError.message, 500);
    if (!existingVehicle) return fail(res, "Vehicle not found", 404);

    if (
      registrationNumber &&
      registrationNumber !== existingVehicle.registration_number
    ) {
      const { data: duplicateVehicle, error: duplicateError } = await supabase
        .from("vehicles")
        .select("id")
        .eq("gp_id", existingVehicle.gp_id)
        .eq("registration_number", registrationNumber)
        .neq("id", vehicleId)
        .limit(1)
        .maybeSingle();

      if (duplicateError) return fail(res, duplicateError.message, 500);
      if (duplicateVehicle) {
        return fail(
          res,
          "Vehicle registration number must be unique within this GP",
          400,
        );
      }
    }

    const updates = {};
    if (registrationNumber !== undefined)
      updates.registration_number = registrationNumber;
    if (payload.vehicleType !== undefined)
      updates.vehicle_type = payload.vehicleType;
    if (payload.condition !== undefined) updates.condition = payload.condition;

    const { data, error } = await supabase
      .from("vehicles")
      .update(updates)
      .eq("id", vehicleId)
      .select("*")
      .maybeSingle();

    if (error) return fail(res, error.message, 500);
    if (!data) return fail(res, "Vehicle not found", 404);
    return ok(res, data);
  }),
);

router.delete(
  "/vehicles/:vehicleId",
  asyncHandler(async (req, res) => {
    const { vehicleId } = req.params;
    const { error } = await supabase
      .from("vehicles")
      .delete()
      .eq("id", vehicleId);

    if (error) return fail(res, error.message, 500);
    return ok(res, { id: vehicleId });
  }),
);

router.get(
  "/:gpId/vehicles",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;
    const { data, error } = await supabase
      .from("vehicles")
      .select("*")
      .eq("gp_id", gpId)
      .order("created_at", { ascending: false });

    if (error) return fail(res, error.message, 500);
    return ok(res, data || []);
  }),
);

router.post(
  "/requests",
  asyncHandler(async (req, res) => {
    const payload = req.body || {};

    if (!payload.gpId) {
      return fail(res, "gpId is required", 400);
    }

    const quantity = Number(payload.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return fail(res, "quantity must be greater than 0", 400);
    }

    const mrfOperatorId = String(payload.mrfOperatorId || "").trim();
    const description = String(payload.description || "").trim();

    if (!mrfOperatorId) {
      return fail(res, "mrfOperatorId is required", 400);
    }

    if (!description) {
      return fail(res, "description is required", 400);
    }

    const { data: gpRow, error: gpError } = await supabase
      .from("gps")
      .select("id, gp_name, taluk_id")
      .eq("id", payload.gpId)
      .maybeSingle();

    if (gpError) return fail(res, gpError.message, 500);
    if (!gpRow) return fail(res, "GP not found", 404);

    const { data: selectedOperator, error: mrfError } = await supabase
      .from("mrfs")
      .select("id, taluk_id, mrf_name, operator_name, contact")
      .eq("id", mrfOperatorId)
      .maybeSingle();

    if (!selectedOperator) {
      return fail(res, "Selected MRF operator does not exist", 400);
    }

    if (mrfError) return fail(res, mrfError.message, 500);

    if (
      normalizeTalukId(gpRow.taluk_id) &&
      normalizeTalukId(selectedOperator.taluk_id) &&
      normalizeTalukId(selectedOperator.taluk_id) !==
        normalizeTalukId(gpRow.taluk_id)
    ) {
      return fail(res, "Selected operator is not in this GP taluk", 400);
    }

    const selectedMrfId = payload.mrfId || selectedOperator.id || null;
    if (!selectedMrfId) {
      return fail(res, "Selected operator is not linked to an MRF setup", 400);
    }

    const row = {
      id: payload.id || `req-${Date.now()}`,
      gp_id: payload.gpId,
      gp_name: payload.gpName || gpRow.gp_name || null,
      mrf_id: selectedMrfId,
      mrf_operator_id: selectedOperator.id,
      mrf_operator_name:
        selectedOperator.operator_name || selectedOperator.mrf_name || "",
      description,
      quantity,
      status: payload.status || "pending",
      scheduled_date: payload.scheduledDate || null,
      scheduled_time: payload.scheduledTime || null,
      vehicle_id: payload.vehicleId || null,
      created_at: payload.createdAt || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("waste_requests")
      .insert(row)
      .select("*")
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, data, 201);
  }),
);

router.get(
  "/:gpId/mrf-operators",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;

    const { data: gpRow, error: gpError } = await supabase
      .from("gps")
      .select("id, gp_name, taluk_id")
      .eq("id", gpId)
      .maybeSingle();

    if (gpError) return fail(res, gpError.message, 500);
    if (!gpRow) return fail(res, "GP not found", 404);

    const { data: mrfs, error: mrfsError } = await supabase
      .from("mrfs")
      .select("id, taluk_id, mrf_name, operator_name, contact")
      .order("created_at", { ascending: false });

    if (mrfsError) return fail(res, mrfsError.message, 500);

    const operators = (mrfs || [])
      .filter(
        (mrf) =>
          !gpRow.taluk_id ||
          normalizeTalukId(mrf.taluk_id) === normalizeTalukId(gpRow.taluk_id),
      )
      .map((mrf) => ({
        id: mrf.id,
        mrfId: mrf.id,
        talukId: mrf.taluk_id || null,
        mrfName: mrf.mrf_name || null,
        operatorName: mrf.operator_name || mrf.mrf_name || "",
        contact: mrf.contact || null,
      }))
      .sort((a, b) =>
        String(a.operatorName || "").localeCompare(
          String(b.operatorName || ""),
        ),
      );

    return ok(res, operators);
  }),
);

router.get(
  "/:gpId/requests",
  asyncHandler(async (req, res) => {
    const { gpId } = req.params;
    const { data, error } = await supabase
      .from("waste_requests")
      .select("*")
      .eq("gp_id", gpId)
      .order("created_at", { ascending: false });

    if (error) return fail(res, error.message, 500);
    const enrichedData = await enrichRequestsWithGPNames(data || []);
    return ok(res, enrichedData);
  }),
);

router.delete(
  "/requests/:requestId",
  asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { error } = await supabase
      .from("waste_requests")
      .delete()
      .eq("id", requestId);

    if (error) return fail(res, error.message, 500);
    return ok(res, { id: requestId });
  }),
);

module.exports = router;
