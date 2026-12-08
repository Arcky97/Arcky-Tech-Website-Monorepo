export const formatTransactionDate = (dateString: string) => {
  const date = new Date(dateString);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  return target.toLocaleDateString("nl-BE", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};