const pad = (value: number): string => String(value).padStart(2, '0');

export function formatTime(at: number): string {
  const date = new Date(at);

  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
