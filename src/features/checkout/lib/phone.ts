const GROUPS = [3, 3, 2, 2];

// Номер разбивается на группы, пока его набирают: «+7 700 123 45 67». Набрали
// с восьмёркой или вставили без кода — приводим к тому же виду. Непонятное не
// трогаем: последнее слово за сервером.
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const coded = raw.trim().startsWith("+7");
  let national: string;
  if (coded) {
    // После «+7» вставили номер целиком или начали с восьмёрки: код — один раз.
    national = raw
      .slice(raw.lastIndexOf("+7") + 2)
      .replace(/\D/g, "")
      .replace(/^8/, "");
  } else if (digits.length === 11 && /^[78]/.test(digits)) {
    national = digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith("7")) {
    national = digits;
  } else return raw;

  const parts = ["+7"];
  let from = 0;
  for (const size of GROUPS) {
    const part = national.slice(from, from + size);
    if (part) parts.push(part);
    from += size;
  }
  return parts.join(" ");
}
