let missions = JSON.parse(localStorage.getItem("missions")) || [];
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

async function loadMissions() {
  try {
    if (!missions.length) {
      const response = await fetch("./missions.json");
      const data = await response.json();
      missions = data.cardjson;
      localStorage.setItem("missions", JSON.stringify(missions));
    }
    displayMissions(missions);
  } catch (error) {
    console.error("Erreur lors du chargement des missions :", error);
  }
}

function displayMissions(list) {
  const container = document.getElementById("missions-container");
  container.innerHTML = "";
  document.getElementById("favorites-count").textContent = favorites.length;

  list.forEach((mission) => {
    const isFavorite = favorites.includes(mission.id);
    const favoriteClass = isFavorite ? "fas fa-star" : "far fa-star";

    const missionCard = `
      <div class="mission-card" id="mission-${mission.id}" data-mission-id="${mission.id}">
        <div class="mission-image-container">
          <img src="${mission.image}" alt="image${mission.name}">
        </div>
        <div class="mission-details">
          <h2>${mission.name}</h2>
          <p><strong>Agence:</strong> ${mission.agency}<br>
          <strong>Objectif:</strong> ${mission.objective}<br>
          <strong>Date:</strong> ${mission.launchDate}</p>

          <button class="favorite-btn">
            <i class="${favoriteClass}"></i> 
            <span class="favorite-text">${isFavorite ? "Bien Ajoutée" : "Ajouter aux favoris"}</span>
          </button>

          <button class="action-btn edit-btn"><i class="fas fa-edit"></i> Modifier</button>
          <button class="action-btn delete-btn"><i class="fas fa-trash"></i> Supprimer</button>
        </div>
      </div>
    `;
    container.innerHTML += missionCard;
  });

  attachMissionEventListeners();
}

function attachMissionEventListeners() {
  document.querySelectorAll(".favorite-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = parseInt(e.currentTarget.closest(".mission-card").dataset.missionId);
      toggleFavorite(id);
    });
  });

  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = parseInt(e.currentTarget.closest(".mission-card").dataset.missionId);
      openMissionFormForEdit(id);
    });
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = parseInt(e.currentTarget.closest(".mission-card").dataset.missionId);
      deleteMission(id);
    });
  });
}

function toggleFavorite(id) {
  const index = favorites.indexOf(id);
  const button = document.querySelector(`#mission-${id} .favorite-btn`);

  if (index === -1) {
    favorites.push(id);
    button.innerHTML = `<i class="fas fa-star"></i> <span class="favorite-text">Ajoutée</span>`;
    showNotification(`La mission ${id} a été ajoutée aux favoris !`);
  } else {
    favorites.splice(index, 1);
    button.innerHTML = `<i class="far fa-star"></i> <span class="favorite-text">Ajouter aux favoris</span>`;
    showNotification(`La mission ${id} a été supprimée des favoris !`);
  }

  localStorage.setItem("favorites", JSON.stringify(favorites));
  document.getElementById("favorites-count").textContent = favorites.length;

  const currentActiveTab = document.querySelector(".tab-btn.active-tab");
  if (currentActiveTab && currentActiveTab.id === "tab-favorites") {
    showMissions("favorites");
  }
}

function filterAndSearchMissions() {
  const keyword = document.getElementById("search-input").value.toLowerCase();
  const agency = document.getElementById("agency-filter").value;
  const year = document.getElementById("year-filter").value;
  const type = document.getElementById("type-filter").value.toLowerCase();

  const filteredList = missions.filter((mission) => {
    const matchesKeyword =
      mission.name.toLowerCase().includes(keyword) ||
      mission.agency.toLowerCase().includes(keyword) ||
      mission.objective.toLowerCase().includes(keyword) ||
      mission.launchDate.includes(keyword);
    const matchesAgency = agency === "all" || mission.agency.includes(agency);
    const matchesYear = !year || mission.launchDate.startsWith(year);
    const matchesType = !type || mission.objective.toLowerCase().includes(type);
    return matchesKeyword && matchesAgency && matchesYear && matchesType;
  });

  displayMissions(filteredList.length ? filteredList : []);

  if (filteredList.length === 0) {
    document.getElementById("missions-container").innerHTML =
      '<p style="text-align:center; margin-top:50px;">Aucun résultat ne correspond à la recherche et aux filtres</p>';
  }
}

const missionForm = document.getElementById("mission-form");

missionForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const formData = new FormData(this);
  const missionData = {};
  formData.forEach((value, key) => (missionData[key] = value));

  const missionId = missionData.id ? parseInt(missionData.id) : null;

  if (missionId) {
    editMission(missionId, missionData);
  } else {
    addMission(missionData);
  }

  this.reset();
  document.getElementById("mission-id").value = "";
});

function openMissionFormForEdit(id) {
  const mission = missions.find((m) => m.id === id);
  if (!mission) return showNotification("Mission introuvable !");

  document.getElementById("mission-id").value = mission.id;
  document.getElementById("mission-name").value = mission.name;
  document.getElementById("mission-agency").value = mission.agency;
  document.getElementById("mission-objective").value = mission.objective;
  document.getElementById("mission-launchDate").value = mission.launchDate;
  document.getElementById("mission-image").value = mission.image;

  window.scrollTo({ top: document.getElementById("mission-section").offsetTop, behavior: "smooth" });
}

function addMission(missionData) {
  if (!validateForm(missionData, "mission-form")) return;

  const newId = missions.length ? Math.max(...missions.map((m) => m.id)) + 1 : 1;
  const newMission = { id: newId, ...missionData };
  missions.push(newMission);

  displayMissions(missions);
  showNotification(`La mission « ${newMission.name} » a été ajoutée avec succès !`);
}

function editMission(id, updatedData) {
  if (!validateForm(updatedData, "mission-form")) return;

  const index = missions.findIndex((mission) => mission.id === id);
  if (index !== -1) {
    missions[index] = { ...missions[index], ...updatedData };
    displayMissions(missions);
    showNotification(`La mission n° ${id} a été mise à jour avec succès`);
  } else {
    showNotification(`Désolé, la mission n° ${id} est introuvable.`);
  }
}

function deleteMission(id) {
  if (!confirm(`Êtes-vous sûr de vouloir supprimer la mission numéro ${id}?`)) return;

  missions = missions.filter((mission) => mission.id !== id);
  favorites = favorites.filter((favId) => favId !== id);

  localStorage.setItem("favorites", JSON.stringify(favorites));
  document.getElementById("favorites-count").textContent = favorites.length;

  displayMissions(missions);
  showNotification(`La mission n° ${id} a été supprimée avec succès`);
}

function validateForm(data, formId) {
  const formElement = document.getElementById(formId);
  let formIsValid = true;
  const requiredFields = ["name", "agency", "objective", "launchDate", "image"];

  requiredFields.forEach((fieldName) => {
    const input = formElement.querySelector(`[name="${fieldName}"]`);
    const value = data[fieldName]?.trim() || "";
    const errorElement = input.closest(".form").querySelector(".error-message");

    input.classList.remove("is-valid", "is-invalid");
    if (errorElement) errorElement.style.display = "none";

    if (!value) {
      input.classList.add("is-invalid");
      if (errorElement) {
        errorElement.textContent = `Le champ « ${fieldName.toUpperCase()} » est obligatoire.`;
        errorElement.style.display = "block";
      }
      formIsValid = false;
    } else {
      input.classList.add("is-valid");
    }
  });

  const dateInput = formElement.querySelector('[name="launchDate"]');
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (dateInput && !dateRegex.test(data.launchDate)) {
    dateInput.classList.remove("is-valid");
    dateInput.classList.add("is-invalid");
    const errorElement = dateInput.closest(".form").querySelector(".error-message");
    if (errorElement) {
      errorElement.textContent = "Le format de la date est YYYY-MM-DD.";
      errorElement.style.display = "block";
    }
    formIsValid = false;
  }

  if (!formIsValid) showNotification("Veuillez vérifier les champs obligatoires et corriger les erreurs. ❌");
  return formIsValid;
}

function showMissions(type) {
  if (type === "all") displayMissions(missions);
  else if (type === "favorites") {
    const favMissions = missions.filter((m) => favorites.includes(m.id));
    displayMissions(favMissions.length ? favMissions : []);
  }
}

function setActiveTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((tab) => tab.classList.remove("active-tab"));
  document.getElementById(tabId)?.classList.add("active-tab");
}

function showNotification(msg) {
  const notif = document.getElementById("notification");
  if (!notif) return;
  notif.textContent = msg;
  notif.classList.add("show");
  setTimeout(() => notif.classList.remove("show"), 3000);
}

document.addEventListener("DOMContentLoaded", () => {
  loadMissions();

  document.getElementById("search-input").addEventListener("input", filterAndSearchMissions);
  document.getElementById("agency-filter").addEventListener("change", filterAndSearchMissions);
  document.getElementById("year-filter").addEventListener("change", filterAndSearchMissions);
  document.getElementById("type-filter").addEventListener("input", filterAndSearchMissions);

  document.getElementById("tab-all").addEventListener("click", () => { showMissions("all"); setActiveTab("tab-all"); });
  document.getElementById("tab-favorites").addEventListener("click", () => { showMissions("favorites"); setActiveTab("tab-favorites"); });
});
