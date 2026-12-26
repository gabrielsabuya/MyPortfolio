import { NextRequest } from "next/server";
import { getStorageStatus } from "@/lib/repository";
import {
  getConfiguredAdminEmail,
  isAdminRequest,
  isUsingDefaultDevPasscode,
  jsonNoStore,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const authenticated = isAdminRequest(request);
  if (!authenticated) {
    return jsonNoStore({
      authenticated: false,
      usingDefaultDevPasscode: isUsingDefaultDevPasscode(),
    });
  }

  return jsonNoStore({
    authenticated: true,
    adminEmail: getConfiguredAdminEmail(),
    storage: getStorageStatus(),
  });
}
