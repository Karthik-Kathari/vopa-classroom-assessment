// API types
export type StudentStatus = "PENDING" | "NIPUN" | "NON_NIPUN" | "ABSENT";
export type FilterType = "ALL" | "PENDING" | "COMPLETED";

export interface Student {
  id: string;
  name: string;
  status: StudentStatus;
}

export interface ResultRequest {
  result: "NIPUN" | "NON_NIPUN" | "ABSENT";
}
