import 'server-only'
import { cookies } from 'next/headers'

export const PREVIEW_COOKIE = 'aamy-preview'

/** The cookie only requests preview; getPage still requires a signed-in admin before reading drafts. */
export async function isPreviewRequested() {
  return (await cookies()).get(PREVIEW_COOKIE)?.value === '1'
}
