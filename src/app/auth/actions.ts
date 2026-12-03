export async function needsPassword() { return false; }
export async function saveContactPhone(_phone: string) { return { error: null }; }
export async function verifyRecoveryCode(_email: string, code: string) { return { error: code === "12345" ? null : "Use the demo code 12345." }; }
export async function resetVerifiedPassword(_password: string) { return { error: null }; }
