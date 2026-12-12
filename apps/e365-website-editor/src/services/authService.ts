import {
  type IPublicClientApplication,
  type AuthenticationResult,
  InteractionRequiredAuthError,
  PublicClientApplication,
} from "@azure/msal-browser";

import { entraConfig } from "../config/storage";

let msalInstance: IPublicClientApplication | null = null;

function getInstance(): IPublicClientApplication {
  if (!msalInstance) {
    msalInstance = new PublicClientApplication({
      auth: {
        clientId: entraConfig.clientId,
        authority: `https://login.microsoftonline.com/${entraConfig.tenantId}`,
        ...(entraConfig.redirectUri
          ? { redirectUri: entraConfig.redirectUri }
          : {}),
      },
      cache: {
        cacheLocation: "sessionStorage",
      },
    });
  }

  return msalInstance;
}

async function acquireToken(): Promise<AuthenticationResult> {
  const instance = getInstance();
  const scopes = [`${entraConfig.clientId}/.default`];

  await instance.initialize();

  const accounts = instance.getAllAccounts();

  if (accounts.length === 0) {
    return instance.loginPopup({ scopes });
  }

  try {
    // MSAL serves the cached token here until it is near expiry.
    return await instance.acquireTokenSilent({
      scopes,
      account: accounts[0]!,
    });
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      return instance.loginPopup({ scopes });
    }
    throw error;
  }
}

/**
 * Returns the Authorization header for worker requests,
 * signing the user in with a popup when needed.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  if (entraConfig.clientId === "") {
    // Auth not configured (worker would run AUTH_MODE=none) - fail fast.
    throw new Error(
      "Entra auth is not configured: set VITE_ENTRA_CLIENT_ID and VITE_ENTRA_TENANT_ID"
    );
  }

  try {
    const result = await acquireToken();
    return { Authorization: `Bearer ${result.accessToken}` };
  } catch (error) {
    throw new Error(
      `Unable to sign in to Microsoft Entra ID: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
