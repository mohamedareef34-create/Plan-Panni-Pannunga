let allVendors = [];

async function getVendors() {
    const response = await fetch("/api/vendors");
    allVendors = await response.json();
    displayVendors(allVendors);
}

// DISPLAY VENDORS

function displayVendors(vendors) {
    const vendorList = document.getElementById("vendorList");
    vendorList.innerHTML = "";

    vendors.forEach(vendor => {
        const card = document.createElement("div");
        card.className = "card vendor-card";

        const name = document.createElement("h3");
        name.textContent = vendor.name;

        const category = document.createElement("p");
        category.textContent = vendor.category;

        const description = document.createElement("p");
        description.textContent = vendor.description || "";

        const price = document.createElement("p");
        price.className = "vendor-price";
        price.textContent =
            "Starting from ₹" + Number(vendor.price).toLocaleString("en-IN");

        const button = document.createElement("button");
        button.textContent = "Book Now";

        button.addEventListener("click", () => {
            bookVendor(vendor);
        });

        card.append(name, category, description, price, button);
        vendorList.appendChild(card);
    });
}

// FILTER VENDORS

document.getElementById("filterCategory")
.addEventListener("change", function() {

    const selected = this.value;

    const filtered = selected === "All"
        ? allVendors
        : allVendors.filter(v => v.category === selected);

    displayVendors(filtered);
});

// ADD VENDOR

document.getElementById("vendorForm")
.addEventListener("submit", async function(e) {

    e.preventDefault();

    try {
        const response = await fetch("/api/vendors", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                name: vendorName.value,
                email: vendorEmail.value,
                category: vendorCategory.value,
                price: Number(vendorPrice.value),
                description: vendorDescription.value
            })
        });

        if (!response.ok) throw new Error("Could not add vendor");

        vendorMessage.textContent = "Vendor added successfully!";
        this.reset();

        getVendors();

    } catch(error) {
        vendorMessage.textContent = error.message;
    }
});

// BOOK VENDOR

async function bookVendor(vendor) {

    const user = JSON.parse(
        localStorage.getItem("eventlink_current_user") || "null"
    );

    if (!user || user.role !== "customer") {
        alert("Please login as a customer first!");
        return;
    }

    const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            customerEmail: user.email,
            vendorId: vendor.id,
            vendorName: vendor.name,
            amount: Number(vendor.price),
            status: "Pending"
        })
    });

    if (response.ok) {
        alert("Booking request sent successfully!");
        loadBookings();
    } else {
        alert("Booking failed. Please try again.");
    }
}

// VENDOR BOOKING MANAGEMENT

async function loadBookings() {

    const response = await fetch("/api/bookings");
    const bookings = await response.json();

    const bookingList = document.getElementById("bookingList");
    bookingList.innerHTML = "";

    bookings.forEach(booking => {

        const card = document.createElement("div");
        card.className = "card";

        const info = document.createElement("p");
        info.textContent =
            booking.vendorName + " | " +
            booking.customerEmail + " | " +
            booking.status;

        card.appendChild(info);

        if (booking.status === "Pending") {

            const approve = document.createElement("button");
            approve.textContent = "Approve";

            approve.addEventListener("click", () => {
                updateBooking(booking.id, "Approved");
            });

            const reject = document.createElement("button");
            reject.textContent = "Reject";
            reject.className = "secondary";

            reject.addEventListener("click", () => {
                updateBooking(booking.id, "Rejected");
            });

            card.append(approve, reject);
        }

        bookingList.appendChild(card);
    });
}

async function updateBooking(id, status) {

    await fetch("/api/bookings/" + id, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({status})
    });

    loadBookings();
}

getVendors();
loadBookings();