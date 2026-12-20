let activeEvent = null;

// LOAD EXISTING EVENT

async function loadEvent() {

    const user = JSON.parse(
        localStorage.getItem("eventlink_current_user") || "null"
    );

    const response = await fetch("/api/events");
    const events = await response.json();

    const myEvents = user
        ? events.filter(e => e.customerEmail === user.email)
        : events;

    activeEvent = myEvents.length
        ? myEvents[myEvents.length - 1]
        : null;

    if (activeEvent) {
        activeEvent.expenses = activeEvent.expenses || [];
        activeEvent.budget = Number(activeEvent.budget);

        activeEventText.textContent = activeEvent.name;
        renderBudget();
    }
}

const activeEventText = document.getElementById("activeEvent");

// CREATE EVENT

document.getElementById("eventForm")
.addEventListener("submit", async function(e) {

    e.preventDefault();

    const user = JSON.parse(
        localStorage.getItem("eventlink_current_user") || "null"
    );

    if (!user || user.role !== "customer") {
        alert("Please login as a customer first!");
        return;
    }

    const response = await fetch("/api/events", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            name: eventName.value,
            type: eventType.value,
            date: eventDate.value,
            budget: Number(eventBudget.value),
            customerEmail: user.email,
            expenses: []
        })
    });

    if (!response.ok) {
        alert("Could not create event.");
        return;
    }

    activeEvent = await response.json();

    activeEventText.textContent = activeEvent.name;

    eventMessage.textContent = "Event created successfully!";

    this.reset();

    renderBudget();
    loadAdmin();
});

// ADD EXPENSE

document.getElementById("expenseForm")
.addEventListener("submit", async function(e) {

    e.preventDefault();

    if (!activeEvent) {
        alert("Please create an event first!");
        return;
    }

    const expense = {
        name: expenseName.value,
        amount: Number(expenseAmount.value)
    };

    if (expense.amount <= 0) {
        alert("Enter a valid expense amount.");
        return;
    }

    activeEvent.expenses.push(expense);

    const response = await fetch(
        "/api/events/" + activeEvent.id,
        {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                expenses: activeEvent.expenses
            })
        }
    );

    if (!response.ok) {
        activeEvent.expenses.pop();
        alert("Could not save expense.");
        return;
    }

    this.reset();
    renderBudget();
});

// BUDGET CALCULATION

function renderBudget() {

    if (!activeEvent) return;

    const expenses = activeEvent.expenses || [];

    const spent = expenses.reduce(
        (total, item) => total + Number(item.amount), 0
    );

    const remaining = activeEvent.budget - spent;

    document.getElementById("totalBudget").textContent =
        "₹" + activeEvent.budget.toLocaleString("en-IN");

    document.getElementById("totalSpent").textContent =
        "₹" + spent.toLocaleString("en-IN");

    document.getElementById("remainingBudget").textContent =
        "₹" + remaining.toLocaleString("en-IN");

    const list = document.getElementById("expenseList");

    list.innerHTML = "";

    expenses.forEach(item => {

        const li = document.createElement("li");

        li.textContent =
            item.name + " – ₹" +
            Number(item.amount).toLocaleString("en-IN");

        list.appendChild(li);

    });

    if (remaining < 0) {
        document.getElementById("remainingBudget").style.color = "red";
    } else {
        document.getElementById("remainingBudget").style.color = "green";
    }
}

// ADD CHECKLIST TASK

document.getElementById("taskForm")
.addEventListener("submit", async function(e) {

    e.preventDefault();

    const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            title: taskName.value,
            completed: false
        })
    });

    if (!response.ok) {
        alert("Could not save task.");
        return;
    }

    const task = await response.json();

    addTask(task);

    this.reset();
});

// DISPLAY CHECKLIST

function addTask(task) {

    const list = document.getElementById("taskList");

    const li = document.createElement("li");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;

    const label = document.createElement("label");
    label.textContent = task.title;

    if (task.completed) {
        label.classList.add("completed");
    }

    checkbox.addEventListener("change", async function() {

        const response = await fetch(
            "/api/tasks/" + task.id,
            {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    completed: checkbox.checked
                })
            }
        );

        if (response.ok) {
            label.classList.toggle(
                "completed", checkbox.checked
            );
        }
    });

    li.append(checkbox, label);
    list.appendChild(li);
}

// ADMIN DASHBOARD

async function loadAdmin() {

    const [users, vendors, events, bookings] =
        await Promise.all([
            fetch("/api/users").then(r => r.json()),
            fetch("/api/vendors").then(r => r.json()),
            fetch("/api/events").then(r => r.json()),
            fetch("/api/bookings").then(r => r.json())
        ]);

    document.getElementById("adminUsers").textContent =
        users.filter(u => u.role === "customer").length;

    document.getElementById("adminVendors").textContent =
        vendors.length;

    document.getElementById("adminEvents").textContent =
        events.length;

    document.getElementById("adminBookings").textContent =
        bookings.length;
}

// LOAD EXISTING TASKS

async function loadTasks() {

    const response = await fetch("/api/tasks");
    const tasks = await response.json();

    document.getElementById("taskList").innerHTML = "";

    tasks.forEach(addTask);
}

// INITIALIZE

async function initializePlanner() {

    await loadEvent();
    await loadTasks();
    await loadAdmin();

}

initializePlanner().catch(console.error);