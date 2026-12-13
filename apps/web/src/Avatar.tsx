/** The default avatar for a person with no profile photo (6.2, 8.2); photos arrive with UOW-18. */
/** `decorative` hides it from screen readers, for places where the name next to it says it all. */
export function Avatar({ gender, size = "h-12 w-12", decorative = false }: { gender: string; size?: string; decorative?: boolean }) {
  const female = gender === "FEMALE";
  return (
    <svg
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "Avatar" })}
      viewBox="0 0 40 40"
      className={`${size} shrink-0 rounded-full ${female ? "bg-female-soft" : "bg-male-soft"}`}
    >
      <circle cx="20" cy="15" r="7" className={female ? "fill-female" : "fill-male"} />
      <path d="M6 37c2-8 8-11 14-11s12 3 14 11z" className={female ? "fill-female" : "fill-male"} />
    </svg>
  );
}
