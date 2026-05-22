// // Centralized API service layer
// // In production, these would make actual fetch/axios calls to your backend
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };
    try {
      const response = await fetch(url, config);
      const text = await response.text();
      let body = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch (parseError) {
        body = null;
      }
      if (!response.ok) {
        const message =
          body?.message || response.statusText || `HTTP ${response.status}`;
        throw new Error(`API Error: ${message}`);
      }
      return body;
    } catch (error) {
      console.error("API request failed:", error);
      throw error;
    }
  }
  // Auth endpoints
  async login(username, password) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  }
  async signup(data) {
    return this.request("/auth/signup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  // GP endpoints
  async getGPSetup(gpId) {
    return this.request(`/gp/${gpId}/setup`);
  }
  async getGPSetupByUser(userId) {
    return this.request(`/gp/user/${userId}/setup`);
  }
  async saveGPSetup(data) {
    return this.request("/gp/setup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getDailyWasteEntries(gpId) {
    return this.request(`/gp/${gpId}/waste-entries`);
  }
  async saveDailyWasteEntry(data) {
    return this.request("/gp/waste-entry", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async saveSupervisor(data) {
    return this.request("/gp/supervisors", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getSupervisors(gpId) {
    return this.request(`/gp/${gpId}/supervisors`);
  }
  async updateSupervisor(supervisorId, data) {
    return this.request(`/gp/supervisors/${supervisorId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteSupervisor(supervisorId) {
    return this.request(`/gp/supervisors/${supervisorId}`, {
      method: "DELETE",
    });
  }
  async saveGPVehicle(data) {
    return this.request("/gp/vehicles", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async updateGPVehicle(vehicleId, data) {
    return this.request(`/gp/vehicles/${vehicleId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteGPVehicle(vehicleId) {
    return this.request(`/gp/vehicles/${vehicleId}`, {
      method: "DELETE",
    });
  }
  async getGPVehicles(gpId) {
    return this.request(`/gp/${gpId}/vehicles`);
  }
  async createWasteRequest(data) {
    return this.request("/gp/requests", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getGPMrfOperators(gpId) {
    return this.request(`/gp/${gpId}/mrf-operators`);
  }
  async getGPWasteRequests(gpId) {
    return this.request(`/gp/${gpId}/requests`);
  }
  async deleteWasteRequest(requestId) {
    return this.request(`/gp/requests/${requestId}`, {
      method: "DELETE",
    });
  }
  // MRF endpoints
  async getMRFSetup(mrfId) {
    return this.request(`/mrf/${mrfId}/setup`);
  }
  async getMRFSetupByUser(userId) {
    return this.request(`/mrf/user/${userId}/setup`);
  }
  async saveMRFSetup(data) {
    return this.request("/mrf/setup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getIncomingRequests(mrfId) {
    return this.request(`/mrf/${mrfId}/requests`);
  }
  async getOperatorIncomingRequests(userId) {
    return this.request(`/mrf/operator/${userId}/requests`);
  }
  async updateRequestStatus(requestId, status, data) {
    return this.request(`/mrf/requests/${requestId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, ...data }),
    });
  }
  async saveMRFVehicle(data) {
    return this.request("/mrf/vehicles", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getMRFVehicles(mrfId) {
    return this.request(`/mrf/${mrfId}/vehicles`);
  }
  async updateMRFVehicle(vehicleId, data) {
    return this.request(`/mrf/vehicles/${vehicleId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteMRFVehicle(vehicleId) {
    return this.request(`/mrf/vehicles/${vehicleId}`, {
      method: "DELETE",
    });
  }
  async saveWasteReceived(data) {
    return this.request("/mrf/received", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getWasteReceived(mrfId) {
    return this.request(`/mrf/${mrfId}/received`);
  }
  async saveFinancialEntry(data) {
    return this.request("/mrf/financials", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async updateFinancialEntry(entryId, data) {
    return this.request(`/mrf/financials/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteFinancialEntry(entryId) {
    return this.request(`/mrf/financials/${entryId}`, {
      method: "DELETE",
    });
  }
  async getFinancialEntries(mrfId) {
    return this.request(`/mrf/${mrfId}/financials`);
  }
  // ZP endpoints
  async getZPSetup(zpId) {
    return this.request(`/zp/${zpId}/setup`);
  }
  async saveZPSetup(data) {
    return this.request("/zp/setup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getUsers() {
    return this.request("/zp/users");
  }
  async createUser(data) {
    return this.request("/zp/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async updateUser(userId, data) {
    return this.request(`/zp/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteUser(userId) {
    return this.request(`/zp/users/${userId}`, {
      method: "DELETE",
    });
  }
  async createGPMRFMapping(data) {
    return this.request("/zp/mappings", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async getGPMRFMappings() {
    return this.request("/zp/mappings");
  }
  async deleteGPMRFMapping(mappingId) {
    return this.request(`/zp/mappings/${mappingId}`, {
      method: "DELETE",
    });
  }
  async getTaluks() {
    return this.request("/zp/taluks");
  }
  async getGPs() {
    return this.request("/zp/gps");
  }
  async getMRFs() {
    return this.request("/zp/mrfs");
  }
  async createTaluk(data) {
    return this.request("/zp/taluks", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async updateTaluk(talukId, data) {
    return this.request(`/zp/taluks/${talukId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }
  async deleteTaluk(talukId) {
    return this.request(`/zp/taluks/${talukId}`, {
      method: "DELETE",
    });
  }
  async getDashboardMetrics() {
    return this.request("/zp/dashboard");
  }
  async getFinancialReport(params = {}) {
    const searchParams = new URLSearchParams();

    if (params.talukIds?.length) {
      searchParams.set("talukIds", params.talukIds.join(","));
    }

    if (params.dateFrom) {
      searchParams.set("dateFrom", params.dateFrom);
    }

    if (params.dateTo) {
      searchParams.set("dateTo", params.dateTo);
    }

    const query = searchParams.toString();
    return this.request(`/zp/reports/financials${query ? `?${query}` : ""}`);
  }
  // Complaint endpoints
  async getComplaints() {
    return this.request("/complaints");
  }
  async createComplaint(data) {
    return this.request("/complaints", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
  async updateComplaintStatus(complaintId, status) {
    return this.request(`/complaints/${complaintId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }
  async deleteComplaint(complaintId) {
    return this.request(`/complaints/${complaintId}`, {
      method: "DELETE",
    });
  }
}
export const api = new ApiService();
