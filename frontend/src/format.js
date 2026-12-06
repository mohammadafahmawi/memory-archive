export function formatDate(value, lang) {
  if (!value) return "";
  const locale = lang === "ar" ? "ar-u-nu-latn" : "en-GB";
  return new Date(value).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}