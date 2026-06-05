import type { CompanyBranch, Department, ProjectCategory, Team, User, UserCategory, Vehicle, Project } from "../../utils/mock";

export const plannerService = {
  async getCompanyTimeOffs(companyId: string): Promise<User[]> {
    const response = await fetch(`/api/companies/${companyId}/timeOffs`);
    if (!response.ok) {
      throw new Error('Failed to fetch company time offs');
    }
    return response.json();
  },

  async getCompanyBranchTimeOffs(companyId: string): Promise<CompanyBranch[]> {
    const response = await fetch(`/api/companies/${companyId}/branchTimeOffs`);
    if (!response.ok) {
      throw new Error('Failed to fetch company branch time offs');
    }
    return response.json();
  },

  async getCompanyUserCategories(companyId: string): Promise<UserCategory[]> {
    const response = await fetch(`/api/companies/${companyId}/userCategories`);
    if (!response.ok) {
      throw new Error('Failed to fetch user categories');
    }
    return response.json();
  },

  async getCompanyProjectCategories(companyId: string): Promise<ProjectCategory[]> {
    const response = await fetch(`/api/companies/${companyId}/projectCategories`);
    if (!response.ok) {
      throw new Error('Failed to fetch project categories');
    }
    return response.json();
  },

  async getCompanyDepartments(companyId: string): Promise<Department[]> {
    const response = await fetch(`/api/companies/${companyId}/departments`);
    if (!response.ok) {
      throw new Error('Failed to fetch departments');
    }
    return response.json();
  },

  async getCompanyTeams(companyId: string): Promise<Team[]> {
    const response = await fetch(`/api/companies/${companyId}/teams`);
    if (!response.ok) {
      throw new Error('Failed to fetch teams');
    }
    return response.json();
  },

  async getCompanyVehicles(companyId: string): Promise<Vehicle[]> {
    const response = await fetch(`/api/companies/${companyId}/vehicles`);
    if (!response.ok) {
      throw new Error('Failed to fetch vehicles');
    }
    return response.json();
  },

  async getUsersByCompanyId(companyId: string): Promise<User[]> {
    const response = await fetch(`/api/companies/${companyId}/employees`);
    if (!response.ok) {
        throw new Error(`Failed to fetch employees: ${response.statusText}`);
    }
    return response.json();
  },

  async getProjectsByCompanyId(companyId: string): Promise<Project[]> {
    const response = await fetch(`/api/companies/${companyId}/projects`);
    if (!response.ok) {
        throw new Error('Failed to fetch projects');
    }
    return response.json();
  },
};