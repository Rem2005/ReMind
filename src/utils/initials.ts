// src/utils/initials.ts
export function getInitials(nameOrEmail?: string | null, fallback = 'U'): string {
  if (!nameOrEmail || !nameOrEmail.trim()) return fallback;
  const cleaned = nameOrEmail.trim();
  if (cleaned.includes('@')) {
    return cleaned.slice(0, 2).toUpperCase();
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
