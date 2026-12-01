// vsourcesFintech-frontend\src\services\contentApi.ts
import axios from "axios";

const configuredCrmApiUrl = import.meta.env.VITE_CRM_API?.trim().replace(/\/+$/, "");
const crmApiUrlIsLocal =
  configuredCrmApiUrl && /localhost|127(?:\.\d+){3}|\[::1\]/i.test(configuredCrmApiUrl);
export const crmApiBaseUrl =
  import.meta.env.PROD && crmApiUrlIsLocal
    ? "/api"
    : configuredCrmApiUrl || "/api";

export const contentApi = axios.create({
  baseURL: crmApiBaseUrl,
});

export function contentImageUrl(image: string) {
  if (/^(https?:|data:|blob:)/i.test(image)) {
    return image;
  }

  const apiOrigin = new URL(crmApiBaseUrl, window.location.origin).origin;
  return new URL(image, apiOrigin).toString();
}
