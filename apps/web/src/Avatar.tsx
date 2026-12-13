/**
 * The picture shown for a person (6.2, 8.2, 8.4): their profile photo when one is marked
 * (1.7.2), and otherwise the default avatar for their gender (1.7.3). The Male and Female
 * avatars differ in colour and shape, so they can be told apart at a glance.
 *
 * `decorative` hides it from screen readers, for places where the name next to it says it all.
 */
export function Avatar({
  gender,
  size = "h-12 w-12",
  decorative = false,
  profilePhotoId = null,
}: {
  gender: string;
  size?: string;
  decorative?: boolean;
  profilePhotoId?: string | null;
}) {
  const female = gender === "FEMALE";
  if (profilePhotoId) {
    return (
      <img
        src={`/api/photos/${profilePhotoId}`}
        {...(decorative ? { alt: "", "aria-hidden": true } : { alt: "Profile photo" })}
        data-testid="profile-photo"
        data-photo-id={profilePhotoId}
        className={`${size} shrink-0 rounded-full border border-line object-cover`}
      />
    );
  }
  return (
    <svg
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": female ? "Female avatar" : "Male avatar" })}
      data-testid="avatar"
      data-gender={gender}
      viewBox="0 0 40 40"
      className={`${size} shrink-0 rounded-full ${female ? "bg-female-soft" : "bg-male-soft"}`}
    >
      <circle cx="20" cy="15" r="7" className={female ? "fill-female" : "fill-male"} />
      {female ? (
        <path d="M20 26c-7 0-12 5-13 11h26c-1-6-6-11-13-11z" className="fill-female" />
      ) : (
        <path d="M6 37c2-8 8-11 14-11s12 3 14 11z" className="fill-male" />
      )}
    </svg>
  );
}
