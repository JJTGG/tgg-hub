import type { ReactNode } from "react";
import { AdminConsoleLayout } from "@/src/components/admin-console-layout";

export default function ProtectedAdminLayout({ children }: { readonly children: ReactNode }) {
  return <AdminConsoleLayout>{children}</AdminConsoleLayout>;
}
