import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import { storage } from "./storage";
import type { BranchTimeOff, Department, Project, ProjectCategory, ProjectAssignment, Team, TeamAssignment, TimeOff, User, UserAssignment, UserCategory, Vehicle, VehicleAssignment } from "../utils/mock";
import type { LocalProjectAssignment, LocalUserAssignment, LocalTeamAssignment, LocalVehicleAssignment } from "../craftomatic/assignment/types";
import { View } from "../craftomatic/planner/enum";
import { getWeekNumber } from "../craftomatic/planner/utils";

type PlannerStorage = {
  timeOffs: Record<string, TimeOff[]>;
  setTimeOffs: (data: Record<string, TimeOff[]>) => void;
  updateTimeOffs: (userId: string, timeOffs: TimeOff[]) => void;
  branchTimeOffs: Record<string, BranchTimeOff[]>;
  setBranchTimeOffs: (data: Record<string, BranchTimeOff[]>) => void;
  userAssignments: Record<string, LocalUserAssignment[]>;
  setUserAssignments: (data: Record<string, LocalUserAssignment[]>) => void;
  updateUserAssignments: (userId: string, assignments: LocalUserAssignment[]) => void;
  projectAssignments: Record<string, LocalProjectAssignment[]>;
  setProjectAssignments: (data: Record<string, LocalProjectAssignment[]>) => void;
  updateProjectAssignments: (projectId: string, assignments: LocalProjectAssignment[]) => void;
  teamAssignments: Record<string, LocalTeamAssignment[]>;
  setTeamAssignments: (data: Record<string, LocalTeamAssignment[]>) => void;
  updateTeamAssignments: (teamId: string, assignments: LocalTeamAssignment[]) => void;
  vehicleAssignments: Record<string, LocalVehicleAssignment[]>;
  setVehicleAssignments: (data: Record<string, LocalVehicleAssignment[]>) => void;
  updateVehicleAssignments: (vehicleId: string, assignments: LocalVehicleAssignment[]) => void;

  employees: User[];
  setEmployees: (employees: User[]) => void;
  projects: Project[];
  setProjects: (projects: Project[]) => void;
  teams: Team[];
  setTeams: (teams: Team[]) => void;
  addTeam: (team: Team) => void;
  updateTeam: (team: Team) => void;
  deleteTeam: (teamId: string) => void;
  vehicles: Vehicle[];
  setVehicles: (vehicles: Vehicle[]) => void;
  userCategories: UserCategory[];
  setUserCategories: (categories: UserCategory[]) => void;
  projectCategories: ProjectCategory[];
  setProjectCategories: (categories: ProjectCategory[]) => void;
  departments: Department[];
  setDepartments: (departments: Department[]) => void;

  clearPlannerStorage: () => void
};

export const usePlannerStorage = create<PlannerStorage>()(
  devtools(
    persist(
      (set) => ({
        timeOffs: {},
        setTimeOffs: (data) => set(() => ({ timeOffs: data })),
        updateTimeOffs: (userId, timeOffs) => set((state) => ({ timeOffs: { ...state.timeOffs, [userId]: timeOffs } })),
        branchTimeOffs: {},
        setBranchTimeOffs: (data) => set(() => ({ branchTimeOffs: data })),
        userAssignments: {},
        setUserAssignments: (data) => set(() => ({ userAssignments: data })),
        updateUserAssignments: (userId, assignments) => set((state) => ({ userAssignments: { ...state.userAssignments, [userId]: assignments } })),
        projectAssignments: {},
        setProjectAssignments: (data) => set(() => ({ projectAssignments: data })),
        updateProjectAssignments: (projectId, assignments) => set((state) => ({ projectAssignments: { ...state.projectAssignments, [projectId]: assignments } })),
        teamAssignments: {},
        setTeamAssignments: (data) => set(() => ({ teamAssignments: data })),
        updateTeamAssignments: (teamId, assignments) => set((state) => ({ teamAssignments: { ...state.teamAssignments, [teamId]: assignments } })),
        vehicleAssignments: {},
        setVehicleAssignments: (data) => set(() => ({ vehicleAssignments: data })),
        updateVehicleAssignments: (vehicleId, assignments) => set((state) => ({ vehicleAssignments: { ...state.vehicleAssignments, [vehicleId]: assignments } })),
        
        employees: [],
        setEmployees: (employees) => set(() => ({ employees })),
        projects: [],
        setProjects: (projects) => set(() => ({ projects })),
        teams: [],
        setTeams: (teams) => set(() => ({ teams })),
        addTeam: (team) => set((state) => ({ teams: [...state.teams, team] })),
        updateTeam: (team) => set((state) => ({ teams: state.teams.map(t => t.id === team.id ? team : t) })),
        deleteTeam: (teamId) => set((state) => ({ teams: state.teams.filter(t => t.id !== teamId) })),
        vehicles: [],
        setVehicles: (vehicles) => set(() => ({ vehicles })),
        userCategories: [],
        setUserCategories: (categories) => set(() => ({ userCategories: categories })),
        projectCategories: [],
        setProjectCategories: (categories) => set(() => ({ projectCategories: categories })),
        departments: [],
        setDepartments: (departments) => set(() => ({ departments })),

        clearPlannerStorage: () => {
          set(() => ({
            timeOffs: {},
            branchTimeOffs: {},
            userAssignments: {},
            projectAssignments: {},
            teamAssignments: {},
            vehicleAssignments: {},
            employees: [],
            projects: [],
            teams: [],
            vehicles: [],
            userCategories: [],
            projectCategories: [],
            departments: [],
          }));
        }
      }),
      { name: "craftomatic-planner", storage: createJSONStorage(() => storage) },
    ),
  ),
);

type PlannerState = {
  year: number;
  setYear: (year: number) => void;
  month: number;
  setMonth: (month: number) => void;
  week: number;
  setWeek: (week: number) => void;
  view: View;
  setView: (view: View) => void;
  selectedTimeOff: TimeOff | BranchTimeOff | null;
  setSelectedTimeOff: (timeOff: TimeOff | BranchTimeOff | null) => void;
  selectedAssignment: ProjectAssignment | UserAssignment | TeamAssignment | VehicleAssignment | null;
  setSelectedAssignment: (assignment: ProjectAssignment | UserAssignment | TeamAssignment | VehicleAssignment | null) => void;
  quickTimeOff: { userId: string; start: number, end?: number } | null;
  startQuickTimeOff: (userId: string, start: number) => void;
  endQuickTimeOff: (end: number) => void;
  resetQuickTimeOff: () => void;
  quickAssignment: { userId?: string; vehicleId?: string; teamId?: string; date: string } | null;
  setQuickAssignment: (data: {userId?: string; vehicleId?: string; teamId?: string; date: string}) => void;
  resetQuickAssignment: () => void;
};

export const usePlannerState = create<PlannerState>()(
  devtools((set, _get) => ({
    year: new Date().getFullYear(),
    setYear: (year) => set(() => ({ year })),
    month: new Date().getMonth(),
    setMonth: (month) => set(() => ({ month })),
    week: getWeekNumber(new Date()),
    setWeek: (week) => set(() => ({ week })),
    view: View.Month,
    setView: (view) => set(() => ({ view })),
    selectedTimeOff: null,
    setSelectedTimeOff: (timeOff) => set(() => ({ selectedTimeOff: timeOff })),
    selectedAssignment: null,
    setSelectedAssignment: (assignment) => set(() => ({ selectedAssignment: assignment })),
    quickTimeOff: null,
    startQuickTimeOff: (userId, start) => set(() => ({ quickTimeOff: { userId, start } })),
    endQuickTimeOff: (end) => set((state) => ({ quickTimeOff: { ...state.quickTimeOff!, end } })),
    resetQuickTimeOff: () => set(() => ({ quickTimeOff: null })),
    quickAssignment: null,
    setQuickAssignment: (data) => set(() => ({ quickAssignment: data })),
    resetQuickAssignment: () => set(() => ({ quickAssignment: null })),
  })),
);