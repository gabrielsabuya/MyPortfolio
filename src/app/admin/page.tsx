import type { Metadata } from "next";
import { AdminStudio } from "@/components/admin/AdminStudio";
import {
  getProfile,
  getStorageStatus,
  listAllWishesAdmin,
  listCertificates,
  listProjects,
} from "@/lib/repository";
import {
  getConfiguredAdminEmail,
  isAdminAuthenticated,
  isUsingDefaultDevPasscode,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Studio — Editorial Portfolio",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return (
      <AdminStudio
        initialAuthenticated={false}
        initialUsingDefaultDevPasscode={isUsingDefaultDevPasscode()}
        initialData={null}
      />
    );
  }

  const [profile, projects, certificates, wishes] = await Promise.all([
    getProfile(),
    listProjects(),
    listCertificates(),
    listAllWishesAdmin(),
  ]);

  return (
    <AdminStudio
      initialAuthenticated={true}
      initialUsingDefaultDevPasscode={isUsingDefaultDevPasscode()}
      initialData={{
        adminEmail: getConfiguredAdminEmail(),
        profile,
        projects,
        certificates,
        wishes,
        storage: getStorageStatus(),
      }}
    />
  );
}
