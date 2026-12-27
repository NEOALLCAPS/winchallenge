const startTime = new Date("2026-12-24T00:00:00")
const endTime = new Date("2026-12-31T23:59:59")
const totalDuration = endTime - startTime;

const timerDisplay = document.getElementById("timer")
const progressPercentage = document.getElementById("progress-percentage")
const progressFill = document.querySelector(".progress-bar > div")
const timeSpanDisplay = document.getElementById("time-span")
const progressCurrent = document.getElementById("progress-current")
const progressGoal = document.getElementById("progress-goal")
const dashboard = document.querySelector(".tv-dashboard")

let totalWeightedGoal = 0;
let totalWeightedCurrent = 0;

function updateDashboardScale() {
    const scale = Math.min(
        window.innerWidth / 1920,
        window.innerHeight / 1080,
        1
    );

    dashboard.style.setProperty("--dashboard-scale", scale);
}


function updateProgressBar() {
    let percentage = Math.floor(totalWeightedCurrent / totalWeightedGoal * 100);

    progressFill.style.width = percentage + "%";
    progressPercentage.textContent = percentage + "%";

    progressCurrent.textContent = totalWeightedCurrent;
    progressGoal.textContent = totalWeightedGoal;
}


function formatTimer(milliseconds) {
  let totalSeconds = Math.floor(milliseconds / 1000);
  let hours = Math.floor(totalSeconds / 3600);
  let minutes = Math.floor((totalSeconds % 3600) / 60);
  let seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map(value => value.toString().padStart(2, "0"))
    .join(":");
}


const timerInterval = setInterval(() => {
    let elapsed = Date.now() - startTime;
    let remaining = endTime - Date.now();


    if (remaining <= 0) {
        remaining = 0;
        clearInterval(timerInterval);
    }


    timerDisplay.textContent = formatTimer(remaining);

    updateProgressBar();

}, 1000);


async function initializeTaskCards() {
    const taskGrid = document.querySelector(".task-grid");
    const template = document.querySelector("#task-card-template");

    try {
        const response = await fetch("../data/tasks.json", {cache: "no-store"});
        if (!response.ok) {
            throw new Error("Could not load tasks:", response.status);
        }

        const tasks = await response.json();

        tasks.forEach(task => {
            const card = template.content.firstElementChild.cloneNode(true);
            const current = Number(task.current) || 0;
            const goal = Number(task.goal) || 0;
            const percentage = goal > 0
                ? Math.min(100, (current / goal) * 100)
                : 0;
            const completed = goal > 0 && current >= goal;

            card.querySelector(".task-card__number").textContent = String(task.id).padStart(2, "0");
            card.querySelector(".task-card__title").textContent = task.name;
            card.querySelector(".task-card__current").textContent = current;
            card.querySelector(".task-card__goal").textContent = goal;
            card.querySelector(".task-card__status").textContent = completed
                ? "✓ ERLEDIGT"
                : current > 0
                    ? "LAUFEND"
                    : "NICHT BEGONNEN";
            card.querySelector(".task-card__unit").textContent = task.unit;

            if (completed) {
                card.classList.add("task-card--completed");
            } else if (current <= 0) {
                card.classList.add("task-card--not-started");
            }

            card.querySelector(".task-card__progress-bar > div")
                .style.width = `${percentage}%`;

            taskGrid.append(card);

            totalWeightedGoal += goal * task.weight;
            totalWeightedCurrent += current * task.weight;
        });
    } catch (error) {
        console.error("Could not load task cards:", error);
    }
}



initializeTaskCards();

timeSpanDisplay.textContent = `${startTime.toLocaleDateString()}, ${startTime.toLocaleTimeString()} - ${endTime.toLocaleDateString()}, ${endTime.toLocaleTimeString()}`

updateDashboardScale();
window.addEventListener("resize", updateDashboardScale);