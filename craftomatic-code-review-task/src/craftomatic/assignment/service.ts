import type { ProjectAssignment, UserAssignment, TeamAssignment, VehicleAssignment } from "../../utils/mock";

export const assignmentService = {
    async getProjectAssignmentsByCompanyId(companyId: string): Promise<ProjectAssignment[]> {
        try {
            const response = await fetch(`/api/companies/${companyId}/assignments`, {
                method: 'GET',
            });
            if (!response.ok) {
                throw new Error('Failed to fetch project assignments');
            }
            return response.json();
        } catch (error) {
            console.error('Error fetching project assignments:', error);
            throw error;
        }
    },

    async createProjectAssignment(companyId: string, data: ProjectAssignment): Promise<ProjectAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/assignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to create new assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error creating new assignment:", error);
            throw error;
        }
    },

    async updateProjectAssignment(companyId: string, assignmentId: string, data: ProjectAssignment): Promise<ProjectAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/assignments/${assignmentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to update assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error updating assignment:", error);
            throw error;
        }
    },

    async deleteProjectAssignment(companyId: string, assignmentId: string) {
        try {
            const response = await fetch(`/api/companies/${companyId}/assignments/${assignmentId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Failed to update assignment');
            }
        } catch (error) {
            console.error("Error deleting assignment:", error);
            throw error;
        }
    },

    async getUserAssignmentsByUserId(userId: string): Promise<UserAssignment[]> {
      const response = await fetch(`/api/users/${userId}/userAssignments`, {
        method: "GET",
        headers: { "Content-Type": "application/json" }
      });
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Unauthorized");
        }
        throw new Error(`Failed to fetch user assignments: ${response.statusText}`);
      }
      return response.json();
    },

    async getUserAssignmentsByCompanyId(companyId: string): Promise<UserAssignment[]> {
        try {
            const response = await fetch(`/api/companies/${companyId}/userAssignments`, {
                method: 'GET',
            });
            if (!response.ok) {
                throw new Error('Failed to fetch project assignments');
            }
            return response.json();
        } catch (error) {
            console.error('Error fetching project assignments:', error);
            throw error;
        }
    },

    async createUserAssignment(companyId: string, data: UserAssignment): Promise<UserAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/userAssignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to create new assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error creating new assignment:", error);
            throw error;
        }
    },

    async updateUserAssignment(companyId: string, assignmentId: string, data: UserAssignment): Promise<UserAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/userAssignments/${assignmentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to update assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error updating assignment:", error);
            throw error;
        }
    },

    async deleteUserAssignment(companyId: string, assignmentId: string) {
        try {
            const response = await fetch(`/api/companies/${companyId}/userAssignments/${assignmentId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Failed to delete assignment');
            }
        } catch (error) {
            console.error("Error deleting assignment:", error);
            throw error;
        }
    },

    async getTeamAssignmentsByUserId(userId: string): Promise<TeamAssignment[]> {
      const response = await fetch(`/api/users/${userId}/teamAssignments`);
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Unauthorized');
        }
        throw new Error(`Failed to fetch team assignments: ${response.statusText}`);
      }
      return response.json();
    },

    async getTeamAssignmentsByCompanyId(companyId: string): Promise<TeamAssignment[]> {
        try {
            const response = await fetch(`/api/companies/${companyId}/teamAssignments`, {
                method: 'GET',
            });
            if (!response.ok) {
                throw new Error('Failed to fetch team assignments');
            }
            return response.json();
        } catch (error) {
            console.error('Error fetching team assignments:', error);
            throw error;
        }
    },

    async createTeamAssignment(companyId: string, data: TeamAssignment): Promise<TeamAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/teamAssignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to create new assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error creating new assignment:", error);
            throw error;
        }
    },

    async updateTeamAssignment(companyId: string, assignmentId: string, data: TeamAssignment): Promise<TeamAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/teamAssignments/${assignmentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to update assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error updating assignment:", error);
            throw error;
        }
    },

    async deleteTeamAssignment(companyId: string, assignmentId: string) {
        try {
            const response = await fetch(`/api/companies/${companyId}/teamAssignments/${assignmentId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Failed to delete assignment');
            }
        } catch (error) {
            console.error("Error deleting assignment:", error);
            throw error;
        }
    },

    async getVehicleAssignmentsByCompanyId(companyId: string): Promise<VehicleAssignment[]> {
        try {
            const response = await fetch(`/api/companies/${companyId}/vehicleAssignments`, {
                method: 'GET',
            });
            if (!response.ok) {
                throw new Error('Failed to fetch vehicle assignments');
            }
            return response.json();
        } catch (error) {
            console.error('Error fetching vehicle assignments:', error);
            throw error;
        }
    },

    async createVehicleAssignment(companyId: string, data: VehicleAssignment): Promise<VehicleAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/vehicleAssignments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to create new assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error creating new assignment:", error);
            throw error;
        }
    },

    async updateVehicleAssignment(companyId: string, assignmentId: string, data: VehicleAssignment): Promise<VehicleAssignment> {
        try {
            const response = await fetch(`/api/companies/${companyId}/vehicleAssignments/${assignmentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                throw new Error('Failed to update assignment');
            }
            return response.json();
        } catch (error) {
            console.error("Error updating assignment:", error);
            throw error;
        }
    },

    async deleteVehicleAssignment(companyId: string, assignmentId: string) {
        try {
            const response = await fetch(`/api/companies/${companyId}/vehicleAssignments/${assignmentId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Failed to delete assignment');
            }
        } catch (error) {
            console.error("Error deleting assignment:", error);
            throw error;
        }
    },
};