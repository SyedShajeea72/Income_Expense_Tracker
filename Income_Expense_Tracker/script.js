
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let editId = null;


let form = document.getElementById("transactionForm");
let description = document.getElementById("description");
let amount = document.getElementById("amount");
let type = document.getElementById("type");
let category = document.getElementById("category");
let date = document.getElementById("date");
let transactionList = document.getElementById("transactionList");
let errorMessage = document.getElementById("errorMessage");


date.value = new Date().toISOString().split("T")[0];

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}


function formatMoney(value) {
    return "₹" + value.toFixed(2);
}

function updateSummary() {
    let income = 0;
    let expense = 0;

    transactions.forEach(function(item) {
        if (item.type === "income") {
            income += item.amount;
        } else {
            expense += item.amount;
        }
    });

    document.getElementById("totalIncome").textContent = formatMoney(income);
    document.getElementById("totalExpense").textContent = formatMoney(expense);
    document.getElementById("balance").textContent = formatMoney(income - expense);
}


function displayTransactions() {
    transactionList.innerHTML = "";

    let filter = document.getElementById("filterType").value;
    let search = document.getElementById("searchInput").value.toLowerCase();

    let filteredTransactions = transactions.filter(function(item) {
        let matchesType = filter === "all" || item.type === filter;
        let matchesSearch = item.description.toLowerCase().includes(search) ||
                            item.category.toLowerCase().includes(search);

        return matchesType && matchesSearch;
    });

    document.getElementById("countLabel").textContent =
        filteredTransactions.length + " records";

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🧾</div>
                <strong>No transactions found</strong>
                <p>Add your first income or expense.</p>
            </div>`;
        return;
    }

    filteredTransactions.sort(function(a, b) {
        return b.date.localeCompare(a.date);
    });

    filteredTransactions.forEach(function(item) {
        let symbol = item.type === "income" ? "+" : "-";
        let color = item.type === "income" ? "positive" : "negative";

        let transaction = document.createElement("article");
        transaction.className = "transaction-item";

        transaction.innerHTML = `
            <div class="category-icon">
                ${item.type === "income" ? "↙" : "↗"}
            </div>

            <div class="transaction-info">
                <strong>${escapeHTML(item.description)}</strong>
                <small>${escapeHTML(item.category)} · ${item.date}</small>
            </div>

            <div class="transaction-right">
                <div class="transaction-amount ${color}">
                    ${symbol}${formatMoney(item.amount)}
                </div>

                <div class="item-actions">
                    <button class="small-btn" data-id="${item.id}" data-action="edit">Edit</button>
                    <button class="small-btn" data-id="${item.id}" data-action="delete">Delete</button>
                </div>
            </div>
        `;

        transactionList.appendChild(transaction);
    });
}


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}


function refreshApp() {
    saveData();
    updateSummary();
    displayTransactions();
}

function resetForm() {
    form.reset();
    date.value = new Date().toISOString().split("T")[0];

    editId = null;

    document.getElementById("formHeading").textContent = "Add a transaction";
    document.getElementById("submitBtn").textContent = "＋ Add transaction";
    document.getElementById("cancelEditBtn").classList.add("hidden");

    errorMessage.textContent = "";
}


form.addEventListener("submit", function(event) {
    event.preventDefault();

    let desc = description.value.trim();
    let money = Number(amount.value);

    if (desc === "" || amount.value === "" || category.value === "" || date.value === "") {
        errorMessage.textContent = "Please fill all the fields.";
        return;
    }

    if (money <= 0 || !Number.isFinite(money)) {
        errorMessage.textContent = "Enter a valid amount.";
        return;
    }

    let transaction = {
        id: editId || Date.now().toString(),
        description: desc,
        amount: money,
        type: type.value,
        category: category.value,
        date: date.value
    };

    if (editId) {
        transactions = transactions.map(function(item) {
            return item.id === editId ? transaction : item;
        });
    } else {
        transactions.push(transaction);
    }

    resetForm();
    refreshApp();
});

transactionList.addEventListener("click", function(event) {
    let button = event.target.closest("button");

    if (!button) return;

    let id = button.dataset.id;

    let item = transactions.find(function(transaction) {
        return transaction.id === id;
    });

    if (!item) return;

    if (button.dataset.action === "delete") {
        if (confirm("Are you sure you want to delete this transaction?")) {
            transactions = transactions.filter(function(transaction) {
                return transaction.id !== id;
            });

            if (editId === id) {
                resetForm();
            }

            refreshApp();
        }
    }

    if (button.dataset.action === "edit") {
        editId = id;

        description.value = item.description;
        amount.value = item.amount;
        type.value = item.type;
        category.value = item.category;
        date.value = item.date;

        document.getElementById("formHeading").textContent = "Edit transaction";
        document.getElementById("submitBtn").textContent = "Save changes";
        document.getElementById("cancelEditBtn").classList.remove("hidden");

        errorMessage.textContent = "";
    }
});

document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

document.getElementById("searchInput").addEventListener("input", displayTransactions);

document.getElementById("filterType").addEventListener("change", displayTransactions);


document.getElementById("themeBtn").addEventListener("click", function() {
    document.body.classList.toggle("dark");

    let dark = document.body.classList.contains("dark");

    document.getElementById("themeBtn").textContent =
        dark ? "☀️ Light mode" : "🌙 Dark mode";

    localStorage.setItem("theme", dark ? "dark" : "light");
});

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
    document.getElementById("themeBtn").textContent = "☀️ Light mode";
}

// Export transactions as CSV
document.getElementById("exportBtn").addEventListener("click", function() {
    if (transactions.length === 0) {
        alert("No transactions to export.");
        return;
    }

    let csv = "Description,Amount,Type,Category,Date\n";

    transactions.forEach(function(item) {
        let row = [
            item.description,
            item.amount,
            item.type,
            item.category,
            item.date
        ];

        csv += row.map(function(value) {
            return '"' + String(value).replace(/"/g, '""') + '"';
        }).join(",") + "\n";
    });

    let file = new Blob(["\uFEFF" + csv], { type: "text/csv" });

    let link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "transactions.csv";
    link.click();

    URL.revokeObjectURL(link.href);
});

refreshApp();
