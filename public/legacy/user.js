// ================= SHOW LOGGED IN USER =================

let currentUser = JSON.parse(sessionStorage.getItem("loggedInUser"));

if (currentUser) {

    let admin = document.getElementById("admin");

    if (admin) {
        admin.innerHTML = `
            <strong>${currentUser.name}</strong>
            <small>${currentUser.role}</small>
        `;
    }


    let greeting = document.querySelector(".greeting h3");

    if (greeting) {
        greeting.textContent = "Hello! " + currentUser.name;
    }

}