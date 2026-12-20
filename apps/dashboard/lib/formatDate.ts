export const formatTransactionDate = (dateString: string, period: "day" | "month" | "year") => {
  const date = new Date(`${dateString}T00:00:00`);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  switch (period) {
    case "day":
      return target.toLocaleDateString("nl-BE", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    case "month":
      return target.toLocaleDateString("nl-BE", {
        month: "long",
        year: "numeric"
      });
    case "year":
      return target.toLocaleDateString("nl-BE", {
        year: "numeric"
      });   
  }

};