import type { Assignment, UserAssignment, TeamAssignment, VehicleAssignment } from "../../utils/mock";

export type AssignmentDate = { date: string, selected: boolean };

export type LocalAssignment = Assignment & {
  isCreated?: boolean;
  isUpdated?: boolean;
  isDeleted?: boolean;
}

export type LocalUserAssignment = UserAssignment & {
  isCreated?: boolean;
  isUpdated?: boolean;
  isDeleted?: boolean;
}

export type LocalTeamAssignment = TeamAssignment & {
  isCreated?: boolean;
  isUpdated?: boolean;
  isDeleted?: boolean;
}

export type LocalVehicleAssignment = VehicleAssignment & {
  isCreated?: boolean;
  isUpdated?: boolean;
  isDeleted?: boolean;
}

export type PlannerState = {
  paState?: {[projectId: string]: LocalAssignment[]};
  taState?: {[teamId: string]: LocalTeamAssignment[]};
  uaState?: {[userId: string]: LocalUserAssignment[]};
  vaState?: {[vehicleId: string]: LocalVehicleAssignment[]};
}