import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api";

function normalizeGPSetup(gp) {
  if (!gp) return null;
  return {
    id: gp.id,
    talukId: gp.taluk_id || gp.talukId,
    talukName: gp.taluk_name || gp.talukName,
    gpName: gp.gp_name || gp.gpName,
    households: gp.households ?? 0,
    shops: gp.shops ?? 0,
    institutions: gp.institutions ?? 0,
    pdoContact: gp.pdo_contact || gp.pdoContact || "",
    isComplete: gp.is_complete ?? gp.isComplete ?? false,
    createdAt: gp.created_at || gp.createdAt,
    createdByUserId: gp.created_by_user_id || gp.createdByUserId || null,
  };
}

function normalizeSupervisor(supervisor) {
  if (!supervisor) return null;
  return {
    ...supervisor,
    gpId: supervisor.gp_id || supervisor.gpId || null,
    mrfId: supervisor.mrf_id || supervisor.mrfId || null,
    createdAt:
      supervisor.created_at || supervisor.createdAt || new Date().toISOString(),
  };
}

function normalizeVehicle(vehicle) {
  if (!vehicle) return null;
  return {
    id: vehicle.id,
    gpId: vehicle.gp_id || vehicle.gpId || vehicle.assignedTo || null,
    mrfId: vehicle.mrf_id || vehicle.mrfId || null,
    registrationNumber: String(
      vehicle.registration_number || vehicle.registrationNumber || "",
    ).toUpperCase(),
    vehicleType: vehicle.vehicle_type || vehicle.vehicleType || "truck",
    condition: vehicle.condition || "good",
    createdAt:
      vehicle.created_at || vehicle.createdAt || new Date().toISOString(),
  };
}

function normalizeDailyWasteEntry(entry) {
  if (!entry) return null;
  return {
    ...entry,
    gpId: entry.gp_id || entry.gpId || null,
    householdsCovered: entry.households_covered ?? entry.householdsCovered ?? 0,
    shopsCovered: entry.shops_covered ?? entry.shopsCovered ?? 0,
    wetWaste: entry.wet_waste ?? entry.wetWaste ?? 0,
    dryWaste: entry.dry_waste ?? entry.dryWaste ?? 0,
    sanitaryWaste: entry.sanitary_waste ?? entry.sanitaryWaste ?? 0,
    storedWaste: entry.stored_waste ?? entry.storedWaste ?? 0,
    dispatchedWaste: entry.dispatched_waste ?? entry.dispatchedWaste ?? 0,
    createdAt: entry.created_at || entry.createdAt || new Date().toISOString(),
  };
}

function normalizeWasteRequest(request) {
  if (!request) return null;
  return {
    ...request,
    gpId: request.gp_id || request.gpId || null,
    gpName: request.gp_name || request.gpName || "",
    mrfId: request.mrf_id || request.mrfId || null,
    mrfOperatorId: request.mrf_operator_id || request.mrfOperatorId || null,
    mrfOperatorName: request.mrf_operator_name || request.mrfOperatorName || "",
    description: request.description || "",
    scheduledDate: request.scheduled_date || request.scheduledDate || null,
    scheduledTime: request.scheduled_time || request.scheduledTime || null,
    vehicleId: request.vehicle_id || request.vehicleId || null,
    createdAt:
      request.created_at || request.createdAt || new Date().toISOString(),
  };
}

function normalizeWasteReceived(received) {
  if (!received) return null;
  return {
    ...received,
    mrfId: received.mrf_id || received.mrfId || null,
    requestId: received.request_id || received.requestId || null,
    gpId: received.gp_id || received.gpId || null,
    gpName: received.gp_name || received.gpName || "",
    mrfOperatorName:
      received.mrf_operator_name || received.mrfOperatorName || "",
    requestedQuantity:
      received.requested_quantity ?? received.requestedQuantity ?? 0,
    requestDescription:
      received.request_description || received.requestDescription || "",
    weighbridgeWeight:
      received.weighbridge_weight ?? received.weighbridgeWeight ?? 0,
    receivedDate: received.received_date || received.receivedDate || null,
    createdAt:
      received.created_at || received.createdAt || new Date().toISOString(),
  };
}

function normalizeFinancialEntry(entry) {
  if (!entry) return null;
  return {
    ...entry,
    mrfId: entry.mrf_id || entry.mrfId || null,
    date: entry.date || "",
    plasticSold: entry.plastic_sold ?? entry.plasticSold ?? 0,
    plasticRevenue: entry.plastic_revenue ?? entry.plasticRevenue ?? 0,
    rdf: entry.rdf ?? 0,
    rdfRevenue: entry.rdf_revenue ?? entry.rdfRevenue ?? 0,
    roadUsage: entry.road_usage ?? entry.roadUsage ?? 0,
    roadUsageRevenue: entry.road_usage_revenue ?? entry.roadUsageRevenue ?? 0,
    otherWaste: entry.other_waste ?? entry.otherWaste ?? 0,
    otherRevenue: entry.other_revenue ?? entry.otherRevenue ?? 0,
    totalRevenue: entry.total_revenue ?? entry.totalRevenue ?? 0,
    expenses: entry.expenses ?? 0,
    profitLoss: entry.profit_loss ?? entry.profitLoss ?? 0,
    createdAt: entry.created_at || entry.createdAt || new Date().toISOString(),
  };
}

function normalizeComplaint(complaint) {
  if (!complaint) return null;
  return {
    ...complaint,
    raisedBy: complaint.raised_by || complaint.raisedBy || "",
    raisedByRole: complaint.raised_by_role || complaint.raisedByRole || "gp",
    updatedAt:
      complaint.updated_at ||
      complaint.updatedAt ||
      complaint.created_at ||
      complaint.createdAt ||
      new Date().toISOString(),
    createdAt:
      complaint.created_at || complaint.createdAt || new Date().toISOString(),
  };
}

function normalizeMRFSetup(mrf) {
  if (!mrf) return null;
  return {
    id: mrf.id,
    talukId: mrf.taluk_id || mrf.talukId,
    talukName: mrf.taluk_name || mrf.talukName,
    mrfName: mrf.mrf_name || mrf.mrfName,
    operatorName: mrf.operator_name || mrf.operatorName,
    manpower: mrf.manpower ?? 0,
    contact: mrf.contact || "",
    isComplete: mrf.is_complete ?? mrf.isComplete ?? false,
    zpId: mrf.zp_id || mrf.zpId || null,
    createdAt: mrf.created_at || mrf.createdAt,
    createdByUserId: mrf.created_by_user_id || mrf.createdByUserId || null,
  };
}

function normalizeGPMRFMapping(mapping) {
  if (!mapping) return null;
  return {
    ...mapping,
    gpId: mapping.gp_id || mapping.gpId || null,
    gpName: mapping.gp_name || mapping.gpName || "",
    mrfId: mapping.mrf_id || mapping.mrfId || null,
    mrfName: mapping.mrf_name || mapping.mrfName || "",
    createdAt:
      mapping.created_at || mapping.createdAt || new Date().toISOString(),
  };
}

export const useAuthStore = create()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: async (username, password) => {
        set({ isLoading: true });
        try {
          const result = await api.login(username, password);
          if (result?.user) {
            useDataStore.getState()?.reset?.();
            set({ user: result.user, isAuthenticated: true, isLoading: false });
            useDataStore
              .getState()
              ?.fetchTaluks?.()
              .catch(() => null);
            if (result.user.role === "gp") {
              if (result.user.gpId) {
                useDataStore
                  .getState()
                  ?.fetchGPSetup?.(result.user.gpId)
                  .catch(() => null);
              } else {
                useDataStore
                  .getState()
                  ?.fetchGPSetupByUser?.(result.user.id)
                  .then((setup) => {
                    if (setup && !result.user.gpId) {
                      useAuthStore.setState({
                        user: {
                          ...result.user,
                          gpId: setup.id,
                          talukId: setup.talukId,
                        },
                      });
                      useDataStore
                        .getState()
                        ?.updateUser?.(result.user.id, {
                          gpId: setup.id,
                          talukId: setup.talukId,
                        })
                        .catch(() => null);
                    }
                  })
                  .catch(() => null);
              }
            } else if (result.user.role === "mrf_operator") {
              if (result.user.mrfId) {
                useDataStore
                  .getState()
                  ?.fetchMRFSetup?.(result.user.mrfId)
                  .catch(() => null);
              } else {
                useDataStore
                  .getState()
                  ?.fetchMRFSetupByUser?.(result.user.id)
                  .then((setup) => {
                    if (setup && !result.user.mrfId) {
                      useAuthStore.setState({
                        user: {
                          ...result.user,
                          mrfId: setup.id,
                          talukId: setup.talukId,
                        },
                      });
                      useDataStore
                        .getState()
                        ?.updateUser?.(result.user.id, {
                          mrfId: setup.id,
                          talukId: setup.talukId,
                        })
                        .catch(() => null);
                    }
                  })
                  .catch(() => null);
              }
            }
            return true;
          }
          set({ isLoading: false });
          return false;
        } catch (error) {
          set({ isLoading: false });
          return false;
        }
      },
      signup: async (username, password, role, assignedTo) => {
        set({ isLoading: true });
        try {
          await api.signup({
            username,
            password,
            role,
            assignedTo,
          });
          set({ isLoading: false });
          return { success: true };
        } catch (error) {
          set({ isLoading: false });
          const errorMsg = error?.message || "Failed to create user";
          return { success: false, error: errorMsg };
        }
      },
      logout: () => {
        set({ user: null, isAuthenticated: false });
        useDataStore.getState()?.reset?.();
      },
    }),
    {
      name: "wms-auth",
    },
  ),
);
// Mock data for demo
const mockTaluks = [
  { id: "taluk-001", name: "Taluk A", zpId: "zp-001" },
  { id: "taluk-002", name: "Taluk B", zpId: "zp-001" },
  { id: "taluk-003", name: "Taluk C", zpId: "zp-001" },
];

export const useDataStore = create()(
  persist(
    (set) => ({
      // Initial State
      gpSetup: null,
      supervisors: [],
      gpVehicles: [],
      dailyWasteEntries: [],
      wasteRequests: [],
      mrfSetup: null,
      mrfVehicles: [],
      incomingRequests: [],
      mrfOperators: [],
      wasteReceived: [],
      financialEntries: [],
      zpSetup: null,
      users: [],
      gpMrfMappings: [],
      taluks: [],
      gps: [],
      mrfs: [],
      complaints: [],
      dashboardMetrics: null,
      totalUniqueVehicles: 0,
      // GP Actions
      setGPSetup: async (setup) => {
        try {
          const result = await api.saveGPSetup(setup);
          set({ gpSetup: setup });
          return result;
        } catch (error) {
          throw error;
        }
      },
      fetchGPSetup: async (gpId) => {
        try {
          const result = await api.getGPSetup(gpId);
          const normalized = normalizeGPSetup(result);
          if (normalized) {
            set({ gpSetup: normalized });
            useDataStore
              .getState()
              ?.fetchDailyWasteEntries?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchGPVehicles?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchWasteRequests?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchSupervisors?.(normalized.id)
              .catch(() => null);
          }
          return normalized;
        } catch (error) {
          return null;
        }
      },
      fetchGPSetupByUser: async (userId) => {
        try {
          const result = await api.getGPSetupByUser(userId);
          const normalized = normalizeGPSetup(result);
          if (normalized) {
            set({ gpSetup: normalized });
            useDataStore
              .getState()
              ?.fetchDailyWasteEntries?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchGPVehicles?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchWasteRequests?.(normalized.id)
              .catch(() => null);
            useDataStore
              .getState()
              ?.fetchSupervisors?.(normalized.id)
              .catch(() => null);
          }
          return normalized;
        } catch (error) {
          return null;
        }
      },
      updateUser: async (userId, updates) => {
        try {
          const result = await api.updateUser(userId, updates);
          if (result) {
            return result;
          }
          return null;
        } catch (error) {
          return null;
        }
      },
      addSupervisor: (supervisor) => {
        const normalizedSupervisor = normalizeSupervisor(supervisor);
        api
          .saveSupervisor(supervisor)
          .then((result) => {
            const savedSupervisor = normalizeSupervisor(result);
            if (savedSupervisor) {
              set((state) => ({
                supervisors: state.supervisors.some(
                  (item) => item.id === savedSupervisor.id,
                )
                  ? state.supervisors.map((item) =>
                      item.id === savedSupervisor.id ? savedSupervisor : item,
                    )
                  : [...state.supervisors, savedSupervisor],
              }));
            }
          })
          .catch(() => null);
        if (normalizedSupervisor) {
          set((state) => ({
            supervisors: [...state.supervisors, normalizedSupervisor],
          }));
        }
      },
      updateSupervisor: (id, updates) => {
        api
          .updateSupervisor(id, updates)
          .then((result) => {
            const savedSupervisor = normalizeSupervisor(result);
            if (savedSupervisor) {
              set((state) => ({
                supervisors: state.supervisors.map((supervisor) =>
                  supervisor.id === id ? savedSupervisor : supervisor,
                ),
              }));
            }
          })
          .catch(() => null);
        set((state) => ({
          supervisors: state.supervisors.map((supervisor) =>
            supervisor.id === id
              ? normalizeSupervisor({ ...supervisor, ...updates })
              : supervisor,
          ),
        }));
      },
      deleteSupervisor: (id) => {
        api.deleteSupervisor(id).catch(() => null);
        set((state) => ({
          supervisors: state.supervisors.filter((s) => s.id !== id),
        }));
      },
      fetchSupervisors: async (gpId) => {
        try {
          const result = await api.getSupervisors(gpId);
          const normalizedSupervisors = (result || [])
            .map(normalizeSupervisor)
            .filter(Boolean);
          set({ supervisors: normalizedSupervisors });
          return normalizedSupervisors;
        } catch (error) {
          return [];
        }
      },
      addGPVehicle: async (vehicle) => {
        const result = await api.saveGPVehicle(vehicle);
        const savedVehicle = normalizeVehicle(result);
        if (savedVehicle) {
          set((state) => ({ gpVehicles: [...state.gpVehicles, savedVehicle] }));
        }
        return savedVehicle;
      },
      updateGPVehicle: async (vehicleId, updates) => {
        const result = await api.updateGPVehicle(vehicleId, updates);
        const savedVehicle = normalizeVehicle(result);
        if (savedVehicle) {
          set((state) => ({
            gpVehicles: state.gpVehicles.map((vehicle) =>
              vehicle.id === vehicleId ? savedVehicle : vehicle,
            ),
          }));
        }
        return savedVehicle;
      },
      deleteGPVehicle: async (vehicleId) => {
        await api.deleteGPVehicle(vehicleId);
        set((state) => ({
          gpVehicles: state.gpVehicles.filter(
            (vehicle) => vehicle.id !== vehicleId,
          ),
        }));
        return true;
      },
      fetchGPVehicles: async (gpId) => {
        try {
          const result = await api.getGPVehicles(gpId);
          const normalizedVehicles = (result || [])
            .map(normalizeVehicle)
            .filter(Boolean);
          set({ gpVehicles: normalizedVehicles });
          return normalizedVehicles;
        } catch (error) {
          return [];
        }
      },
      addDailyWasteEntry: (entry) => {
        const normalizedEntry = normalizeDailyWasteEntry(entry);
        api
          .saveDailyWasteEntry(entry)
          .then((result) => {
            const savedEntry = normalizeDailyWasteEntry(result);
            if (savedEntry) {
              set((state) => ({
                dailyWasteEntries: state.dailyWasteEntries.some(
                  (item) => item.id === savedEntry.id,
                )
                  ? state.dailyWasteEntries.map((item) =>
                      item.id === savedEntry.id ? savedEntry : item,
                    )
                  : [...state.dailyWasteEntries, savedEntry],
              }));
            }
          })
          .catch(() => null);
        if (normalizedEntry) {
          set((state) => ({
            dailyWasteEntries: [...state.dailyWasteEntries, normalizedEntry],
          }));
        }
      },
      fetchDailyWasteEntries: async (gpId) => {
        try {
          const result = await api.getDailyWasteEntries(gpId);
          const normalizedEntries = (result || [])
            .map(normalizeDailyWasteEntry)
            .filter(Boolean);
          set({ dailyWasteEntries: normalizedEntries });
          return normalizedEntries;
        } catch (error) {
          return [];
        }
      },
      addWasteRequest: async (request) => {
        const result = await api.createWasteRequest(request);
        const savedRequest = normalizeWasteRequest(result);
        if (savedRequest) {
          set((state) => ({
            wasteRequests: [savedRequest, ...state.wasteRequests],
            incomingRequests: [savedRequest, ...state.incomingRequests],
          }));
        }
        return savedRequest;
      },
      fetchWasteRequests: async (gpId) => {
        try {
          const result = await api.getGPWasteRequests(gpId);
          const normalizedRequests = (result || [])
            .map(normalizeWasteRequest)
            .filter(Boolean);
          set({ wasteRequests: normalizedRequests });
          return normalizedRequests;
        } catch (error) {
          return [];
        }
      },
      fetchGPMrfOperators: async (gpId) => {
        try {
          const result = await api.getGPMrfOperators(gpId);
          const operators = result || [];
          set({ mrfOperators: operators });
          return operators;
        } catch (error) {
          console.error("Failed to fetch GP MRF operators:", error);
          return [];
        }
      },
      deleteWasteRequest: async (requestId) => {
        await api.deleteWasteRequest(requestId);
        set((state) => ({
          wasteRequests: state.wasteRequests.filter(
            (request) => request.id !== requestId,
          ),
          incomingRequests: state.incomingRequests.filter(
            (request) => request.id !== requestId,
          ),
        }));
        return true;
      },
      // MRF Actions
      setMRFSetup: async (setup) => {
        try {
          const result = await api.saveMRFSetup(setup);
          console.log("MRF setup saved to database:", result);
          const normalized = normalizeMRFSetup(result);
          set({ mrfSetup: normalized });
          return true;
        } catch (error) {
          const errorMsg = error?.message || JSON.stringify(error);
          console.error("Failed to save MRF setup:", errorMsg);
          throw error;
        }
      },
      fetchMRFSetup: async (mrfId) => {
        try {
          const result = await api.getMRFSetup(mrfId);
          const normalized = normalizeMRFSetup(result);
          if (normalized) {
            set({ mrfSetup: normalized });
          }
          return normalized;
        } catch (error) {
          console.error("Failed to fetch MRF setup:", error);
          return null;
        }
      },
      fetchMRFSetupByUser: async (userId) => {
        try {
          const result = await api.getMRFSetupByUser(userId);
          const normalized = normalizeMRFSetup(result);
          if (normalized) {
            set({ mrfSetup: normalized });
          }
          return normalized;
        } catch (error) {
          console.error("Failed to fetch MRF setup by user:", error);
          return null;
        }
      },
      addMRFVehicle: async (vehicle) => {
        try {
          const result = await api.saveMRFVehicle(vehicle);
          const normalized = normalizeVehicle(result);
          if (normalized) {
            set((state) => ({
              mrfVehicles: [...state.mrfVehicles, normalized],
            }));
          }
          return normalized;
        } catch (error) {
          console.error("Failed to add MRF vehicle:", error);
          throw error;
        }
      },
      fetchMRFVehicles: async (mrfId) => {
        try {
          const result = await api.getMRFVehicles(mrfId);
          const normalized = (result || [])
            .map(normalizeVehicle)
            .filter(Boolean);
          set({ mrfVehicles: normalized });
          return normalized;
        } catch (error) {
          console.error("Failed to fetch MRF vehicles:", error);
          return [];
        }
      },
      updateMRFVehicle: async (vehicleId, updates) => {
        try {
          const result = await api.updateMRFVehicle(vehicleId, updates);
          const normalized = normalizeVehicle(result);
          if (normalized) {
            set((state) => ({
              mrfVehicles: state.mrfVehicles.map((v) =>
                v.id === vehicleId ? normalized : v,
              ),
            }));
          }
          return normalized;
        } catch (error) {
          console.error("Failed to update MRF vehicle:", error);
          throw error;
        }
      },
      deleteMRFVehicle: async (vehicleId) => {
        try {
          await api.deleteMRFVehicle(vehicleId);
          set((state) => ({
            mrfVehicles: state.mrfVehicles.filter((v) => v.id !== vehicleId),
          }));
          return true;
        } catch (error) {
          console.error("Failed to delete MRF vehicle:", error);
          throw error;
        }
      },
      fetchIncomingRequests: async (mrfId) => {
        try {
          const result = await api.getIncomingRequests(mrfId);
          const incomingRequests = (result || [])
            .map(normalizeWasteRequest)
            .filter(Boolean);
          set({ incomingRequests });
          return incomingRequests;
        } catch (error) {
          console.error("Failed to fetch incoming requests:", error);
          return [];
        }
      },
      fetchWasteReceived: async (mrfId) => {
        try {
          const result = await api.getWasteReceived(mrfId);
          const wasteReceived = (result || [])
            .map(normalizeWasteReceived)
            .filter(Boolean);
          set({ wasteReceived });
          return wasteReceived;
        } catch (error) {
          console.error("Failed to fetch received waste:", error);
          return [];
        }
      },
      fetchFinancialEntries: async (mrfId) => {
        try {
          const result = await api.getFinancialEntries(mrfId);
          const financialEntries = (result || [])
            .map(normalizeFinancialEntry)
            .filter(Boolean);
          set({ financialEntries });
          return financialEntries;
        } catch (error) {
          console.error("Failed to fetch financial entries:", error);
          return [];
        }
      },
      updateRequestStatus: (id, status, scheduleData) => {
        api.updateRequestStatus(id, status, scheduleData).catch(() => null);
        set((state) => ({
          incomingRequests: state.incomingRequests.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status,
                  ...(scheduleData && {
                    scheduledDate: scheduleData.date,
                    scheduledTime: scheduleData.time,
                    vehicleId: scheduleData.vehicleId,
                  }),
                }
              : r,
          ),
          wasteRequests: state.wasteRequests.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status,
                  ...(scheduleData && {
                    scheduledDate: scheduleData.date,
                    scheduledTime: scheduleData.time,
                    vehicleId: scheduleData.vehicleId,
                  }),
                }
              : r,
          ),
        }));
      },
      addWasteReceived: (received) => {
        const normalizedReceived = normalizeWasteReceived(received);
        api
          .saveWasteReceived(received)
          .then((result) => {
            const savedReceived = normalizeWasteReceived(result);
            if (savedReceived) {
              set((state) => ({
                wasteReceived: state.wasteReceived.some(
                  (item) => item.id === savedReceived.id,
                )
                  ? state.wasteReceived.map((item) =>
                      item.id === savedReceived.id ? savedReceived : item,
                    )
                  : [...state.wasteReceived, savedReceived],
              }));
            }
          })
          .catch(() => null);
        if (normalizedReceived) {
          set((state) => ({
            wasteReceived: [...state.wasteReceived, normalizedReceived],
          }));
        }
      },
      addFinancialEntry: async (entry) => {
        const result = await api.saveFinancialEntry(entry);
        const savedEntry = normalizeFinancialEntry(result);
        const fallbackEntry = normalizeFinancialEntry(entry);

        if (savedEntry) {
          set((state) => ({
            financialEntries: state.financialEntries.some(
              (item) => item.id === savedEntry.id,
            )
              ? state.financialEntries.map((item) =>
                  item.id === savedEntry.id ? savedEntry : item,
                )
              : [...state.financialEntries, savedEntry],
          }));
          return savedEntry;
        }

        if (fallbackEntry) {
          set((state) => ({
            financialEntries: [...state.financialEntries, fallbackEntry],
          }));
        }

        return fallbackEntry;
      },
      updateFinancialEntry: async (entryId, updates) => {
        const result = await api.updateFinancialEntry(entryId, updates);
        const normalizedEntry = normalizeFinancialEntry(result);
        if (normalizedEntry) {
          set((state) => ({
            financialEntries: state.financialEntries.map((entry) =>
              entry.id === entryId ? normalizedEntry : entry,
            ),
          }));
        }
        return normalizedEntry;
      },
      deleteFinancialEntry: async (entryId) => {
        await api.deleteFinancialEntry(entryId);
        set((state) => ({
          financialEntries: state.financialEntries.filter(
            (entry) => entry.id !== entryId,
          ),
        }));
        return true;
      },
      // ZP Actions
      setZPSetup: (setup) => {
        api.saveZPSetup(setup).catch(() => null);
        set({ zpSetup: setup });
      },
      reset: () => {
        set({
          gpSetup: null,
          supervisors: [],
          gpVehicles: [],
          dailyWasteEntries: [],
          wasteRequests: [],
          mrfSetup: null,
          mrfVehicles: [],
          incomingRequests: [],
          wasteReceived: [],
          financialEntries: [],
          zpSetup: null,
          users: [],
          gpMrfMappings: [],
          taluks: [],
          gps: [],
          mrfs: [],
          mrfOperators: [],
          complaints: [],
          dashboardMetrics: null,
        });
      },
      fetchUsers: async () => {
        try {
          const result = await api.getUsers();
          set({ users: result || [] });
          return result || [];
        } catch (error) {
          return [];
        }
      },
      createUser: async (user) => {
        try {
          const result = await api.createUser(user);
          if (result) {
            set((state) => ({ users: [result, ...state.users] }));
          }
          return result;
        } catch (error) {
          return null;
        }
      },
      deleteUser: async (id) => {
        try {
          await api.deleteUser(id);
          set((state) => ({ users: state.users.filter((u) => u.id !== id) }));
          return true;
        } catch (error) {
          return false;
        }
      },
      fetchTaluks: async () => {
        try {
          const result = await api.getTaluks();
          set({ taluks: result || [] });
          return result || [];
        } catch (error) {
          return [];
        }
      },
      createTaluk: async (taluk) => {
        try {
          const result = await api.createTaluk(taluk);
          if (result) {
            set((state) => ({ taluks: [result, ...state.taluks] }));
          }
          return result;
        } catch (error) {
          return null;
        }
      },
      updateTaluk: async (talukId, updates) => {
        try {
          const result = await api.updateTaluk(talukId, updates);
          if (result) {
            set((state) => ({
              taluks: state.taluks.map((taluk) =>
                taluk.id === talukId ? result : taluk,
              ),
            }));
          }
          return result;
        } catch (error) {
          return null;
        }
      },
      deleteTaluk: async (talukId) => {
        try {
          await api.deleteTaluk(talukId);
          set((state) => ({
            taluks: state.taluks.filter((taluk) => taluk.id !== talukId),
          }));
          return true;
        } catch (error) {
          return false;
        }
      },
      fetchGPs: async () => {
        try {
          const result = await api.getGPs();
          set({ gps: result || [] });
          return result || [];
        } catch (error) {
          set({ gps: [] });
          return [];
        }
      },
      fetchMRFs: async () => {
        try {
          const result = await api.getMRFs();
          set({ mrfs: result || [] });
          return result || [];
        } catch (error) {
          set({ mrfs: [] });
          return [];
        }
      },
      fetchDashboardMetrics: async () => {
        try {
          const result = await api.getDashboardMetrics();
          set({
            dashboardMetrics: result,
            totalUniqueVehicles:
              result?.totalUniqueVehicles ??
              result?.metrics?.totalUniqueVehicles ??
              0,
          });
          return result;
        } catch (error) {
          return null;
        }
      },
      fetchGPMRFMappings: async () => {
        try {
          const result = await api.getGPMRFMappings();
          const mappings = (result || [])
            .map(normalizeGPMRFMapping)
            .filter(Boolean);
          set({ gpMrfMappings: mappings });
          return mappings;
        } catch (error) {
          set({ gpMrfMappings: [] });
          return [];
        }
      },
      addGPMRFMapping: async (mapping) => {
        const result = await api.createGPMRFMapping(mapping);
        const savedMapping = normalizeGPMRFMapping(result);
        if (!savedMapping) {
          throw new Error("Mapping was not created");
        }
        set((state) => ({
          gpMrfMappings: [savedMapping, ...state.gpMrfMappings],
        }));
        return savedMapping;
      },
      deleteGPMRFMapping: async (mappingId) => {
        await api.deleteGPMRFMapping(mappingId);
        set((state) => ({
          gpMrfMappings: state.gpMrfMappings.filter((m) => m.id !== mappingId),
        }));
        return true;
      },
      // Complaint Actions
      fetchComplaints: async () => {
        try {
          const result = await api.getComplaints();
          const normalizedComplaints = (result || [])
            .map(normalizeComplaint)
            .filter(Boolean);
          set({ complaints: normalizedComplaints });
          return normalizedComplaints;
        } catch (error) {
          return [];
        }
      },
      addComplaint: async (complaint) => {
        const result = await api.createComplaint(complaint);
        const savedComplaint = normalizeComplaint(result);
        if (savedComplaint) {
          set((state) => ({
            complaints: [savedComplaint, ...state.complaints],
          }));
        }
        return savedComplaint;
      },
      updateComplaintStatus: async (id, status) => {
        const result = await api.updateComplaintStatus(id, status);
        const updatedComplaint = normalizeComplaint(result);
        if (updatedComplaint) {
          set((state) => ({
            complaints: state.complaints.map((complaint) =>
              complaint.id === id ? updatedComplaint : complaint,
            ),
          }));
        }
        return updatedComplaint;
      },
      deleteComplaint: async (id) => {
        await api.deleteComplaint(id);
        set((state) => ({
          complaints: state.complaints.filter(
            (complaint) => complaint.id !== id,
          ),
        }));
        return true;
      },
    }),
    {
      name: "wms-data",
    },
  ),
);
