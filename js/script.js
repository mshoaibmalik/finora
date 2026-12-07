// Sample transactions and application state
const transactions = [
  { id: 1, title: "Monthly Salary", amount: 85000, type: "Income", category: "Salary", date: "2026-12-01" },
  { id: 2, title: "Grocery Shopping", amount: 6400, type: "Expense", category: "Food", date: "2026-12-03" },
  { id: 3, title: "University Fee", amount: 18000, type: "Expense", category: "Education", date: "2026-12-04" },
  { id: 4, title: "Freelance Work", amount: 22000, type: "Income", category: "Other", date: "2026-12-05" },
  { id: 5, title: "Fuel", amount: 5200, type: "Expense", category: "Transportation", date: "2026-12-06" }
];

const expenseCategories = [
  "Food",
  "Transportation",
  "Education",
  "Shopping",
  "Entertainment",
  "Bills",
  "Healthcare",
  "Salary",
  "Other"
];

let nextTransactionId = 6;
let successMessageTimer;

// Format all monetary values consistently in Pakistani rupees.
function formatCurrency(amount) {
  return "PKR " + new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0
  }).format(amount);
}

// Calculate the sum for a transaction type, or return the income/expense balance.
function calculateTotal(type) {
  if (type === "Balance") {
    return calculateTotal("Income") - calculateTotal("Expense");
  }

  return transactions.reduce(function (total, transaction) {
    return transaction.type === type ? total + transaction.amount : total;
  }, 0);
}

// Keep all four summary cards in sync with the current array.
function updateDashboard() {
  $("#totalBalance").text(formatCurrency(calculateTotal("Balance")));
  $("#totalIncome").text(formatCurrency(calculateTotal("Income")));
  $("#totalExpenses").text(formatCurrency(calculateTotal("Expense")));
  $("#totalTransactions").text(transactions.length);
  renderExpenseOverview();
}

// Add one already-validated transaction to the in-memory array.
function addTransaction(transaction) {
  transactions.push(transaction);
  updateDashboard();
  filterTransactions();
}

// Remove a transaction by its unique ID and refresh the visible information.
function deleteTransaction(id) {
  const transactionIndex = transactions.findIndex(function (transaction) {
    return transaction.id === id;
  });

  if (transactionIndex === -1) {
    return;
  }

  transactions.splice(transactionIndex, 1);
  $("#transaction-row-" + id).remove();
  updateDashboard();
  filterTransactions();
}

// Check browser constraints and apply the custom positive-amount rule.
function validateTransactionForm() {
  const form = document.getElementById("transactionForm");
  const amountInput = document.getElementById("transactionAmount");
  const amount = Number(amountInput.value);

  amountInput.setCustomValidity(
    amountInput.value !== "" && amount <= 0 ? "Amount must be greater than zero." : ""
  );
  form.classList.add("was-validated");

  return form.checkValidity();
}

// Rebuild the table body from the records that match the current filters.
function renderTransactions(records) {
  const tableBody = $("#transactionTableBody");
  tableBody.empty();

  if (records.length === 0) {
    $("#emptyState").prop("hidden", false);
    $("#visibleTransactionCount").text("0 records");
    return;
  }

  $("#emptyState").prop("hidden", true);
  $("#visibleTransactionCount").text(
    records.length + (records.length === 1 ? " record" : " records")
  );

  records.forEach(function (transaction) {
    const isIncome = transaction.type === "Income";
    const row = $("<tr>")
      .attr("id", "transaction-row-" + transaction.id)
      .addClass("transaction-row");
    const titleCell = $("<td>").attr("data-label", "Transaction").append(
      $("<span>").addClass("transaction-title").text(transaction.title)
    );
    const categoryCell = $("<td>").attr("data-label", "Category").append(
      $("<span>").addClass("category-label").text(transaction.category)
    );
    const dateCell = $("<td>").attr("data-label", "Date").text(formatDate(transaction.date));
    const typeCell = $("<td>").attr("data-label", "Type").append(
      $("<span>")
        .addClass("type-badge " + (isIncome ? "type-income" : "type-expense"))
        .text(transaction.type)
    );
    const amountCell = $("<td>")
      .attr("data-label", "Amount")
      .addClass("text-end " + (isIncome ? "amount-income" : "amount-expense"))
      .text((isIncome ? "+" : "−") + formatCurrency(transaction.amount));
    const actionButton = $("<button>")
      .attr("type", "button")
      .addClass("delete-transaction")
      .attr("aria-label", "Delete " + transaction.title)
      .attr("title", "Delete transaction")
      .text("Delete");
    const actionCell = $("<td>").attr("data-label", "").addClass("text-end").append(actionButton);

    row.append(titleCell, categoryCell, dateCell, typeCell, amountCell, actionCell);
    tableBody.append(row);
  });
}

// Convert the input's ISO date to a readable local date without a timezone shift.
function formatDate(dateString) {
  const dateParts = dateString.split("-").map(Number);
  const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

// Apply text, type, and category filters together.
function filterTransactions() {
  const searchTerm = document.getElementById("transactionSearch").value.trim().toLowerCase();
  const selectedType = document.getElementById("typeFilter").value;
  const selectedCategory = document.getElementById("categoryFilter").value;

  const matchingTransactions = transactions.filter(function (transaction) {
    const matchesTitle = transaction.title.toLowerCase().includes(searchTerm);
    const matchesType = selectedType === "All" || transaction.type === selectedType;
    const matchesCategory = selectedCategory === "All" || transaction.category === selectedCategory;

    return matchesTitle && matchesType && matchesCategory;
  });

  renderTransactions(matchingTransactions);
}

// Build category totals and percentages from expenses only.
function renderExpenseOverview() {
  const overview = $("#expenseOverview");
  const totalExpenses = calculateTotal("Expense");
  overview.empty();

  if (totalExpenses === 0) {
    overview.append(
      $("<p>").addClass("overview-empty").text("No expenses recorded yet.")
    );
    return;
  }

  expenseCategories.forEach(function (category) {
    const categoryTotal = transactions.reduce(function (total, transaction) {
      return transaction.type === "Expense" && transaction.category === category
        ? total + transaction.amount
        : total;
    }, 0);

    if (categoryTotal === 0) {
      return;
    }

    const percentage = (categoryTotal / totalExpenses) * 100;
    const progressBar = $("<div>")
      .addClass("progress-bar")
      .attr("role", "progressbar")
      .attr("aria-label", category + " expenses")
      .attr("aria-valuenow", percentage.toFixed(1))
      .attr("aria-valuemin", "0")
      .attr("aria-valuemax", "100")
      .css("width", percentage + "%");
    const item = $("<div>").addClass("overview-item");
    const heading = $("<div>")
      .addClass("overview-item-heading")
      .append($("<span>").addClass("overview-category").text(category))
      .append(
        $("<span>")
          .addClass("overview-amount")
          .text(formatCurrency(categoryTotal) + " · " + percentage.toFixed(0) + "%")
      );
    const progress = $("<div>").addClass("progress").append(progressBar);

    item.append(heading, progress);
    overview.append(item);
  });
}

// Show a short success alert with jQuery effects.
function showSuccessMessage() {
  const successMessage = $("#successMessage");
  window.clearTimeout(successMessageTimer);
  successMessage.stop(true, true).fadeIn(180);
  successMessageTimer = window.setTimeout(function () {
    successMessage.fadeOut(250);
  }, 2800);
}

// Set up event handlers after both the page and its controls are available.
$(document).ready(function () {
  $("button").attr("type", function (index, currentType) {
    return currentType || "button";
  });
  $("input[type='text']").attr("autocomplete", "off");
  $("#transactionFormPanel").hide();
  const today = new Date();
  const hour = today.getHours();
  const greeting = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";
  $("#currentYear").text(today.getFullYear());
  $("#dashboardDate").text(
    new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "2-digit",
      year: "numeric"
    }).format(today).toUpperCase()
  );
  $("#greetingHeading").text(greeting);

  // Wire the form submission and clear custom feedback when the amount changes.
  $("#transactionForm").on("submit", function (event) {
    event.preventDefault();

    if (!validateTransactionForm()) {
      return;
    }

    const transaction = {
      id: nextTransactionId,
      title: $("#transactionTitle").val().trim(),
      amount: Number($("#transactionAmount").val()),
      type: $("#transactionType").val(),
      category: $("#transactionCategory").val(),
      date: $("#transactionDate").val()
    };

    nextTransactionId += 1;
    addTransaction(transaction);
    this.reset();
    this.classList.remove("was-validated");
    showSuccessMessage();
  });

  $("#transactionAmount").on("input", function () {
    this.setCustomValidity("");
  });

  // Use one delegated jQuery handler so newly appended delete buttons also work.
  $(".transaction-card").on("click", ".delete-transaction", function () {
    const rowId = $(this).closest("tr").attr("id");
    const transactionId = Number(rowId.replace("transaction-row-", ""));
    deleteTransaction(transactionId);
  });

  // The hero action and navbar actions use native DOM event listeners.
  document.getElementById("openTransactionForm").addEventListener("click", function () {
    $("#transactionFormPanel").stop(true, true).slideToggle(220);
    document.getElementById("formHeading").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("transactionSearch").addEventListener("input", filterTransactions);
  document.getElementById("typeFilter").addEventListener("change", filterTransactions);
  document.getElementById("categoryFilter").addEventListener("change", filterTransactions);

  document.getElementById("darkModeToggle").addEventListener("click", function () {
    const isDarkMode = document.body.classList.toggle("dark-mode");
    $(this)
      .prop("aria-pressed", isDarkMode)
      .attr("title", isDarkMode ? "Switch to light mode" : "Switch to dark mode");
    $(this).find(".theme-label").text(isDarkMode ? "Light mode" : "Dark mode");
  });

  // A reset event restores native field values and clears Bootstrap validation styling.
  $("#transactionForm").on("reset", function () {
    window.setTimeout(function () {
      document.getElementById("transactionForm").classList.remove("was-validated");
      document.getElementById("transactionAmount").setCustomValidity("");
    }, 0);
  });

  updateDashboard();
  filterTransactions();
});
