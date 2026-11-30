// Mirrors backend/Models/Participant.cs (camelCase JSON).
export interface Participant {
  userId: number;
  fullName: string;
  email: string;
  registeredAt: string;
  status: string;
}
