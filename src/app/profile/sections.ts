export const preferenceLinks = [["language", "translate"], ["sounds", "bell-1"]] as const;
export const accountLinks = [["security", "shield-check"], ["invite", "users-three"]] as const;

export const settingsSections = [...preferenceLinks, ...accountLinks].map(([key]) => key);
export const profileSections = [
  "account", "address", "payment", "favorites", "offers", "settings", "help", ...settingsSections, "logout",
] as const;
