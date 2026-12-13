/** The default avatar for a person with no profile photo (6.2, 8.2); photos arrive with UOW-18. */
export function Avatar({ gender, size = "h-12 w-12" }: { gender: string; size?: string }) {
  const fill = gender === "FEMALE" ? "fill-rose-300" : "fill-sky-300";
  return (
    <svg role="img" aria-label="Avatar" viewBox="0 0 40 40" className={`${size} shrink-0 rounded-full bg-gray-200`}>
      <circle cx="20" cy="15" r="7" className={fill} />
      <path d="M6 36c2-8 8-11 14-11s12 3 14 11" className={fill} />
    </svg>
  );
}
