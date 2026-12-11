// The one place to change the booking calendar link.
export const BOOKING_URL = "https://tidycal.com/1we0vqj/30-minute-meeting";

// Link for showing the calendar inside a page. `embed=1` is TidyCal's own
// embed mode; `name` and `email` pre-fill the visitor's details.
export function bookingEmbedUrl({ name = "", email = "" } = {}) {
  let url = `${BOOKING_URL}?embed=1`;
  if (name.trim()) url += `&name=${encodeURIComponent(name.trim())}`;
  if (email.trim()) url += `&email=${encodeURIComponent(email.trim())}`;
  return url;
}
