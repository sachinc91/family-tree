// User-visible strings, exactly as written in Vision Doc §4 (1.10: wording may be
// restyled by a later design spec but not changed without updating the Vision Doc).
export const MESSAGES = {
  wrongCredentials: "Username or password is incorrect.", // 9.2.1
  tooManyAttempts: "Too many attempts. Try again in 15 minutes.", // 9.2.6
} as const;

/** Person-record messages, exactly as in §4 (1.1.1, 1.1.4, 1.5.3). The 1.1.3 length
 * messages are built from the field name and limit in person.ts. */
export const PERSON_MESSAGES = {
  noName: "Enter a full name.",
  noGender: "Choose a gender.",
  contactFormat: "Enter a contact number using digits, spaces and + - ( ) only.",
  mapLinkFormat: "Enter a valid web link starting with http:// or https://.",
  ownAncestor: (fullName: string) => `This would make ${fullName} their own ancestor.`, // 2.7.1
  fatherMale: "A father must be Male.", // 2.7.4
  motherFemale: "A mother must be Female.", // 2.7.4
  parentBornBefore: "A parent must be born before their child.", // 2.8
  parentEarlierYear: "A parent must be born in an earlier year than their child when only the year is known.", // 2.9.4.2
  /** UNCONFIRMED (not in the Vision Doc): a picked person who no longer exists. */
  personGone: "That person no longer exists. Pick someone else.",
} as const;
