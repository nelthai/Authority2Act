export interface Product {
  id: string;
  name: string;
}

export interface Question {
  id: string;
  category: string;
  order: number;
  text: string;
  products: string[];
  help_text: string;
}

export interface ATAResponseData {
  id: string;
  question_id: string;
  answer: "yes" | "no" | "conditional" | "not_applicable";
  notification: "consult" | "inform" | "neither" | null;
  applicable_products: string[];
  notes: string | null;
  updated_at: string;
}

export interface ATASummary {
  id: string;
  token: string;
  version: number;
  status: "draft" | "complete" | "exported";
  selected_products: string[];
  created_at: string;
  updated_at: string;
}

export interface ATADetail extends ATASummary {
  customer_id: string;
  customer_name: string;
  customer_short_code: string | null;
  responses: ATAResponseData[];
}

export interface CustomerSummary {
  id: string;
  name: string;
  short_code: string | null;
  contact: string | null;
  email: string | null;
  created_at: string;
  ata_count: number;
  latest_status: string | null;
}

export interface CustomerDetail {
  id: string;
  name: string;
  short_code: string | null;
  contact: string | null;
  email: string | null;
  created_at: string;
  atas: ATASummary[];
}
