import { SITE_ORIGIN } from "./siteConfig";

const apiConfig = {
    baseUrl: import.meta.env.VITE_API_URL || SITE_ORIGIN,
};

export default apiConfig;
