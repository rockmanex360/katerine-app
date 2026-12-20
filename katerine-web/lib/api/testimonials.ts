import { apiFetch } from "./client";
import type { Testimonial } from "@/lib/types";

export function getTestimonials(): Promise<Testimonial[]> {
  return apiFetch<Testimonial[]>("/testimonials", { anonymous: true });
}
