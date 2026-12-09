export type Role = "USER" | "TENANT";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  isVerified: boolean;
};
