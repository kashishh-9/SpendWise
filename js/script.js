console.log("SpendWise is ready!");
const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = document.getElementById("register-name").value.trim();
    const email = document
      .getElementById("register-email")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("register-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;
    if (!name || !email || !password) {
      alert("Please fill in all fields!");
      return;
    }
    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    const user = {
      name: name,
      email: email,
      password: password,
    };
    localStorage.setItem("spendWiseUser", JSON.stringify(user));
    alert("Account created successfully!");
    window.location.href = "login.html";
  });
}
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const email = document
      .getElementById("login-email")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("login-password").value;
    const savedUser = JSON.parse(localStorage.getItem("spendWiseUser"));
    if (!savedUser) {
      alert("No account found. Please register first.");
      return;
    }
    if (email === savedUser.email && password === savedUser.password) {
      localStorage.setItem("spendWiseCurrentUser", JSON.stringify(savedUser));
      alert("Login successful!");
      window.location.href = "dashboard.html";
    } else {
      alert("Invalid email or password!");
    }
  });
}
const dashboardMain = document.querySelector(".dashboard-main");
const currentUser = JSON.parse(localStorage.getItem("spendWiseCurrentUser"));
if (dashboardMain && !currentUser) {
  window.location.href = "login.html";
}
if (dashboardMain && currentUser) {
  const welcomeMessage = document.getElementById("welcome-message");
  if (welcomeMessage) {
    welcomeMessage.textContent = "Welcome back, " + currentUser.name + "!";
  }
  const logoutButton = document.getElementById("logout-btn");

  if (logoutButton) {
    logoutButton.addEventListener("click", function () {
      const confirmLogout = confirm("Are you sure you want to logout?");

      if (confirmLogout) {
        localStorage.removeItem("spendWiseCurrentUser");
        window.location.href = "login.html";
      }
    });
  }
}
function getTransactionStorageKey() {
  if (!currentUser) return null;
  return "spendWiseTransactions_" + currentUser.email;
}
function getTransactions() {
  const storageKey = getTransactionStorageKey();
  if (!storageKey) return [];
  let savedTransactions = localStorage.getItem(storageKey);
  if (savedTransactions === null) {
    const oldTransactions = localStorage.getItem("spendWiseTransactions");
    if (oldTransactions !== null) {
      savedTransactions = oldTransactions;
      localStorage.setItem(storageKey, savedTransactions);
      localStorage.removeItem("spendWiseTransactions");
    }
  }
  return JSON.parse(savedTransactions || "[]");
}
function saveTransactions(transactions) {
  const storageKey = getTransactionStorageKey();
  if (!storageKey) return;
  localStorage.setItem(storageKey, JSON.stringify(transactions));
}
const transactionForm = document.getElementById("transaction-form");
if (transactionForm && currentUser) {
  transactionForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const type = document.getElementById("transaction-type").value;
    const description = document
      .getElementById("transaction-description")
      .value.trim();
    const amount = Number(document.getElementById("transaction-amount").value);
    const category = document.getElementById("transaction-category").value;
    const date = document.getElementById("transaction-date").value;
    if (!description || !category || !date) {
      alert("Please fill in all transaction details!");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid amount!");
      return;
    }
    const transaction = {
      id: Date.now() + Math.random(),
      type: type,
      description: description,
      amount: amount,
      category: category,
      date: date,
    };
    const transactions = getTransactions();
    transactions.push(transaction);
    saveTransactions(transactions);
    transactionForm.reset();
    renderTransactions();
    updateSummary();
    updateAnalytics();
    alert("Transaction added successfully!");
  });
}

function renderTransactions() {
  const transactionList = document.getElementById("transaction-list");
  if (!transactionList || !currentUser) return;
  const transactions = getTransactions();
  transactionList.innerHTML = "";
  const searchInput = document.getElementById("search-transaction");
  const searchText = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const categoryFilter = document.getElementById("filter-category");
  const selectedCategory = categoryFilter ? categoryFilter.value : "All";
  const filteredTransactions = transactions.filter(function (transaction) {
    const matchesSearch = transaction.description
      .toLowerCase()
      .includes(searchText);
    const matchesCategory =
      selectedCategory === "All" || transaction.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });
  if (filteredTransactions.length === 0) {
    transactionList.textContent =
      transactions.length === 0
        ? "No transactions yet."
        : "No matching transactions found.";
    return;
  }
  filteredTransactions.forEach(function (transaction) {
    const item = document.createElement("div");
    item.className = "transaction-item";
    const details = document.createElement("div");
    details.className = "transaction-details";
    const heading = document.createElement("h3");
    heading.textContent = transaction.description;
    const information = document.createElement("p");
    information.textContent = transaction.category + " • " + transaction.date;
    const amount = document.createElement("p");
    amount.className =
      transaction.type === "income"
        ? "transaction-income"
        : "transaction-expense";
    const sign = transaction.type === "income" ? "+" : "-";
    amount.textContent = sign + "₹" + transaction.amount;
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", function () {
      const updatedTransactions = getTransactions().filter(
        function (existingTransaction) {
          return existingTransaction.id !== transaction.id;
        },
      );
      saveTransactions(updatedTransactions);
      renderTransactions();
      updateSummary();
      updateAnalytics();
    });
    details.appendChild(heading);
    details.appendChild(information);
    item.appendChild(details);
    item.appendChild(amount);
    item.appendChild(deleteButton);
    transactionList.appendChild(item);
  });
}

function updateSummary() {
  if (!currentUser) return;
  const transactions = getTransactions();
  let totalIncome = 0;
  let totalExpenses = 0;
  transactions.forEach(function (transaction) {
    if (transaction.type === "income") {
      totalIncome += transaction.amount;
    } else if (transaction.type === "expense") {
      totalExpenses += transaction.amount;
    }
  });
  const balance = totalIncome - totalExpenses;
  const balanceElement = document.getElementById("balance-total");
  const incomeElement = document.getElementById("income-total");
  const expenseElement = document.getElementById("expense-total");
  if (balanceElement) {
    balanceElement.textContent = "₹" + balance.toLocaleString("en-IN");
  }
  if (incomeElement) {
    incomeElement.textContent = "₹" + totalIncome.toLocaleString("en-IN");
  }
  if (expenseElement) {
    expenseElement.textContent = "₹" + totalExpenses.toLocaleString("en-IN");
  }
}

function updateAnalytics() {
  const analyticsSummary = document.getElementById("analytics-summary");
  if (!analyticsSummary || !currentUser) return;
  const transactions = getTransactions();
  analyticsSummary.innerHTML = "";
  const categoryTotals = {};
  transactions.forEach(function (transaction) {
    if (transaction.type === "expense") {
      const category = transaction.category;
      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
      }
      categoryTotals[category] += transaction.amount;
    }
  });

  const totalSpending = Object.values(categoryTotals).reduce(function (
    total,
    amount,
  ) {
    return total + amount;
  }, 0);

  if (totalSpending === 0) {
    analyticsSummary.textContent = "No expenses to analyse yet.";
    return;
  }

  for (let category in categoryTotals) {
    const categoryItem = document.createElement("div");
    categoryItem.className = "analytics-item";
    const heading = document.createElement("h3");
    heading.textContent = category;
    const amount = document.createElement("p");
    amount.textContent = "₹" + categoryTotals[category].toLocaleString("en-IN");
    const percentage = (categoryTotals[category] / totalSpending) * 100;
    const percentageText = document.createElement("span");
    percentageText.className = "analytics-percentage";
    percentageText.textContent = percentage.toFixed(1) + "%";
    const progressBar = document.createElement("div");
    progressBar.className = "progress-bar";
    const progressFill = document.createElement("div");
    progressFill.className = "progress-fill";
    progressFill.style.width = percentage + "%";
    progressBar.appendChild(progressFill);
    categoryItem.appendChild(heading);
    categoryItem.appendChild(amount);
    categoryItem.appendChild(percentageText);
    categoryItem.appendChild(progressBar);
    analyticsSummary.appendChild(categoryItem);
  }
}

const searchInput = document.getElementById("search-transaction");
if (searchInput) {
  searchInput.addEventListener("input", function () {
    renderTransactions();
  });
}
const categoryFilter = document.getElementById("filter-category");
if (categoryFilter) {
  categoryFilter.addEventListener("change", function () {
    renderTransactions();
  });
}

const profileUser = JSON.parse(localStorage.getItem("spendWiseCurrentUser"));

if (profileUser) {
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const profileAvatar = document.getElementById("profile-avatar");

  if (profileName) {
    profileName.textContent = profileUser.name;
  }

  if (profileEmail) {
    profileEmail.textContent = profileUser.email;
  }

  if (profileAvatar) {
    profileAvatar.textContent = profileUser.name.charAt(0).toUpperCase();
  }
}

if (dashboardMain && currentUser) {
  renderTransactions();
  updateSummary();
  updateAnalytics();
}
