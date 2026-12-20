import { apiFetch } from "./client";
import type { CreateOrderRequest, Order, UpdateSlotRequest } from "@/lib/types";

export function createOrder(body: CreateOrderRequest): Promise<Order> {
  return apiFetch<Order>("/orders", { method: "POST", body });
}

export function getMyOrders(): Promise<Order[]> {
  return apiFetch<Order[]>("/orders");
}

export function getOrder(id: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}`);
}

export function editSlot(
  orderId: string,
  slotId: string,
  body: UpdateSlotRequest,
): Promise<Order> {
  return apiFetch<Order>(`/orders/${orderId}/slots/${slotId}`, { method: "PATCH", body });
}

export function cancelOrder(id: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/cancel`, { method: "PATCH" });
}

export function payOrder(id: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/pay`, { method: "POST" });
}
