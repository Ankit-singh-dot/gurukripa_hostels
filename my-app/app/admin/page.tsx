import { redirect } from "next/navigation";

/** /admin → the enquiries inbox (login is enforced by proxy.ts). */
export default function AdminIndex() {
  redirect("/admin/leads");
}
