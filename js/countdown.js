// Bonus: countdown to the release of Avengers: Doomsday in Egypt.
// The SERVER calculates the time left with its own clock (GET /api/v1/countdown).
// This page never reads the device date or time (no Date.now()).
// Between server checks it counts down with performance.now(), a timer that only
// measures time passing, so changing the computer's clock does not change the countdown.

const COUNTDOWN_SYNC_MS = 60000; // ask the server again every minute

let remainingAtSync = null; // milliseconds left, as sent by the server
let syncedAt = 0;           // performance.now() when the server answered

function twoDigits(n) {
  return String(n).padStart(2, '0');
}

async function syncCountdown() {
  try {
    const result = await apiRequest('/countdown');

    if (result.ok) {
      const info = result.data.data;
      remainingAtSync = info.remainingMs;
      syncedAt = performance.now();

      // Show the release date in Cairo time (formatting a fixed date, not the device clock)
      const release = new Date(info.releaseAt).toLocaleString('en-GB', {
        timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
      document.getElementById('countdownTitle').textContent = info.movie;
      document.getElementById('countdownNote').textContent = `In cinemas in ${info.country} on ${release}`;
    }
  } catch (err) {
    // Keep the last known value; the next sync will try again
  }

  setTimeout(syncCountdown, COUNTDOWN_SYNC_MS);
}

function drawCountdown() {
  if (remainingAtSync !== null) {
    const left = Math.max(0, remainingAtSync - (performance.now() - syncedAt));
    const totalSeconds = Math.floor(left / 1000);

    document.getElementById('cdDays').textContent = Math.floor(totalSeconds / 86400);
    document.getElementById('cdHours').textContent = twoDigits(Math.floor((totalSeconds % 86400) / 3600));
    document.getElementById('cdMinutes').textContent = twoDigits(Math.floor((totalSeconds % 3600) / 60));
    document.getElementById('cdSeconds').textContent = twoDigits(totalSeconds % 60);

    if (left === 0) {
      document.getElementById('countdownLabel').textContent = 'Now showing in Egypt!';
    }
  }

  setTimeout(drawCountdown, 250);
}

syncCountdown();
drawCountdown();
