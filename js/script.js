const startTime = new Date("2026-12-24T00:00:00")
const endTime = new Date("2026-12-31T23:59:59")
const totalDuration = endTime - startTime;

const timerDisplay = document.getElementById("timer")
const progressPercentage = document.getElementById("progress-percentage")
const progressFill = document.getElementById("progress-fill")
const timeSpanDisplay = document.getElementById("time-span")



timeSpanDisplay.textContent = `${startTime.toLocaleDateString()}, ${startTime.toLocaleTimeString()} -> ${endTime.toLocaleDateString()}, ${endTime.toLocaleTimeString()}`


function formatDuration(milliseconds) {
  let totalSeconds = Math.floor(milliseconds / 1000);
  let hours = Math.floor(totalSeconds / 3600);
  let minutes = Math.floor((totalSeconds % 3600) / 60);
  let seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map(value => value.toString().padStart(2, "0"))
    .join(":");
}


function formatPercentage(elapsed) {
    let percentage = (elapsed / totalDuration) * 100
    return Math.floor(Math.min(100, Math.max(0, percentage)))
}

const timerInterval = setInterval(() => {
    let elapsed = Date.now() - startTime;
    let remaining = endTime - Date.now();


    if (remaining <= 0) {
        remaining = 0;
        clearInterval(timerInterval);
    }


    timerDisplay.textContent = formatDuration(remaining);

    progressPercentage.textContent = formatPercentage(elapsed) + "%";
    progressFill.style.width = formatPercentage(elapsed) + "%";

}, 1000);