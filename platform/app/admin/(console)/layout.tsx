import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AdminConsoleLayout } from "@/src/components/admin-console-layout";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedAdminLayout({ children }: { readonly children: ReactNode }) {
  return <AdminConsoleLayout>{children}</AdminConsoleLayout>;
}
