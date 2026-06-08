import { usePlannerStorage } from "../store";
import { sortDatesArray, stripLocalSyncFlags } from "../craftomatic/assignment/utils";
import { isSameDate } from "../utils/date";
import type { AssignmentDate, LocalProjectAssignment, LocalTeamAssignment, LocalUserAssignment, LocalVehicleAssignment, PlannerState } from "../craftomatic/assignment/types";
import { assignmentService } from "../craftomatic/assignment/service";
import { useContext } from "react";
import { PlannerContext } from "../components/AssignmentPlannerPage";
import type { ProjectAssignment, UserAssignment, VehicleAssignment, TeamAssignment } from "../utils/mock";
import { userData } from "../utils/mock";

export default function usePlanner() {
  const { projectAssignments, userAssignments, vehicleAssignments, teamAssignments, setUserAssignments, setProjectAssignments, setVehicleAssignments, setTeamAssignments } = usePlannerStorage();
  const { saveChangesTimerRef } = useContext(PlannerContext);

  /** This utility is used to quickly create or update an Assignment before creating a User/Vehicle/Team Assignment that is linked to it.
   * It should NOT be used in components whose main purpose is to create Assignment.
   */
  function getProjectAssignment(projectId: string, dates: AssignmentDate[]) {
    // Check if there's an existing project assignment that overlaps with the selected dates
    const existingAssignment = projectAssignments[projectId].find(asgmnt => {
      if (asgmnt.isDeleted) return false;
      return dates.some(newDate => asgmnt.dates.some((d: AssignmentDate) => 
        isSameDate(new Date(d.date), new Date(newDate.date)) && (d.selected && newDate.selected)
      ))
    });

    // If there is an existing assignment for the same dates, update it
    if (existingAssignment) {
      // Optmistically update the state
      const combinedDates = sortDatesArray([...existingAssignment.dates, ...dates]);
      return {
          ...existingAssignment,
          start_date: combinedDates[0].date, // update start date to the first date in the combined dates
          end_date: combinedDates[combinedDates.length - 1].date, // update end date to the last date in the combined dates
          dates: combinedDates,
          isUpdated: true,
      } as LocalProjectAssignment;

    } else {
      // If no existing assignment, create a new one
      return {
        id: crypto.randomUUID(),
        start_date: dates[0].date,
        end_date: dates[dates.length - 1].date,
        project_id: projectId,
        description: "",
        include_weekends: false,
        branch_id: userData?.branch_id,
        company_id: userData?.company_id,
        dates: dates,
        isCreated: true,
      } as LocalProjectAssignment;
    }
  }

  function createUserAssignment(projectId: string, dates: AssignmentDate[], userId: string, projectAssignment: ProjectAssignment, description: string = "", isAllDay: boolean = true, startTime: string = "07:00", endTime: string = "17:00") {
    // Create a new user assignment
    const newUserAssignment = {
      id: crypto.randomUUID(),
      start: `${projectAssignment.start_date}T${startTime}:00`,
      end: `${projectAssignment.end_date}T${endTime}:00`,
      user_id: userId,
      assignment_id: projectAssignment.id,
      description,
      is_all_day: isAllDay,
      company_id: userData?.company_id,
      branch_id: userData?.branch_id,
      project_id: projectId,
      dates: dates,
      seen: userId === userData?.id,
      isCreated: true,
    } as LocalUserAssignment;

    const isNewPA = !projectAssignments[projectId].some(asgmnt => asgmnt.id === projectAssignment.id);
    const updatedProjectAssignments = 
      // If the project assignment is new, add it to the list; otherwise, update the existing one
      isNewPA ? {...projectAssignments, [projectId]: [...projectAssignments[projectId], projectAssignment]} 
      : {...projectAssignments, [projectId]: projectAssignments[projectId].map(asgmnt => asgmnt.id === projectAssignment.id ? projectAssignment : asgmnt)};
    const updatedUserAssignments = {...userAssignments, [userId]: [...userAssignments[userId], newUserAssignment]};
    processMerge({paState: updatedProjectAssignments, uaState: updatedUserAssignments});
  }

  function createVehicleAssignment(projectId: string, dates: AssignmentDate[], vehicleId: string, projectAssignment: ProjectAssignment, description: string = "", isAllDay: boolean = true, startTime: string = "07:00", endTime: string = "17:00") {
    // Create a new vehicle assignment
    const newVehicleAssignment = {
      id: crypto.randomUUID(),
      start: `${projectAssignment.start_date}T${startTime}:00`,
      end: `${projectAssignment.end_date}T${endTime}:00`,
      vehicle_id: vehicleId,
      assignment_id: projectAssignment.id,
      description,
      is_all_day: isAllDay,
      company_id: userData?.company_id,
      branch_id: userData?.branch_id,
      project_id: projectId,
      dates: dates,
      isCreated: true,
    } as LocalVehicleAssignment;

    const isNewPA = !projectAssignments[projectId].some(asgmnt => asgmnt.id === projectAssignment.id);
    const updatedProjectAssignments = 
      // If the project assignment is new, add it to the list; otherwise, update the existing one
      isNewPA ? {...projectAssignments, [projectId]: [...projectAssignments[projectId], projectAssignment]} 
      : {...projectAssignments, [projectId]: projectAssignments[projectId].map(asgmnt => asgmnt.id === projectAssignment.id ? projectAssignment : asgmnt)};
    const updatedVehicleAssignments = {...vehicleAssignments, [vehicleId]: [...vehicleAssignments[vehicleId], newVehicleAssignment]};
    processMerge({paState: updatedProjectAssignments, vaState: updatedVehicleAssignments});
  }

  function createTeamAssignment(projectId: string, dates: AssignmentDate[], teamId: string, projectAssignment: ProjectAssignment, description: string = "", isAllDay: boolean = true, startTime: string = "07:00", endTime: string = "17:00") {
    // Create a new team assignment
    const newTeamAssignment = {
      id: crypto.randomUUID(),
      start: `${projectAssignment.start_date}T${startTime}:00`,
      end: `${projectAssignment.end_date}T${endTime}:00`,
      team_id: teamId,
      assignment_id: projectAssignment.id,
      description,
      is_all_day: isAllDay,
      company_id: userData?.company_id,
      branch_id: userData?.branch_id,
      project_id: projectId,
      dates: dates,
      isCreated: true,
    } as LocalTeamAssignment;

    const isNewPA = !projectAssignments[projectId].some(asgmnt => asgmnt.id === projectAssignment.id);
    const updatedProjectAssignments = 
      // If the project assignment is new, add it to the list; otherwise, update the existing one
      isNewPA ? {...projectAssignments, [projectId]: [...projectAssignments[projectId], projectAssignment]} 
      : {...projectAssignments, [projectId]: projectAssignments[projectId].map(asgmnt => asgmnt.id === projectAssignment.id ? projectAssignment : asgmnt)};
    const updatedTeamAssignments = {...teamAssignments, [teamId]: [...teamAssignments[teamId], newTeamAssignment]};
    processMerge({paState: updatedProjectAssignments, taState: updatedTeamAssignments});
  }

  function createProjectAssignment(projectId: string, dates: AssignmentDate[], includesWeekends: boolean = false, description: string = "", selectedEmployees: string[] = [], selectedTeams: string[] = [], selectedVehicles: string[] = []) {
    // Create a new project assignment
    const newAssignment = {
      id: crypto.randomUUID(),
      start_date: dates[0].date,
      end_date: dates[dates.length - 1].date,
      project_id: projectId,
      description,
      include_weekends: includesWeekends,
      branch_id: userData?.branch_id,
      company_id: userData?.company_id,
      dates: dates,
      isCreated: true,
    } as LocalProjectAssignment;
    const updatedProjectAssignments = {...projectAssignments, [projectId]: [...projectAssignments[projectId], newAssignment]};

    // Create user assignments for each selected employee
    const updatedUserAssignments = { ...userAssignments };
    for (const userId of selectedEmployees) {
      const isForSelf = userId === userData?.id;
      const newUserAssignment = {
        id: crypto.randomUUID(),
        user_id: userId,
        assignment_id: newAssignment.id,
        project_id: projectId,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        start: `${newAssignment.start_date}T07:00:00`,
        end: `${newAssignment.end_date}T17:00:00`,
        seen: isForSelf,
        isCreated: true,
      } as LocalUserAssignment;
      updatedUserAssignments[userId] = [...updatedUserAssignments[userId] || [], newUserAssignment]
    }

    // Create team assignments for each selected team
    const updatedTeamAssignments = { ...teamAssignments };
    for (const teamId of selectedTeams) {
      const newTeamAssignment = {
        id: crypto.randomUUID(),
        team_id: teamId,
        assignment_id: newAssignment.id,
        project_id: projectId,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        start: `${newAssignment.start_date}T07:00:00`,
        end: `${newAssignment.end_date}T17:00:00`,
        isCreated: true,
      } as LocalTeamAssignment;
      updatedTeamAssignments[teamId] = [...updatedTeamAssignments[teamId] || [], newTeamAssignment]
    }

    // Create vehicle assignments for each selected vehicle
    const updatedVehicleAssignments = { ...vehicleAssignments };
    for (const vehicleId of selectedVehicles) {
      const newVehicleAssignment = {
        id: crypto.randomUUID(),
        vehicle_id: vehicleId,
        assignment_id: newAssignment.id,
        project_id: projectId,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        start: `${newAssignment.start_date}T07:00:00`,
        end: `${newAssignment.end_date}T17:00:00`,
        isCreated: true,
      } as LocalVehicleAssignment;
      updatedVehicleAssignments[vehicleId] = [...updatedVehicleAssignments[vehicleId] || [], newVehicleAssignment]
    }

    // Process merging
    processMerge({ paState: updatedProjectAssignments, uaState: updatedUserAssignments, vaState: updatedVehicleAssignments, taState: updatedTeamAssignments });
  }

  function editUserAssignment(assignment: UserAssignment, projectAssignment: ProjectAssignment, dates: AssignmentDate[], description?: string, isAllDay?: boolean, startTime?: string, endTime?: string) {
    // Update the user assignment
    const userId = assignment.user_id;
    const updatedUserAssignment = {
      ...assignment,
      start: startTime ? `${dates[0].date}T${startTime}:00` : assignment.start,
      end: endTime ? `${(dates[dates.length - 1].date)}T${endTime}:00` : assignment.end,
      description: description ?? assignment.description,
      is_all_day: isAllDay ?? assignment.is_all_day,
      dates: dates,
      isUpdated: true,
    } as LocalUserAssignment;
    const updatedUserAssignments = { ...userAssignments, [userId]: userAssignments[userId].map((asgmnt) => asgmnt.id === updatedUserAssignment.id ? updatedUserAssignment : asgmnt) };
    
    // Update the linked project assignment to include date changes
    const projectId = assignment.project_id;
    const combinedDates = sortDatesArray([...projectAssignment.dates, ...dates]);
    const updatedProjectAssignment = {
      ...projectAssignment,
      dates: combinedDates,
      start_date: combinedDates[0].date,
      end_date: combinedDates[combinedDates.length - 1].date,
      isUpdated: true,
    } as LocalProjectAssignment;
    const updatedProjectAssignments = { ...projectAssignments, [projectId]: projectAssignments[projectId].map((asgmnt) => asgmnt.id === updatedProjectAssignment.id ? updatedProjectAssignment : asgmnt) };

    // Process merging
    processMerge({ paState: updatedProjectAssignments, uaState: updatedUserAssignments });
  }

  function editVehicleAssignment(assignment: VehicleAssignment, projectAssignment: ProjectAssignment, dates: AssignmentDate[], description?: string, isAllDay?: boolean, startTime?: string, endTime?: string) {
    // Update the vehicle assignment
    const vehicleId = assignment.vehicle_id;
    const updatedVehicleAssignment = {
      ...assignment,
      start: startTime ? `${dates[0].date}T${startTime}:00` : assignment.start,
      end: endTime ? `${(dates[dates.length - 1].date)}T${endTime}:00` : assignment.end,
      description: description ?? assignment.description,
      is_all_day: isAllDay ?? assignment.is_all_day,
      dates: dates,
      isUpdated: true,
    } as LocalVehicleAssignment;
    const updatedVehicleAssignments = { ...vehicleAssignments, [vehicleId]: vehicleAssignments[vehicleId].map((asgmnt) => asgmnt.id === updatedVehicleAssignment.id ? updatedVehicleAssignment : asgmnt) };
    
    // Update the linked project assignment to include date changes
    const projectId = assignment.project_id;
    const combinedDates = sortDatesArray([...projectAssignment.dates, ...dates]);
    const updatedProjectAssignment = {
      ...projectAssignment,
      dates: combinedDates,
      start_date: combinedDates[0].date,
      end_date: combinedDates[combinedDates.length - 1].date,
      isUpdated: true,
    } as LocalProjectAssignment;
    const updatedProjectAssignments = { ...projectAssignments, [projectId]: projectAssignments[projectId].map((asgmnt) => asgmnt.id === updatedProjectAssignment.id ? updatedProjectAssignment : asgmnt) };

    // Process merging
    processMerge({ paState: updatedProjectAssignments, vaState: updatedVehicleAssignments });
  }

  function editTeamAssignment(assignment: TeamAssignment, projectAssignment: ProjectAssignment, dates: AssignmentDate[], description?: string, isAllDay?: boolean, startTime?: string, endTime?: string) {
    // Update the team assignment
    const teamId = assignment.team_id;
    const updatedTeamAssignment = {
      ...assignment,
      start: startTime ? `${dates[0].date}T${startTime}:00` : assignment.start,
      end: endTime ? `${(dates[dates.length - 1].date)}T${endTime}:00` : assignment.end,
      description: description ?? assignment.description,
      is_all_day: isAllDay ?? assignment.is_all_day,
      dates: dates,
      isUpdated: true,
    } as LocalTeamAssignment;
    const updatedTeamAssignments = { ...teamAssignments, [teamId]: teamAssignments[teamId].map((asgmnt) => asgmnt.id === updatedTeamAssignment.id ? updatedTeamAssignment : asgmnt) };
    
    // Update the linked project assignment to include date changes
    const projectId = assignment.project_id;
    const combinedDates = sortDatesArray([...projectAssignment.dates, ...dates]);
    const updatedProjectAssignment = {
      ...projectAssignment,
      dates: combinedDates,
      start_date: combinedDates[0].date,
      end_date: combinedDates[combinedDates.length - 1].date,
      isUpdated: true,
    } as LocalProjectAssignment;
    const updatedProjectAssignments = { ...projectAssignments, [projectId]: projectAssignments[projectId].map((asgmnt) => asgmnt.id === updatedProjectAssignment.id ? updatedProjectAssignment : asgmnt) };

    // Process merging
    processMerge({ paState: updatedProjectAssignments, taState: updatedTeamAssignments });
  }

  function editProjectAssignment(assignment: ProjectAssignment, dates: AssignmentDate[], addNewDates?: boolean, includesWeekends?: boolean, description?: string, addedEmployees: string[] = [], removedEmployees: string[] = [], addedTeams: string[] = [], removedTeams: string[] = [], addedVehicles: string[] = [], removedVehicles: string[] = []) {
    // Update the project assignment
    const projectId = assignment.project_id;
    const updatedAssignment = {
      ...assignment,
      description: description ?? assignment.description,
      dates,
      start_date: dates[0].date,
      end_date: dates[dates.length - 1].date,
      include_weekends: includesWeekends ?? assignment.include_weekends,
      isUpdated: true,
    } as LocalProjectAssignment;
    const updatedProjectAssignments = { ...projectAssignments, [projectId]: projectAssignments[projectId].map((asgmnt) => asgmnt.id === updatedAssignment.id ? updatedAssignment : asgmnt) };

    // Determine which dates were added and removed
    const removedDates: AssignmentDate[] = assignment.dates.filter((ad: AssignmentDate) => !dates.some(nd => isSameDate(new Date(ad.date), new Date(nd.date))));
    const addedDates: AssignmentDate[] = dates.filter(nd => !assignment.dates.some((ad: AssignmentDate) => isSameDate(new Date(ad.date), new Date(nd.date))));

    // Update linked user assignments accordingly
    const updatedUserAssignments = { ...userAssignments };
    const linkedUserAssignments = Object.values(userAssignments).flat().filter(asgmnt => asgmnt.assignment_id === assignment.id && !asgmnt.isDeleted);

    // Start by updating all the currently linked user assignments
    // Remove any dates that are no longer part of the assignment, optionally add the new dates
    for (const userAssignment of linkedUserAssignments) {
      const updatedUserAssignment = {
        ...userAssignment,
        dates: userAssignment.dates.filter((ud: AssignmentDate) => !removedDates.some(rd => isSameDate(new Date(rd.date), new Date(ud.date)))).concat(addNewDates ? addedDates : []),
        description,
        isUpdated: true,
      } as LocalUserAssignment;
      const userId = userAssignment.user_id;
      updatedUserAssignments[userId] = updatedUserAssignments[userId].map((asgmnt) => asgmnt.id === updatedUserAssignment.id ? updatedUserAssignment : asgmnt);
    }

    // Then, add new user assignments or remove as necessary
    // If a new employee was selected, create user assignment for them
    for (const userId of addedEmployees) {
      const isForSelf = userId === userData?.id;
      const newAssignment = {
        id: crypto.randomUUID(),
        user_id: userId,
        assignment_id: assignment.id,
        project_id: assignment.project_id,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        seen: isForSelf,
        start: `${assignment.start_date}T07:00:00`,
        end: `${assignment.end_date}T17:00:00`,
        isCreated: true,
      } as LocalUserAssignment;
      updatedUserAssignments[userId] = [...updatedUserAssignments[userId] || [], newAssignment]
    }

    // If an employee was removed, delete their user assignment
    for (const userId of removedEmployees) {
      const existingAssignment = linkedUserAssignments.find(asgmnt => asgmnt.user_id === userId);
      if (existingAssignment) {
        updatedUserAssignments[userId] = updatedUserAssignments[userId].map((asgmnt) => asgmnt.id === existingAssignment.id ? { ...asgmnt, isDeleted: true } : asgmnt);
      }
    }

    // Update linked team assignments accordingly
    const updatedTeamAssignments = { ...teamAssignments };
    const linkedTeamAssignments = Object.values(teamAssignments).flat().filter(asgmnt => asgmnt.assignment_id === assignment.id && !asgmnt.isDeleted);

    // Start by updating all the currently linked team assignments
    // Remove any dates that are no longer part of the assignment, optionally add the new dates
    for (const teamAssignment of linkedTeamAssignments) {
      const updatedTeamAssignment = {
        ...teamAssignment,
        dates: teamAssignment.dates.filter((td: AssignmentDate) => !removedDates.some(rd => isSameDate(new Date(rd.date), new Date(td.date)))).concat(addNewDates ? addedDates : []),
        description,
        isUpdated: true,
      } as LocalTeamAssignment;
      const teamId = teamAssignment.team_id;
      updatedTeamAssignments[teamId] = updatedTeamAssignments[teamId].map((asgmnt) => asgmnt.id === updatedTeamAssignment.id ? updatedTeamAssignment : asgmnt);
    }

    // Then, add new team assignments or remove as necessary
    // If a new team was selected, create team assignment for it
    for (const teamId of addedTeams) {
      const newAssignment = {
        id: crypto.randomUUID(),
        team_id: teamId,
        assignment_id: assignment.id,
        project_id: assignment.project_id,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        start: `${assignment.start_date}T07:00:00`,
        end: `${assignment.end_date}T17:00:00`,
        isCreated: true,
      } as LocalTeamAssignment;
      updatedTeamAssignments[teamId] = [...updatedTeamAssignments[teamId] || [], newAssignment]
    }

    // If a team was removed, delete their team assignment
    for (const teamId of removedTeams) {
      const existingAssignment = linkedTeamAssignments.find(asgmnt => asgmnt.team_id === teamId);
      if (existingAssignment) {
        updatedTeamAssignments[teamId] = updatedTeamAssignments[teamId].map((asgmnt) => asgmnt.id === existingAssignment.id ? { ...asgmnt, isDeleted: true } : asgmnt);
      }
    }

    // Update linked vehicle assignments accordingly
    const updatedVehicleAssignments = { ...vehicleAssignments };
    const linkedVehicleAssignments = Object.values(vehicleAssignments).flat().filter(asgmnt => asgmnt.assignment_id === assignment.id && !asgmnt.isDeleted);

    // Start by updating all the currently linked vehicle assignments
    // Remove any dates that are no longer part of the assignment, optionally add the new dates
    for (const vehicleAssignment of linkedVehicleAssignments) {
      const updatedVehicleAssignment = {
        ...vehicleAssignment,
        dates: vehicleAssignment.dates.filter((vd: AssignmentDate) => !removedDates.some(rd => isSameDate(new Date(rd.date), new Date(vd.date)))).concat(addNewDates ? addedDates : []),
        description,
        isUpdated: true,
      } as LocalVehicleAssignment;
      const vehicleId = vehicleAssignment.vehicle_id;
      updatedVehicleAssignments[vehicleId] = updatedVehicleAssignments[vehicleId].map((asgmnt) => asgmnt.id === updatedVehicleAssignment.id ? updatedVehicleAssignment : asgmnt);
    }

    // Then, add new vehicle assignments or remove as necessary
    // If a new vehicle was selected, create vehicle assignment for it
    for (const vehicleId of addedVehicles) {
      const newAssignment = {
        id: crypto.randomUUID(),
        vehicle_id: vehicleId,
        assignment_id: assignment.id,
        project_id: assignment.project_id,
        company_id: userData?.company_id,
        branch_id: userData?.branch_id,
        dates,
        description,
        is_all_day: true,
        start: `${assignment.start_date}T07:00:00`,
        end: `${assignment.end_date}T17:00:00`,
        isCreated: true,
      } as LocalVehicleAssignment;
      updatedVehicleAssignments[vehicleId] = [...updatedVehicleAssignments[vehicleId] || [], newAssignment]
    }

    // If a vehicle was removed, delete their vehicle assignment
    for (const vehicleId of removedVehicles) {
      const existingAssignment = linkedVehicleAssignments.find(asgmnt => asgmnt.vehicle_id === vehicleId);
      if (existingAssignment) {
        updatedVehicleAssignments[vehicleId] = updatedVehicleAssignments[vehicleId].map((asgmnt) => asgmnt.id === existingAssignment.id ? { ...asgmnt, isDeleted: true } : asgmnt);
      }
    }

    // Process merging
    processMerge({ paState: updatedProjectAssignments, uaState: updatedUserAssignments, vaState: updatedVehicleAssignments, taState: updatedTeamAssignments });
  }

  function processMerge({ paState = projectAssignments, uaState = userAssignments, vaState = vehicleAssignments, taState = teamAssignments }: PlannerState) {
    // Process merging for project assignments
    // In addition, re-link user/vehicle/team assignments to the merged assignments as a direct mutation
    const postMergeProjectAssignments: {[projectId: string]: LocalProjectAssignment[]} = {};
    for (const projectId in paState) {
      const userAssignmentsForProject = Object.values(uaState).flat().filter(ua => ua.project_id === projectId && !ua.isDeleted);
      const vehicleAssignmentsForProject = Object.values(vaState).flat().filter(va => va.project_id === projectId && !va.isDeleted);
      const teamAssignmentsForProject = Object.values(taState).flat().filter(ta => ta.project_id === projectId && !ta.isDeleted);
      postMergeProjectAssignments[projectId] = mergeProjectAssignments(paState[projectId], userAssignmentsForProject, vehicleAssignmentsForProject, teamAssignmentsForProject);
    }

    // Process merging for user, vehicle, and team assignments
    // This will already account for the re-linking from the previous step as this is the same reference
    const postMergeUserAssignments: {[userId: string]: LocalUserAssignment[]} = {};
    for (const userId in uaState) {
      postMergeUserAssignments[userId] = mergeSubAssignments(uaState[userId]);
    }
    const postMergeVehicleAssignments: {[vehicleId: string]: LocalVehicleAssignment[]} = {};
    for (const vehicleId in vaState) {
      postMergeVehicleAssignments[vehicleId] = mergeSubAssignments(vaState[vehicleId]);
    }
    const postMergeTeamAssignments: {[teamId: string]: LocalTeamAssignment[]} = {};
    for (const teamId in taState) {
      postMergeTeamAssignments[teamId] = mergeSubAssignments(taState[teamId]);
    }

    // Update the state
    setProjectAssignments(postMergeProjectAssignments);
    setUserAssignments(postMergeUserAssignments);
    setVehicleAssignments(postMergeVehicleAssignments);
    setTeamAssignments(postMergeTeamAssignments);

    // Clear any existing timeout
    if (saveChangesTimerRef.current) {
      clearTimeout(saveChangesTimerRef.current);
    }

    // Set a new timeout to save changes after a delay
    const timeoutId = setTimeout(() => {
      void saveChanges({ paState: postMergeProjectAssignments, uaState: postMergeUserAssignments, vaState: postMergeVehicleAssignments, taState: postMergeTeamAssignments });
    }, 5000); // 5 seconds
    saveChangesTimerRef.current = timeoutId;
  }

  function mergeProjectAssignments(assignments: LocalProjectAssignment[], userAssignments: LocalUserAssignment[], vehicleAssignments: LocalVehicleAssignment[], teamAssignments: LocalTeamAssignment[]) {
    const mergedAssignments: LocalProjectAssignment[] = [];
    const sorted = assignments.filter(a => a.dates.length).sort((a, b) => new Date(a.dates[0].date).getTime() - new Date(b.dates[0].date).getTime());
    let current = sorted[0];

    for (let i = 1; i < sorted.length; i++) {
      const next = sorted[i];

      if (canMerge(current, next)) {
        // absorb next into current; next becomes deletable
        const combinedDates = sortDatesArray([...current.dates, ...next.dates]);
        current = {
          ...current,
          start_date: combinedDates[0].date, // update start date to the first date in the combined dates
          end_date: combinedDates[combinedDates.length - 1].date, // update end date to the last date in the combined dates
          include_weekends: current.include_weekends && next.include_weekends ? true : false,
          dates: combinedDates,
          description: `${current.description}\n${next.description}`,
          isUpdated: true,
        };
        next.isDeleted = true; // mark next as deleted
        // reassign user assignments linked to 'next' to 'current'
        const linkedUserAssignments = userAssignments.filter(ua => ua.assignment_id === next.id);
        for (const ua of linkedUserAssignments) {
          ua.assignment_id = current.id; // (Direct mutation to avoid complexity; safe in this context)
          ua.isUpdated = true;
        }
        // reassign vehicle assignments linked to 'next' to 'current'
        const linkedVehicleAssignments = vehicleAssignments.filter(va => va.assignment_id === next.id);
        for (const va of linkedVehicleAssignments) {
          va.assignment_id = current.id; // (Direct mutation to avoid complexity; safe in this context)
          va.isUpdated = true;
        }
        // reassign team assignments linked to 'next' to 'current'
        const linkedTeamAssignments = teamAssignments.filter(ta => ta.assignment_id === next.id);
        for (const ta of linkedTeamAssignments) {
          ta.assignment_id = current.id; // (Direct mutation to avoid complexity; safe in this context)
          ta.isUpdated = true;
        }
      } else {
        // finalize current
        mergedAssignments.push(current);

        // start a new run
        current = next;
      }
    }

    // finalize last
    mergedAssignments.push(current);

    // reconstruct assignments array
    return assignments.map(a => {
      const merged = mergedAssignments.find(ma => ma.id === a.id);
      return merged ? merged : a;
    })
  }

  function mergeSubAssignments<T extends LocalUserAssignment | LocalVehicleAssignment | LocalTeamAssignment>(userAssignments: T[]) {
    // 1) group by project_id
    const groups = new Map<string, T[]>();
    for (const a of userAssignments) {
      if (a.dates.length === 0) continue;
      const key = a.project_id;
      const arr = groups.get(key) ?? [];
      arr.push(a);
      groups.set(key, arr);
    }

    const mergedAssignments: T[] = [];

    // 2) merge each group independently
    for (const group of groups.values()) {
      const sorted = group.sort((a, b) => new Date(a.dates[0].date).getTime() - new Date(b.dates[0].date).getTime());

      let current = sorted[0];

      for (let i = 1; i < sorted.length; i++) {
        const next = sorted[i];

        if (canMerge(current, next)) {
          // absorb next into current; next becomes deletable
          const combinedDates = sortDatesArray([...current.dates, ...next.dates]);
          current = {
            ...current, 
            dates: combinedDates,
            start: `${combinedDates[0].date}${current.start.slice(10)}`,
            end: `${combinedDates[combinedDates.length - 1].date}${current.end.slice(10)}`,
            description: `${current.description}\n${next.description}`,
            isUpdated: true,
          };
          next.isDeleted = true; // mark next as deleted
        } else {
          // finalize current
          mergedAssignments.push(current);

          // start a new run
          current = next;
        }
      }

      // finalize last
      mergedAssignments.push(current);
    }

    // 3) reconstruct assignments array
    return userAssignments.map(a => {
      const merged = mergedAssignments.find(ma => ma.id === a.id);
      return merged ? merged : a;
    });
  }

  function canMerge<T extends LocalProjectAssignment | LocalUserAssignment | LocalVehicleAssignment | LocalTeamAssignment>(a: T, b: T) {
    if (a.isDeleted || b.isDeleted) return false;
    const aStart = new Date(a.dates[0].date).getTime();
    const aEnd = new Date(a.dates[a.dates.length - 1].date).getTime();
    const bStart = new Date(b.dates[0].date).getTime();
    const bEnd = new Date(b.dates[b.dates.length - 1].date).getTime();
    const DAY_MS = 24 * 60 * 60 * 1000;

    // adjacency allowed: aEnd + 1 day >= bStart
    return aEnd + DAY_MS >= bStart && bEnd + DAY_MS >= aStart;
  }

  async function saveChanges({ paState = projectAssignments, uaState = userAssignments, vaState = vehicleAssignments, taState = teamAssignments }: PlannerState) {
    console.log("State was updated. Looking for changes to save...");
    let changesToSave = false;

    try {
      const updatedProjectAssignments = { ...paState };
      for (const projectId in updatedProjectAssignments) {
        const removedIds: string[] = [];
        for (const assignment of updatedProjectAssignments[projectId]) {
          // If the assignment has been created and then deleted, skip it
          if (assignment.isCreated && assignment.isDeleted) {
            continue;
          }
          // If the assignment has been created and not deleted, create it in the backend
          else if (assignment.isCreated && !assignment.isDeleted) {
            await assignmentService.createProjectAssignment(userData!.company_id, stripLocalSyncFlags(assignment));
            assignment.isCreated = false;
            changesToSave = true;
          }
          // If the assignment has been updated and not created or deleted, update it in the backend
          else if (!assignment.isCreated && assignment.isUpdated && !assignment.isDeleted) {
            await assignmentService.updateProjectAssignment(userData!.company_id, assignment.id, stripLocalSyncFlags(assignment));
            assignment.isUpdated = false;
            changesToSave = true;
          }
          // If the assignment has been deleted (and not created), delete it in the backend
          else if (assignment.isDeleted && !assignment.isCreated) {
            await assignmentService.deleteProjectAssignment(userData!.company_id, assignment.id);
            removedIds.push(assignment.id);
            changesToSave = true;
          }
        }
        // Remove deleted assignments from local state
        updatedProjectAssignments[projectId] = updatedProjectAssignments[projectId].filter(assignment => !removedIds.includes(assignment.id));
      }

      const updatedUserAssignments = { ...uaState };
      for (const userId in updatedUserAssignments) {
        const removedIds: string[] = [];
        for (const assignment of updatedUserAssignments[userId]) {
          // If the assignment has been created and then deleted, skip it
          if (assignment.isCreated && assignment.isDeleted) {
            continue;
          }
          // If the assignment has been created and not deleted, create it in the backend
          else if (assignment.isCreated && !assignment.isDeleted) {
            await assignmentService.createUserAssignment(userData!.company_id, stripLocalSyncFlags(assignment));
            assignment.isCreated = false;
            changesToSave = true;
          }
          // If the assignment has been updated and not created or deleted, update it in the backend
          else if (!assignment.isCreated && assignment.isUpdated && !assignment.isDeleted) {
            await assignmentService.updateUserAssignment(userData!.company_id, assignment.id, stripLocalSyncFlags(assignment));
            assignment.isUpdated = false;
            changesToSave = true;
          }
          // If the assignment has been deleted (and not created), delete it in the backend
          else if (assignment.isDeleted && !assignment.isCreated) {
            await assignmentService.deleteUserAssignment(userData!.company_id, assignment.id);
            removedIds.push(assignment.id);
            changesToSave = true;
          }
        }
        // Remove deleted assignments from local state
        updatedUserAssignments[userId] = updatedUserAssignments[userId].filter(assignment => !removedIds.includes(assignment.id));
      }

      const updatedVehicleAssignments = { ...vaState };
      for (const vehicleId in updatedVehicleAssignments) {
        const removedIds: string[] = [];
        for (const assignment of updatedVehicleAssignments[vehicleId]) {
          // If the assignment has been created and then deleted, skip it
          if (assignment.isCreated && assignment.isDeleted) {
            continue;
          }
          // If the assignment has been created and not deleted, create it in the backend
          else if (assignment.isCreated && !assignment.isDeleted) {
            await assignmentService.createVehicleAssignment(userData!.company_id, stripLocalSyncFlags(assignment));
            assignment.isCreated = false;
            changesToSave = true;
          }
          // If the assignment has been updated and not created or deleted, update it in the backend
          else if (!assignment.isCreated && assignment.isUpdated && !assignment.isDeleted) {
            await assignmentService.updateVehicleAssignment(userData!.company_id, assignment.id, stripLocalSyncFlags(assignment));
            assignment.isUpdated = false;
            changesToSave = true;
          }
          // If the assignment has been deleted (and not created), delete it in the backend
          else if (assignment.isDeleted && !assignment.isCreated) {
            await assignmentService.deleteVehicleAssignment(userData!.company_id, assignment.id);
            removedIds.push(assignment.id);
            changesToSave = true;
          }
        }
        // Remove deleted assignments from local state
        updatedVehicleAssignments[vehicleId] = updatedVehicleAssignments[vehicleId].filter(assignment => !removedIds.includes(assignment.id));
      }

      const updatedTeamAssignments = { ...taState };
      for (const teamId in updatedTeamAssignments) {
        const removedIds: string[] = [];
        for (const assignment of updatedTeamAssignments[teamId]) {
          // If the assignment has been created and then deleted, skip it
          if (assignment.isCreated && assignment.isDeleted) {
            continue;
          }
          // If the assignment has been created and not deleted, create it in the backend
          else if (assignment.isCreated && !assignment.isDeleted) {
            await assignmentService.createTeamAssignment(userData!.company_id, stripLocalSyncFlags(assignment));
            assignment.isCreated = false;
            changesToSave = true;
          }
          // If the assignment has been updated and not created or deleted, update it in the backend
          else if (!assignment.isCreated && assignment.isUpdated && !assignment.isDeleted) {
            await assignmentService.updateTeamAssignment(userData!.company_id, assignment.id, stripLocalSyncFlags(assignment));
            assignment.isUpdated = false;
            changesToSave = true;
          }
          // If the assignment has been deleted (and not created), delete it in the backend
          else if (assignment.isDeleted && !assignment.isCreated) {
            await assignmentService.deleteTeamAssignment(userData!.company_id, assignment.id);
            removedIds.push(assignment.id);
            changesToSave = true;
          }
        }
        // Remove deleted assignments from local state
        updatedTeamAssignments[teamId] = updatedTeamAssignments[teamId].filter(assignment => !removedIds.includes(assignment.id));
      }

      // Finally, update the local state
      if (changesToSave) {
        console.log("Successfully saved changes to the backend.");
        setProjectAssignments(updatedProjectAssignments);
        setUserAssignments(updatedUserAssignments);
        setVehicleAssignments(updatedVehicleAssignments);
        setTeamAssignments(updatedTeamAssignments);
      }
    } catch (error) {
      console.error("Error saving updates:", error);
    }
  }
  
  return { getProjectAssignment, createUserAssignment, createVehicleAssignment, createTeamAssignment, createProjectAssignment, editUserAssignment, editVehicleAssignment, editTeamAssignment, editProjectAssignment, saveChanges };
}