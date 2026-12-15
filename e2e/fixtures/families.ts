// Test families shared by several specs. Fictional people.
//   Gopal Chinchwade -> Ravi Chinchwade; Ravi + Kamal (her father Dattu Jadhav) ->
//     Sachin Chinchwade (1980), Asha Patil (1983), Neha Pawar (1986)
//   Asha + Vijay Patil (his parents Mohan and Lata Patil, his brother Ajay, Ajay's wife Meena,
//     Meena's father Kisan More) -> Rohan Patil (1990), Riya Patil (1993)
//   Rohan + Pooja Shinde (her father Bala Shinde) -> Aarav Patil
//   Neha + Sunil Pawar (his father Ganesh Pawar) -> Om Pawar
import type { Page } from "@playwright/test";
import { createThroughApi, setSpousesThroughApi, updateThroughApi } from "./person-form.ts";

/** Seed him with resetPeople([SACHIN]): he is then the admin's own record. */
export const SACHIN = { id: "seed-sachin", fullName: "Sachin Chinchwade", gender: "MALE" } as const;

const year = (y: number) => ({ year: y, month: null, day: null });

export async function theChinchwades(page: Page) {
  const add = (fullName: string, gender: "MALE" | "FEMALE", more: Record<string, unknown> = {}) =>
    createThroughApi(page, { fullName, gender, ...more });
  const gopal = await add("Gopal Chinchwade", "MALE");
  const ravi = await add("Ravi Chinchwade", "MALE", { father: { id: gopal } });
  const dattu = await add("Dattu Jadhav", "MALE");
  const kamal = await add("Kamal Chinchwade", "FEMALE", { father: { id: dattu } });
  await setSpousesThroughApi(page, ravi, [{ id: kamal, status: "CURRENT" }]);
  const parents = { father: { id: ravi }, mother: { id: kamal } };
  await updateThroughApi(page, SACHIN.id, { father: { id: ravi, fullName: "" }, mother: { id: kamal, fullName: "" }, birthDate: year(1980) });
  const asha = await add("Asha Patil", "FEMALE", { ...parents, birthDate: year(1983) });
  const neha = await add("Neha Pawar", "FEMALE", { ...parents, birthDate: year(1986) });

  const mohan = await add("Mohan Patil", "MALE");
  const lata = await add("Lata Patil", "FEMALE");
  await setSpousesThroughApi(page, mohan, [{ id: lata, status: "CURRENT" }]);
  const vijay = await add("Vijay Patil", "MALE", { father: { id: mohan }, mother: { id: lata }, birthDate: year(1979) });
  const ajay = await add("Ajay Patil", "MALE", { father: { id: mohan }, mother: { id: lata }, birthDate: year(1982) });
  const kisan = await add("Kisan More", "MALE");
  const meena = await add("Meena Patil", "FEMALE", { father: { id: kisan } });
  await setSpousesThroughApi(page, ajay, [{ id: meena, status: "CURRENT" }]);
  await setSpousesThroughApi(page, asha, [{ id: vijay, status: "CURRENT" }]);
  const children = { father: { id: vijay }, mother: { id: asha } };
  const rohan = await add("Rohan Patil", "MALE", { ...children, birthDate: year(1990) });
  await add("Riya Patil", "FEMALE", { ...children, birthDate: year(1993) });
  const bala = await add("Bala Shinde", "MALE");
  const pooja = await add("Pooja Shinde", "FEMALE", { father: { id: bala } });
  await setSpousesThroughApi(page, rohan, [{ id: pooja, status: "CURRENT" }]);
  await add("Aarav Patil", "MALE", { father: { id: rohan }, mother: { id: pooja } });

  const ganesh = await add("Ganesh Pawar", "MALE");
  const sunil = await add("Sunil Pawar", "MALE", { father: { id: ganesh } });
  await setSpousesThroughApi(page, neha, [{ id: sunil, status: "CURRENT" }]);
  await add("Om Pawar", "MALE", { father: { id: sunil }, mother: { id: neha } });
  return { vijay, asha, ravi, rohan, pooja };
}
