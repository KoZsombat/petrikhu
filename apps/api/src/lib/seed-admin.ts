export const ADMIN_ACCOUNT_SETTING_KEY = "admin_account_id";

export const adminResetSettingKey = (email: string): string =>
  `admin_password_reset:${email.toLowerCase()}`;

export const shouldResetAdminPassword = (
  enabled: boolean,
  marker: string | null,
): boolean => enabled && marker !== "done";
