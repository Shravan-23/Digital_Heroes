/**
 * Ensure Supabase verify / magic links return to our app callback,
 * not an outdated Site URL that drops users on the wrong page.
 */
export function withAuthRedirect(actionLink: string, redirectTo: string) {
  try {
    const url = new URL(actionLink);
    url.searchParams.set("redirect_to", redirectTo);
    return url.toString();
  } catch {
    return actionLink;
  }
}
