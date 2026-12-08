/** Every query value is a plain string (see parseSearch in router.tsx). */
export type SearchParams = Record<string, string | undefined>

/** Routes that render without a session (links sent by email, sign-up). */
export const publicPaths = [
  '/accept-invitation',
  '/register',
  '/confirm',
  '/confirm/resend',
  '/recover',
  '/recover/end',
  '/join-project',
]

export function validateSearch(search: Record<string, unknown>): SearchParams {
  return Object.fromEntries(
    Object.entries(search).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : [],
    ),
  )
}
