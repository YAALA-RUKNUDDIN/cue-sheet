export function remainingTime(session, now = Date.now()) {
  return session.endsAt === null ? session.remaining : session.endsAt - now;
}

export function formatTime(milliseconds) {
  const negative = milliseconds < 0;
  const seconds = negative ? Math.floor(-milliseconds / 1000) : Math.ceil(milliseconds / 1000);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${negative ? '+' : ''}${minutes}:${remainder}`;
}
