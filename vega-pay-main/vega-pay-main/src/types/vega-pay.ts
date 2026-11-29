export interface SecurityQuestion {
  q: string;
  a: string;
}

export interface VegaUser {
  id: number;
  name: string;
  username: string;
  password: string;
  balance: number;
  vegaNotes: Record<number, number>;
  vegaId: string;
  vegaIdActive: boolean;
  vegaPin: string | null;
  securityQuestions: SecurityQuestion[] | null;
}

export interface Transaction {
  id?: number;
  user_id: number;
  type: "credit" | "debit";
  description: string;
  amount: number;
  created_at?: string;
}
