import { supabase } from "./supabase.js";

const startTime = new Date("2026-12-24T00:00")
const endTime = new Date("2026-12-31T23:59")

const dateTimeOptions = {dateStyle: "medium", timeStyle: "short"}

const taskRowScrollSpeed = 30;

const timerDisplay = document.getElementById("timer")
const progressPercentage = document.getElementById("progress-percentage")
const progressFill = document.querySelector(".progress-bar > div")
const timeSpanDisplay = document.getElementById("time-span")
const progressCurrent = document.getElementById("progress-current") //DEBUG
const progressGoal = document.getElementById("progress-goal") //DEBUG
const dashboard = document.getElementById("tv-dashboard")
const clock = document.getElementById("clock")
const date = document.getElementById("date")

let totalWeightedGoal = 0;
let totalWeightedCurrent = 0;
let taskLoadVersion = 0;



function updateDashboardScale() {
    const bodyWidth = document.body.clientWidth;
    const bodyHeight = document.body.clientHeight;
    const viewport = window.visualViewport;
    const viewportWidth = viewport && viewport.width > 0
        ? viewport.width
        : bodyWidth;
    const viewportHeight = viewport && viewport.height > 0
        ? viewport.height
        : bodyHeight;
    const scale = Math.min(
        viewportWidth / 1920,
        viewportHeight / 1080
    );

    dashboard.style.setProperty("--dashboard-scale", scale);
    dashboard.style.setProperty(
        "--dashboard-offset-x",
        `${viewport ? viewport.offsetLeft + viewportWidth / 2 - bodyWidth / 2 : 0}px`
    );
    dashboard.style.setProperty(
        "--dashboard-offset-y",
        `${viewport ? viewport.offsetTop + viewportHeight / 2 - bodyHeight / 2 : 0}px`
    );
}


function updateProgressBar() {
    const percentage = totalWeightedGoal > 0
        ? Math.floor(totalWeightedCurrent / totalWeightedGoal * 100)
        : 0;

    progressFill.style.width = percentage + "%";
    progressPercentage.textContent = percentage + "%";

    progressCurrent.textContent = totalWeightedCurrent; //DEBUG
    progressGoal.textContent = totalWeightedGoal; //DEBUG
}

function updateTimer() {
    //let elapsed = Date.now() - startTime;
    let remainingTime = endTime - Date.now();

    if (remainingTime <= 0) {
        remainingTime = 0;
        clearInterval(timerInterval);
    }

    timerDisplay.textContent = formatTimer(remainingTime);
}

function updateClockDate() {
    clock.textContent = new Date().toLocaleTimeString("de-DE", {hour: "2-digit", minute: "2-digit"});
    date.textContent = new Date().toLocaleDateString("de-DE", {dateStyle: "long"})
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
    updateTimer();
    updateProgressBar();
    updateClockDate();
}, 1000);


async function initializeTaskCards() {
    const taskRows = document.querySelectorAll(".task-row");
    const template = document.querySelector("#task-card-template");
    const loadVersion = ++taskLoadVersion;

    try {
        const { data: tasks, error } = await supabase
            .from("tasks")
            .select("*")
            .order("id");

        if (error) {
            throw error;
        }

        if (loadVersion !== taskLoadVersion) {
            return;
        }

        totalWeightedGoal = 0;
        totalWeightedCurrent = 0;
        taskRows.forEach(row => {
            row.hidden = false;
            row.querySelector(".task-track").replaceChildren();
        });

        const taskCards = tasks.map(task => {
            const card = template.content.firstElementChild.cloneNode(true);
            const current = Number(task.value) || 0;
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
            card.querySelector(".task-card__unit").textContent = task.unit ?? "";

            if (completed) {
                card.classList.add("task-card--completed");
            } else if (current <= 0) {
                card.classList.add("task-card--not-started");
            }

            card.querySelector(".task-card__progress-bar > div")
                .style.width = `${percentage}%`;

            totalWeightedGoal += goal * task.weight;
            totalWeightedCurrent += current * task.weight;

            return card;
        });

        const splitIndex = Math.ceil(taskCards.length / 2);
        const cardsByRow = [
            taskCards.slice(0, splitIndex),
            taskCards.slice(splitIndex)
        ];

        taskRows.forEach((row, index) => {
            const rowCards = cardsByRow[index];
            const track = row.querySelector(".task-track");

            if (rowCards.length === 0) {
                row.hidden = true;
                return;
            }

            const group = document.createElement("div");
            group.className = "task-group";
            rowCards.forEach(card => group.append(card));
            track.append(group);

            if (index === 1) {
                track.style.setProperty(
                    "--scroll-offset",
                    `${group.firstElementChild.offsetWidth / -2}px`
                );
            }

            const groupStyles = getComputedStyle(group);
            const cardWidth = group.firstElementChild.offsetWidth;
            const cardGap = parseFloat(groupStyles.columnGap);
            const groupPadding = parseFloat(groupStyles.paddingRight);
            const initialGroupWidth =
                rowCards.length * cardWidth +
                (rowCards.length - 1) * cardGap +
                groupPadding;
            const copiesNeeded = Math.max(
                1,
                Math.ceil(row.clientWidth / initialGroupWidth)
            );

            for (let copy = 1; copy < copiesNeeded; copy++) {
                rowCards.forEach(card => {
                    const duplicateCard = card.cloneNode(true);
                    group.append(duplicateCard);
                });
            }

            const groupWidth = copiesNeeded * initialGroupWidth;
            group.style.width = `${groupWidth}px`;

            const duplicateGroup = group.cloneNode(true);
            track.append(duplicateGroup);

            track.style.width = `${groupWidth * 2}px`;
            track.style.setProperty(
                "--scroll-distance",
                `${-groupWidth}px`
            );
            track.style.setProperty(
                "--scroll-duration",
                `${groupWidth / taskRowScrollSpeed}s`
            );

            updateProgressBar();
        });
    } catch (error) {
        if (loadVersion !== taskLoadVersion) {
            return;
        }

        console.error("Could not load task cards:", error);
    }
}



initializeTaskCards();

let taskRefreshTimeout;
supabase
    .channel("tasks-live")
    .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
            clearTimeout(taskRefreshTimeout);
            taskRefreshTimeout = setTimeout(() => {
                initializeTaskCards();
            }, 150);
        }
    )
    .subscribe(status => {
        if (status === "SUBSCRIBED") {
            initializeTaskCards();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error("Task live updates failed:", status);
        }
    });

updateClockDate();
updateTimer();
timeSpanDisplay.textContent = startTime.toLocaleString("de-DE", dateTimeOptions) + " – " + endTime.toLocaleString("de-DE", dateTimeOptions);

updateDashboardScale();
window.addEventListener("resize", updateDashboardScale);
if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateDashboardScale);
    window.visualViewport.addEventListener("scroll", updateDashboardScale);
}