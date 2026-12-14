// User-visible strings, exactly as written in Vision Doc §4 (1.10: wording may be
// restyled by a later design spec but not changed without updating the Vision Doc).
export const MESSAGES = {
  wrongCredentials: "Username or password is incorrect.", // 9.2.1
  tooManyAttempts: "Too many attempts. Try again in 15 minutes.", // 9.2.6
} as const;

/** Person-record messages, exactly as in §4 (1.1.1, 1.1.4, 1.5.3). The 1.1.3 length
 * messages are built from the field name and limit in person.ts. */
export const PERSON_MESSAGES = {
  noFirstName: "Enter a first name.",
  noLastName: "Enter a last name.",
  noGender: "Choose a gender.",
  contactFormat: "Enter a contact number using digits, spaces and + - ( ) only.",
  mapLinkFormat: "Enter a valid web link starting with http:// or https://.",
  ownAncestor: (fullName: string) => `This would make ${fullName} their own ancestor.`, // 2.7.1
  fatherMale: "A father must be Male.", // 2.7.4
  motherFemale: "A mother must be Female.", // 2.7.4
  parentBornBefore: "A parent must be born before their child.", // 2.8
  parentEarlierYear: "A parent must be born in an earlier year than their child when only the year is known.", // 2.9.4.2
  spouseOfOwn: (fullName: string, relative: "parent" | "child" | "sibling") =>
    `${fullName} can't be the spouse of their own ${relative}.`, // 2.7.3
  spouseAlsoParent: (spouse: string, person: string, role: "father" | "mother") =>
    `${spouse} is already ${person}'s spouse and can't also be their ${role}.`, // 2.7.3
  ownSpouse: (fullName: string) => `${fullName} can't be their own spouse.`, // 2.7.5
  alreadySpouse: (fullName: string, other: string) => `${fullName} is already ${other}'s spouse.`, // 2.7.6
  marriageWithinLifetimes: "Marriage date must be within both spouses' lifetimes.", // 2.9.2
  futureDate: (which: "Birth" | "Death" | "Marriage") => `${which} date can't be in the future.`, // 2.9.3
  deathBeforeBirth: "Death date can't be before the birth date.", // 2.9.1
  sameYearBirthDeath: "Birth and death can't be in the same year when only the year is known.", // 2.9.4.1
  /** UNCONFIRMED (not in the Vision Doc): a spouse sent without a status. */
  spouseStatusMissing: "Choose a status for each spouse.",
  /** UNCONFIRMED (not in the Vision Doc): a picked person who no longer exists. */
  personGone: "That person no longer exists. Pick someone else.",
} as const;

/** Photo messages, exactly as in §4 (1.7.4, 1.7.6, 1.7.7). */
export const PHOTO_MESSAGES = {
  tooLarge: (fileName: string) => `${fileName} is larger than 10 MB.`, // 1.7.4
  wrongFormat: (fileName: string) => `${fileName} isn't a JPG, PNG or HEIC image.`, // 1.7.4
  tooManyPhotos: "A person can have up to 20 photos.", // 1.7.4
  storageFull: "Photo storage is full. Delete some photos to add more.", // 1.7.6
  /** 1.7.7, exactly as written: the message before a photo is deleted. */
  confirmDelete: "Delete this photo? This can't be undone.",
  /** UNCONFIRMED (not in the Vision Doc): a photo that is no longer there (§11 422). */
  photoGone: "That photo no longer exists.",
  /** UNCONFIRMED (not in the Vision Doc): the server refused the compressed file (§11 413 / 415). */
  photoRefused: "That photo couldn't be saved. Try another photo.",
} as const;
