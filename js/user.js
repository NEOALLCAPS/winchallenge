import { supabase } from "./supabase.js";

const contributionForm = document.getElementById("contribution-form");
const taskSelect = document.getElementById("contribution-task");
const valueInput = document.getElementById("contribution-value");
const submitButton = document.getElementById("save-contribution");
const status = document.getElementById("contribution-status");
const taskInfo = document.getElementById("task-info");
const recentList = document.getElementById("recent-contributions");

let tasks = [];

function setStatus(message) {
    status.textContent = message;
}

function showTaskInfo() {
    const task = tasks.find(item => String(item.id) === taskSelect.value);
    if (!task) {
        taskInfo.textContent = "...";
        return;
    }

    const current = Number(task.value) || 0;
    const goal = Number(task.goal) || 0;
    const unit = task.unit ?? "";
    taskInfo.textContent = `${current} / ${goal}${unit ? ` ${unit}` : ""}`;
}

async function loadTasks() {
    const { data, error } = await supabase
        .from("tasks")
        .select("id, name, goal, unit, value")
        .order("id");

    if (error) throw error;

    tasks = data ?? [];
    taskSelect.replaceChildren(new Option("Task auswählen...", ""));

    for (const task of tasks) {
        taskSelect.add(new Option(`${String(task.id).padStart(2, "0")}: ${task.name}`, task.id));
    }

    showTaskInfo();
}

async function loadRecentContributions() {
    const { data, error } = await supabase
        .from("contributions")
        .select("id, value, created_at, task_id")
        .order("created_at", { ascending: false })
        .limit(10);

    if (error) throw error;

    recentList.replaceChildren();

    for (const contribution of data ?? []) {
        const task = tasks.find(item => item.id === contribution.task_id);
        const item = document.createElement("li");
        const date = new Date(contribution.created_at).toLocaleString("de-DE", {
            dateStyle: "short",
            timeStyle: "short"
        });
        const unit = task?.unit ? ` ${task.unit}` : "";
        item.textContent = `${task?.name ?? `Task ${contribution.task_id}`}: +${contribution.value}${unit} - ${date}`;
        recentList.append(item);
    }

    if (!recentList.hasChildNodes()) {
        const item = document.createElement("li");
        item.textContent = "Noch keine Beiträge";
        recentList.append(item);
    }
}

taskSelect.addEventListener("change", showTaskInfo);

contributionForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!contributionForm.reportValidity()) return;

    const taskId = Number(taskSelect.value);
    const value = Number(valueInput.value);

    if (!Number.isInteger(taskId) || taskId <= 0) {
        setStatus("Bitte einen Task auswählen.");
        return;
    }
    if (!Number.isFinite(value) || value <= 0) {
        setStatus("Bitte einen positiven Beitrag eingeben.");
        return;
    }

    submitButton.disabled = true;
    setStatus("Speichert...");

    try {
        const { error } = await supabase
            .from("contributions")
            .insert({
                task_id: taskId,
                value
            });

        if (error) throw error;

        valueInput.value = "";
        setStatus("Beitrag gespeichert.");
        await loadTasks();
        await loadRecentContributions();
    } catch (error) {
        console.error("Could not save contribution:", error);
        setStatus(`Speichern fehlgeschlagen: ${error.message}`);
    } finally {
        submitButton.disabled = false;
    }
});

supabase
    .channel("contributions-live")
    .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contributions" },
        async () => {
            await loadTasks();
            await loadRecentContributions();
        }
    )
    .subscribe();

loadTasks()
    .then(loadRecentContributions)
    .catch(error => {
        console.error("Could not load contribution data:", error);
        setStatus(`Daten konnten nicht geladen werden: ${error.message}`);
    });
