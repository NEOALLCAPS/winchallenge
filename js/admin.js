import { supabase } from "./supabase.js";

const taskForm = document.getElementById("task-form");
const taskSelect = document.getElementById("task-select");
const taskName = document.getElementById("task-name");
const taskGoal = document.getElementById("task-goal");
const taskUnit = document.getElementById("task-unit");
const taskWeight = document.getElementById("task-weight");
const taskValue = document.getElementById("task-value");
const saveButton = document.getElementById("save-task");
const taskStatus = document.getElementById("task-status");

let tasks = [];

function setStatus(message) {
    taskStatus.textContent = message;
}

function showSelectedTask() {
    const task = tasks.find(item => String(item.id) === taskSelect.value);
    if (!task) return;

    taskName.value = task.name;
    taskGoal.value = task.goal;
    taskUnit.value = task.unit ?? "";
    taskWeight.value = task.weight;
    taskValue.value = task.value;
}

async function loadTasks() {
    const { data, error } = await supabase
        .from("tasks")
        .select("id, name, goal, unit, weight, value")
        .order("id");

    if (error) throw error;

    tasks = data ?? [];
    taskSelect.replaceChildren(new Option("Task auswählen...", ""));

    for (const task of tasks) {
        taskSelect.add(new Option(`${String(task.id).padStart(2, "0")}: ${task.name}`, task.id));
    }

    if (tasks.length > 0) {
        taskSelect.value = String(tasks[0].id);
        showSelectedTask();
        setStatus(`${tasks.length} Tasks geladen`);
    } else {
        setStatus("Keine Tasks gefunden");
    }

    taskSelect.add(new Option("+ Task hinzufügen", "__new__"));
}

taskSelect.addEventListener("change", () => {
    if (taskSelect.value === "__new__") {
        taskName.value = "";
        taskGoal.value = "";
        taskUnit.value = "";
        taskWeight.value = "";
        taskValue.value = "";
        setStatus("Neue Task eingeben");
        return;
    }
    showSelectedTask();
});

taskForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!taskForm.reportValidity()) return;

    const taskId = Number(taskSelect.value);
    const changes = {
        name: taskName.value.trim(),
        goal: Number(taskGoal.value),
        unit: taskUnit.value.trim() || null,
        weight: Number(taskWeight.value),
        value: Number(taskValue.value)
    };

    saveButton.disabled = true;
    setStatus("Speichert...");

    try {
         if (taskSelect.value === "__new__") {
            const { data, error } = await supabase
                .from("tasks")
                .insert(changes)
                .select("id")
                .single();

            if (error) throw error;

            await loadTasks();
            taskSelect.value = String(data.id);
            showSelectedTask();
            setStatus("Task erstellt.");
        } else {
            const { error } = await supabase
                .from("tasks")
                .update(changes)
                .eq("id", taskId);

            if (error) throw error;

            tasks = tasks.map(task =>
                task.id === taskId ? { ...task, ...changes } : task
            );
            setStatus("Änderungen gespeichert");
        }
    } catch (error) {
        console.error("Could not save task:", error);
        setStatus(`Speichern fehlgeschlagen: ${error.message}`);
    } finally {
        saveButton.disabled = false;
    }
});

loadTasks().catch(error => {
    console.error("Could not load tasks:", error);
    setStatus(`Tasks konnten nicht geladen werden: ${error.message}`);
});