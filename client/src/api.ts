import axios from "axios";
import type {
  Product,
  Question,
  CustomerSummary,
  CustomerDetail,
  ATADetail,
} from "./types";

const api = axios.create({ baseURL: "/api" });

// Products & Questions
export const getProducts = () => api.get<Product[]>("/products").then((r) => r.data);

export const getQuestions = (products?: string[]) =>
  api
    .get<Question[]>("/questions", {
      params: products ? { products: products.join(",") } : {},
    })
    .then((r) => r.data);

// Customers
export const listCustomers = () =>
  api.get<CustomerSummary[]>("/customers").then((r) => r.data);

export const getCustomer = (id: string) =>
  api.get<CustomerDetail>(`/customers/${id}`).then((r) => r.data);

export const createCustomer = (data: {
  name: string;
  short_code?: string;
  contact?: string;
  email?: string;
}) => api.post("/customers", data).then((r) => r.data);

export const updateCustomer = (
  id: string,
  data: {
    name?: string;
    short_code?: string;
    contact?: string;
    email?: string;
  }
) => api.put(`/customers/${id}`, data).then((r) => r.data);

export const deleteCustomer = (id: string) =>
  api.delete(`/customers/${id}`).then((r) => r.data);

// ATA Documents
export const createATA = (customer_id: string, selected_products: string[]) =>
  api.post("/ata", { customer_id, selected_products }).then((r) => r.data);

export const getATA = (id: string) =>
  api.get<ATADetail>(`/ata/${id}`).then((r) => r.data);

export const getATAByToken = (token: string) =>
  api.get<ATADetail>(`/ata/token/${token}`).then((r) => r.data);

export const updateATAProducts = (id: string, selected_products: string[]) =>
  api.patch(`/ata/${id}/products`, { selected_products }).then((r) => r.data);

export const updateATAStatus = (id: string, status: string) =>
  api.patch(`/ata/${id}/status`, { status }).then((r) => r.data);

export const updateResponse = (
  ata_id: string,
  question_id: string,
  data: {
    answer: string;
    notification?: string | null;
    applicable_products?: string[];
    notes?: string | null;
  }
) => api.put(`/ata/${ata_id}/responses/${question_id}`, data).then((r) => r.data);

export const bulkUpdateResponses = (
  ata_id: string,
  responses: Array<{
    question_id: string;
    answer: string;
    notification?: string | null;
    applicable_products?: string[];
    notes?: string | null;
  }>
) => api.put(`/ata/${ata_id}/responses`, { responses }).then((r) => r.data);

export const exportATA = (ata_id: string) =>
  api
    .get(`/ata/${ata_id}/export`, { responseType: "blob" })
    .then((r) => r.data);
