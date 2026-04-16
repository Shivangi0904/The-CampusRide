export function formatCurrency(value: number) {
  return `₹${value.toFixed(0)}`;
}

export function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString();
}

export function statusLabel(status: string) {
  switch (status) {
    case "requested":
      return "Requested";
    case "accepted":
      return "Driver assigned";
    case "ongoing":
      return "On the way";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}
