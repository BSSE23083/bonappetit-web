import { redirect } from "next/navigation";

/** Orders now go straight to WhatsApp, so the panel opens on the menu. */
export default function AdminHome() {
  redirect("/admin/products");
}
