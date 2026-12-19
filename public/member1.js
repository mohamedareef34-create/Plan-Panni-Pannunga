const API = "/api";

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

async function getData(type) {
    const response = await fetch(`${API}/${type}`);

    if (!response.ok) {
        throw new Error("Unable to load data");
    }

    return response.json();
}

function currentUser() {
    return JSON.parse(
        localStorage.getItem("eventlink_current_user") || "null"
    );
}

// CUSTOMER REGISTRATION

registerForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    try {
        const users = await getData("users");

        if (users.some(user => user.email === regEmail.value)) {
            registerMessage.textContent = "Email already registered!";
            return;
        }

        const response = await fetch("/api/users", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                name: regName.value,
                email: regEmail.value,
                password: regPassword.value,
                role: "customer"
            })
        });

        if (!response.ok) {
            throw new Error("Registration failed");
        }

        const user = await response.json();

        localStorage.setItem(
            "eventlink_current_user",
            JSON.stringify(user)
        );

        registerMessage.textContent =
            "Registration successful!";

        registerForm.reset();
        loadDashboard();

    } catch(error) {
        registerMessage.textContent = error.message;
    }
});

// CUSTOMER LOGIN

loginForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    try {
        const users = await getData("users");

        const user = users.find(u =>
            u.email === loginEmail.value &&
            u.password === loginPassword.value &&
            u.role === "customer"
        );

        if (!user) {
            loginMessage.textContent =
                "Invalid email or password!";
            return;
        }

        localStorage.setItem(
            "eventlink_current_user",
            JSON.stringify(user)
        );

        loginMessage.textContent = "Login successful!";
        loadDashboard();

    } catch(error) {
        loginMessage.textContent = error.message;
    }
});

// DASHBOARD

async function loadDashboard() {
    const user = currentUser();

    if (!user) {
        welcome.textContent = "Welcome to EventLink!";
        logoutBtn.style.display = "none";
        return;
    }

    welcome.textContent = "Welcome, " + user.name + "!";
    logoutBtn.style.display = "inline-block";

    const events = await getData("events");
    const bookings = await getData("bookings");

    eventCount.textContent = events.filter(
        e => e.customerEmail === user.email
    ).length;

    bookingCount.textContent = bookings.filter(
        b => b.customerEmail === user.email
    ).length;
}

// LOGOUT

logoutBtn.addEventListener("click", function() {
    localStorage.removeItem("eventlink_current_user");
    location.reload();
});

loadDashboard().catch(error => {
    console.log(error);
});