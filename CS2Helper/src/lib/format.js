export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const panelCount = (n) => (n ? plural(n, "lineup") : "Callouts only");
