import { createContext, useEffect, useRef, useState } from "react";
import { usePlannerState, usePlannerStorage } from "../store";
import type { BranchTimeOff, TimeOff, UserAssignment, ProjectAssignment, TeamAssignment, VehicleAssignment } from "../utils/mock";
import DateNavigation from "./DateNavigation";
import PlannerTableHeaders from "./PlannerTableHeaders";
import useMediaQuery from "../hooks/useMediaQuery";
import TimeOffLegend from "./TimeOffLegend";
import { assignmentService } from "../craftomatic/assignment/service";
import { HTML5Backend } from 'react-dnd-html5-backend'
import { DndProvider } from 'react-dnd'
import usePlanner from "../hooks/usePlanner";
import { View } from "../craftomatic/planner/enum";
import { plannerService } from "../craftomatic/planner/service";
import { userData } from "../utils/mock";
import { EmployeesView, ProjectsView, QuickProjectAssignmentModal, QuickTeamAssignmentModal, QuickUserAssignmentModal, QuickVehicleAssignmentModal, TeamsView, VehiclesView } from "../utils/mockComponents";

export const PlannerContext = createContext({} as PlannerContextProps);

type PlannerContextProps = {
  saveChangesTimerRef: React.RefObject<number | null>;
};

export default function AssignmentPlannerPage() {
    const { setEmployees, setTimeOffs, setBranchTimeOffs, setUserAssignments, setProjects, setProjectAssignments, setUserCategories, setProjectCategories, setDepartments, setTeams, setTeamAssignments, setVehicles, setVehicleAssignments } = usePlannerStorage();
    const { setView, quickAssignment } = usePlannerState();
    const isMobile = useMediaQuery("(max-width: 768px)");
    const { saveChanges } = usePlanner();
    const saveChangesTimerRef = useRef<number | null>(null);
    const views = [
      { id: "projects", label: "Projekte" },
      { id: "teams", label: "Kolonnen" },
      { id: "employees", label: "Mitarbeiter" },
      { id: "vehicles", label: "Fahrzeuge" },
    ]
    const [visibleViews, setVisibleViews] = useState(views.map(v => ({ [v.id]: true })).reduce((a, b) => ({ ...a, ...b }), {}));

    async function fetchEmployeeData() {
      const timeOffs_all: Record<string, TimeOff[]> = {};
      const branchTimeOffs_all: Record<string, BranchTimeOff[]> = {};
      const assignment_all: Record<string, UserAssignment[]> = {};

      // Fetch resources in parallel
      const [companyEmployees, companyTimeoffsByUser, companyBranchTimeoffsByBranch, companyUserAssignments] = await Promise.all([
        plannerService.getUsersByCompanyId(userData!.company_id),
        plannerService.getCompanyTimeOffs(userData!.company_id),
        plannerService.getCompanyBranchTimeOffs(userData!.company_id),
        assignmentService.getUserAssignmentsByCompanyId(userData!.company_id)
      ]);
      
      // only keep data of users that were included in the previous fetch
      companyEmployees.forEach((emp) => {
        const user = companyTimeoffsByUser.find(u => u.id === emp.id); // The query returns users with their timeoffs
        const timeOffs = (user?.timeOffsByUserId.nodes || []) as TimeOff[];
        timeOffs_all[emp.id] = timeOffs;
        const branch = companyBranchTimeoffsByBranch.find(branch => branch.id === emp.branch_id); // The query returns branches with their timeoffs
        const branchTimeOffs = (branch?.branchTimeOffsByBranchId.nodes || []) as BranchTimeOff[];
        branchTimeOffs_all[emp.id] = branchTimeOffs;
        const assignments = companyUserAssignments.filter(ua => ua.user_id === emp.id);
        assignment_all[emp.id] = assignments;
      });

      setEmployees(companyEmployees);
      setTimeOffs(timeOffs_all);
      setBranchTimeOffs(branchTimeOffs_all);
      setUserAssignments(assignment_all);
    }

    async function fetchProjectData() {
      const projectAssignments: Record<string, ProjectAssignment[]> = {};

      // Fetch resources in parallel
      const [companyProjects, companyAssignments] = await Promise.all([
        plannerService.getProjectsByCompanyId(userData!.company_id),
        assignmentService.getProjectAssignmentsByCompanyId(userData!.company_id)
      ]);

      // only keep data of projects that were included in the previous fetch
      companyProjects.forEach((project) => {
        const assignments = companyAssignments.filter(ua => ua.project_id === project.id);
        projectAssignments[project.id] = assignments;
      });

      setProjects(companyProjects.filter(p => p.status_id !== 3).sort((a, b) => (a.project_number || "").localeCompare(b.project_number || "")));
      setProjectAssignments(projectAssignments);
    }

    async function fetchTeamData() {
      const teamAssignments: Record<string, TeamAssignment[]> = {};

      // Fetch resources in parallel
      const [companyTeams, companyTeamAssignments] = await Promise.all([
        plannerService.getCompanyTeams(userData!.company_id),
        assignmentService.getTeamAssignmentsByCompanyId(userData!.company_id)
      ]);

      // only keep data of teams that were included in the previous fetch
      companyTeams.forEach((team) => {
        const assignments = companyTeamAssignments.filter(ta => ta.team_id === team.id);
        teamAssignments[team.id] = assignments;
      });

      setTeams(companyTeams);
      setTeamAssignments(teamAssignments);
    }

    async function fetchVehicleData() {
      const vehicleAssignments: Record<string, VehicleAssignment[]> = {};

      // Fetch resources in parallel
      const [companyVehicles, companyVehicleAssignments] = await Promise.all([
        plannerService.getCompanyVehicles(userData!.company_id),
        assignmentService.getVehicleAssignmentsByCompanyId(userData!.company_id)
      ]);

      // only keep data of vehicles that were included in the previous fetch
      companyVehicles.forEach((vehicle) => {
        const assignments = companyVehicleAssignments.filter(va => va.vehicle_id === vehicle.id);
        vehicleAssignments[vehicle.id] = assignments;
      });

      setVehicles(companyVehicles);
      setVehicleAssignments(vehicleAssignments);
    }

    async function fetchUserCategories() {
      const userCategories = await plannerService.getCompanyUserCategories(userData!.company_id);
      setUserCategories(userCategories);
    }

    async function fetchProjectCategories() {
      const projectCategories = await plannerService.getCompanyProjectCategories(userData!.company_id);
      setProjectCategories(projectCategories);
    }

    async function fetchDepartments() {
      const departments = await plannerService.getCompanyDepartments(userData!.company_id);
      setDepartments(departments);
    }

    useEffect(() => {
      fetchEmployeeData();
      fetchProjectData();
      fetchTeamData();
      fetchVehicleData();
      fetchUserCategories();
      fetchProjectCategories();
      fetchDepartments();
    }, []);

    useEffect(() => {
      if (isMobile) {
        setView(View.Week);
      }
    }, [isMobile]);

    useEffect(() => {
      function handleBeforeUnload() {
        void saveChanges({});
      }
      window.addEventListener('beforeunload', handleBeforeUnload); // save changes when the user is about to leave the page

      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      }
    }, [saveChanges]);

    return (
      <PlannerContext.Provider value={{ saveChangesTimerRef }}>
        <DndProvider backend={HTML5Backend}>
            <div className="w-full h-screen bg-white p-4 relative flex flex-col gap-2">
                {/* Top bar */}
                <DateNavigation />

                {/* Headers */}
                <div className="grid grid-cols-[11rem_1fr] overflow-y-auto [scrollbar-gutter:stable] gap-1">
                    <div className="flex items-center justify-center rounded-md bg-gray-300 grid grid-cols-2 gap-1 p-1">
                      {views.map((view) => (
                        <button 
                          key={view.id} 
                          className={`flex items-center justify-center ${visibleViews[view.id] ? 'bg-white' : 'bg-transparent'} rounded-md h-full text-xs shadow-sm`}
                          onClick={() => setVisibleViews((prev) => ({ ...prev, [view.id]: !prev[view.id] }))}
                        >
                          {view.label}
                        </button>
                      ))}
                    </div>
                    <PlannerTableHeaders />
                </div>

                {visibleViews.projects && <ProjectsView />}
                {visibleViews.teams && <TeamsView />}
                {visibleViews.employees && <EmployeesView />}
                {visibleViews.vehicles && <VehiclesView />}

                {/* Legend */}
                <TimeOffLegend />

                {/* Anchored Modals */}
                {quickAssignment && !quickAssignment?.userId && !quickAssignment?.teamId && !quickAssignment?.vehicleId && (
                  <QuickProjectAssignmentModal />
                )}

                {quickAssignment?.userId && (
                  <QuickUserAssignmentModal />
                )}

                {quickAssignment?.teamId && (
                  <QuickTeamAssignmentModal />
                )}

                {quickAssignment?.vehicleId && (
                  <QuickVehicleAssignmentModal />
                )}
            </div>
        </DndProvider>
      </PlannerContext.Provider>
    )
};