const firebaseConfig = {
  apiKey: "AIzaSyBRKCZ5DAMaK9EWNlVaYl7nD2K0P1U_K3U",
  authDomain: "expense-tracker-79e83.firebaseapp.com",
  projectId: "expense-tracker-79e83",
  storageBucket: "expense-tracker-79e83.firebasestorage.app",
  messagingSenderId: "794039465921",
  appId: "1:794039465921:web:07441ed03fe9e1b6c1a140",
  measurementId: "G-R8W1Y4G7EN"
};



let expensesList ;
let personsList ;
let expenses = [];
let persons = {};
let editingId = null;
let form;

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();


document.addEventListener("DOMContentLoaded", () => {

  form = document.getElementById("expense-form");
  personsList = document.getElementById("persons-list");
  expensesList = document.getElementById("expenses-list");

  form.addEventListener("submit", e => {

    e.preventDefault();

    if(!auth.currentUser){
      alert("Please login first");
      return;
    }

    const person = document.getElementById("person").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const note = document.getElementById("note").value.trim();

    if (!person || isNaN(amount)) return;

    saveExpense(person, amount, type, note);



    form.reset();

  });


});



  



  

   



function signup(){
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  auth.createUserWithEmailAndPassword(email,password)
  .then(()=>{
    alert("Account created");
  })
  .catch(err=>alert(err.message));
}

function login(){
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  auth.signInWithEmailAndPassword(email,password)
  .then(()=>{
    alert("Logged in");
  })
  .catch(err=>alert(err.message));
}

function logout(){
  auth.signOut();
  alert("Logged out");
}

function saveExpense(person,amount,type,note){

const user = auth.currentUser;

if(editingId){

db.collection("users")
.doc(user.uid)
.collection("expenses")
.doc(editingId)
.update({
person,
amount,type,
note,date:new Date()
})
.then(()=>{
editingId = null;
form.querySelector("button").textContent = "Add Expense";
})
.catch(err=> {
  console.error(err);
  alert("Failed to update expense");
});
}

else{

db.collection("users")
.doc(user.uid)
.collection("expenses")
.add({
person,
amount,type,
note,
date:new Date()
})
.catch(err=> {
  console.error(err);
  alert("Failed to save expense");
});
}}
let unsubscribeExpenses = null;

function loadExpenses(){

const user = auth.currentUser;

if(!user) return;

if(unsubscribeExpenses) {unsubscribeExpenses();} // detach previous listener if any

unsubscribeExpenses = db.collection("users")
.doc(user.uid)
.collection("expenses")
.orderBy("date","desc")
.onSnapshot(snapshot=>{
persons = {}; // reset persons
expenses = [];
snapshot.forEach(doc=>{
const data = doc.data();
data.id = doc.id; // keep track of doc id for deletion
expenses.push(data);
persons[data.person] = true; // keep track of unique <i class="fas fa-person-sign    "></i>

});

renderExpenses();
});


}


auth.onAuthStateChanged(user => {

if(user){
  loadExpenses();
}else{

if(unsubscribeExpenses) {unsubscribeExpenses();
  unsubscribeExpenses = null;
} // detach listener

  expenses=[];
  persons={};
  renderExpenses();
}

});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js")
    .then(() => console.log("Service Worker registered"))
    .catch(err => console.log("SW registration failed:", err));
}


function renderPersons() {

  if (!personsList) return;
  personsList.innerHTML = "";


    if (Object.keys(persons).length === 0) {
      personsList.innerHTML = "No persons yet";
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


      if (!expensesList) return;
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

        // edit
        item.querySelector(".edit").addEventListener("click", () => {

        editingId = exp.id;
        form.querySelector("button").textContent = "Update Expense";

          document.getElementById("person").value = exp.person;
          document.getElementById("amount").value = exp.amount;
          document.getElementById("type").value = exp.type;
          document.getElementById("note").value = exp.note;
        
        });


        item.querySelector(".delete").addEventListener("click", () => {
if(!confirm("Delete this expense?"))
return;
const user = auth.currentUser;

db.collection("users")
.doc(user.uid)
.collection("expenses")
.doc(exp.id)
.delete();

});

        block.appendChild(item);
      });

      expensesList.appendChild(block);
    });

    renderPersons();
  }