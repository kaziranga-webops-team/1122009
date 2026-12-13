/** Which step a field (or its error) belongs to. */
export const stepOf = (key: string) => (["name", "region", "phone", "communities"].includes(key) ? 0 : key === "declarations" ? 2 : 1);
