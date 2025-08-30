document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("expense-form");
  const expensesList = document.getElementById("expenses-list");
  const personsList = document.getElementById("persons-list");

  let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
  let persons = JSON.parse(localStorage.getItem("persons")) || {}; // store persons permanently

  function saveExpenses() {
    localStorage.setItem("expenses", JSON.stringify(expenses));
    localStorage.setItem("persons", JSON.stringify(persons));
  }

  function renderPersons() {
    personsList.innerHTML = "";

    if (Object.keys(persons).length === 0) {
      personsList.textContent = "No persons yet";
      return;
    }

    Object.keys(persons).forEach(person => {
      // calculate net balance (lent - borrow) from expenses
      let lent = 0, borrow = 0;
      expenses.forEach(e => {
        if (e.person === person) {
          if (e.type === "lent") lent += e.amount;
          else borrow += e.amount;
        }
      });
      const balance = lent - borrow;

      const div = document.createElement("div");
      div.className = "person-item";
      div.innerHTML = `
        <span><strong>${person}</strong></span>
        <span>Balance: 
          <strong style="color:${balance >= 0 ? 'green' : 'red'}">₹${balance}</strong>
        </span>
      `;
      personsList.appendChild(div);
    });
  }

  function renderExpenses() {
    expensesList.innerHTML = "";

    if (expenses.length === 0) {
      expensesList.textContent = "No expenses yet";
      renderPersons(); // update persons block still
      return;
    }

    // Group by person
    const grouped = {};
    expenses.forEach((exp, index) => {
      if (!grouped[exp.person]) grouped[exp.person] = [];
      grouped[exp.person].push({ ...exp, index });
    });

    Object.keys(grouped).forEach(person => {
      const block = document.createElement("div");
      block.className = "person-block";

      let totalLent = 0, totalBorrow = 0;
      grouped[person].forEach(e => {
        if (e.type === "lent") totalLent += e.amount;
        else totalBorrow += e.amount;
      });

      const header = document.createElement("div");
      header.className = "person-header";
      header.innerHTML = `
        <span>${person}</span>
        <span>Total Lent: ₹${totalLent} | Total Borrow: ₹${totalBorrow}</span>
      `;
      block.appendChild(header);

      grouped[person].forEach(exp => {
        const item = document.createElement("div");
        item.className = "expense";
        item.innerHTML = `
          <span>${exp.type === "lent" ? "🟢 Lent" : "🔴 Borrow"} ₹${exp.amount} - ${exp.note || "No note"}</span>
          <div class="actions">
            <button class="edit">Edit</button>
            <button class="delete">Delete</button>
          </div>
        `;

        // delete
        item.querySelector(".delete").addEventListener("click", () => {
          expenses.splice(exp.index, 1);
          saveExpenses();
          renderExpenses();
        });

        // edit
        item.querySelector(".edit").addEventListener("click", () => {
          document.getElementById("person").value = exp.person;
          document.getElementById("amount").value = exp.amount;
          document.getElementById("type").value = exp.type;
          document.getElementById("note").value = exp.note;
          expenses.splice(exp.index, 1); // remove old
          saveExpenses();
          renderExpenses();
        });

        block.appendChild(item);
      });

      expensesList.appendChild(block);
    });

    renderPersons();
  }

  form.addEventListener("submit", e => {
    e.preventDefault();

    const person = document.getElementById("person").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const note = document.getElementById("note").value.trim();

    if (!person || isNaN(amount)) return;

    // keep person permanently
    if (!persons[person]) persons[person] = true;

    expenses.push({ person, amount, type, note });
    saveExpenses();
    renderExpenses();
    form.reset();
  });

  renderExpenses();
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js")
    .then(() => console.log("Service Worker registered"))
    .catch(err => console.log("SW registration failed:", err));
}

