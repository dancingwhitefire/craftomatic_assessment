import type { AssignmentDate } from "../craftomatic/assignment/types";

export const userData = {
  id: "1",
  company_id: "1",
  branch_id: "1",
}

export type ProjectAssignment = {
  id: string;
  start_date: string;
  end_date: string;
  project_id: string;
  description: string;
  include_weekends: boolean;
  company_id?: string;
  branch_id?: string;
  dates: AssignmentDate[];
}

export type UserAssignment = {
  id: string;
  start: string;
  end: string;
  user_id: string;
  assignment_id: string;
  description: string;
  is_all_day: boolean;
  project_id: string;
  company_id?: string;
  branch_id?: string;
  seen?: boolean;
  dates: AssignmentDate[];
}

export type TeamAssignment = {
  id: string;
  start: string;
  end: string;
  team_id: string;
  assignment_id: string;
  description: string;
  is_all_day: boolean;
  project_id: string;
  company_id?: string;
  branch_id?: string;
  dates: AssignmentDate[];
}

export type VehicleAssignment = {
  id: string;
  start: string;
  end: string;
  vehicle_id: string;
  assignment_id: string;
  description: string;
  is_all_day: boolean;
  project_id: string;
  company_id?: string;
  branch_id?: string;
  dates: AssignmentDate[];
}

export type TimeOff = {
  id: string;
  status_id: number;
  start_date: string;
  end_date: string;
}

export type BranchTimeOff = {
  id: string;
  date: string;
}

export type User = {
  id: string;
  timeOffsByUserId: {
    nodes: TimeOff[];
  };
  branch_id: string;
}

export type Project = {
  id: string;
  status_id: number;
  project_number: string | null;
}

export type CompanyBranch = {
  id: string;
  branchTimeOffsByBranchId: {
    nodes: BranchTimeOff[];
  };
}

export type Department = {
  id: string;
}

export type ProjectCategory = {
  id: string;
}

export type UserCategory = {
  id: string;
}

export type Team = {
  id: string;
}

export type Vehicle = {
  id: string;
}