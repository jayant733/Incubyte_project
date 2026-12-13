export function formatEventDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const datePart = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} • ${timePart}`;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getCategoryPoster(category: string): string {
  switch (category.trim().toLowerCase()) {
    case 'concert':
      return '/images/poster-concert.jpg';
    case 'theatre':
      return '/images/poster-theatre.jpg';
    case 'sports':
      return '/images/poster-sports.jpg';
    case 'conference':
      return '/images/poster-conference.jpg';
    default:
      return '/images/theatre-bg.jpg';
  }
}
