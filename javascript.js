document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("contact-form");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    let isValid = true;

    const firstName = form.querySelector("#first-name");
    const lastName = form.querySelector("#last-name");
    const email = form.querySelector("#email");
    const phone = form.querySelector("#phone");
    const message = form.querySelector("#message");
    const fields = [firstName, lastName, email, phone, message];

    const regex = {
      name: /^[A-Za-zÀ-ÿ\s'-]{2,30}$/, 
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 
      phone: /^\+?\d{7,15}$/
    };

    function setError(field, message) {
      const error = field.parentElement.querySelector(".error-message");
      error.textContent = message;
      field.classList.add("invalid");
      field.classList.remove("valid");
      isValid = false;
    }

    function setSuccess(field) {
      const error = field.parentElement.querySelector(".error-message");
      error.textContent = "";
      field.classList.add("valid");
      field.classList.remove("invalid");
    }

    fields.forEach((field) => {
      const value = field.value.trim();

      if (!value) {
        setError(field, "Ce champ est obligatoire.");
        return;
      }

      if (field === firstName || field === lastName) {
        if (!regex.name.test(value))
          setError(field, "Nom invalide (lettres uniquement).");
        else setSuccess(field);
      }

      if (field === email) {
        if (!regex.email.test(value))
          setError(field, "Format d'email invalide.");
        else setSuccess(field);
      }

      if (field === phone && value !== "") {
        if (!regex.phone.test(value))
          setError(field, "Numéro de téléphone invalide.");
        else setSuccess(field);
      }

      if (field === message) {
        if (value.length < 10)
          setError(field, "Le message doit contenir au moins 10 caractères.");
        else setSuccess(field);
      }
    });

    const radios = form.querySelectorAll("input[name='subject']");
    const radioError = form.querySelector(".form-r small.error-message");
    const isRadioChecked = Array.from(radios).some((r) => r.checked);
    if (!isRadioChecked) {
      radioError.textContent = "Veuillez sélectionner un sujet.";
      isValid = false;
 
    } else {
      radioError.textContent = "";
    }

    if (isValid) {
      alert(" Formulaire envoyé avec succès !");
      form.reset();
      form.querySelectorAll("input, textarea").forEach((f) =>
        f.classList.remove("valid", "invalid")
      );
    }
  });
});











// //page mission 

let missions = []; 
const missionsContainer = document.getElementById("missions-container");
const searchInput = document.getElementById("search-input");
const agencyFilter = document.getElementById("agency-filter");
const yearFilter = document.getElementById("year-filter");
const missionForm = document.getElementById("mission-form");
const tabAll = document.getElementById("tab-all");
const tabFavorites = document.getElementById("tab-favorites");
const missionSection = document.getElementById("mission-section"); 
const addMissionBtn = document.getElementById("add-mission-btn"); 
const closeMissionModalBtn = document.getElementById("close-mission-modal"); 
const missionModalTitle = missionSection ? missionSection.querySelector('.form-title') : null;
const favoritesPopup = document.getElementById("favorites-popup"); 
const favoritesPopupList = document.getElementById("favorites-popup-list"); 
async function loadMissions() {
    let localMissions = JSON.parse(localStorage.getItem("missions")) || [];
    
    if (localMissions.length === 0) {
        try {
            const response = await fetch("missions.json");
            const data = await response.json();
            missions = data;
            localStorage.setItem("missions", JSON.stringify(missions)); 
        } catch (error) {
            console.error("Erreur lors du chargement des missions JSON :", error);
            missions = []; 
        }
    } else {
        missions = localMissions;
    }

    updateFavoritesCount();
    displayMissions(missions);
}

function createMissionCardHTML(mission) {
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    const isFavorite = favorites.includes(Number(mission.id)); 
    const favoriteClass = isFavorite ? "fas fa-star" : "far fa-star";

    const agencies = Array.isArray(mission.agency) ? mission.agency.join(", ") : mission.agency;

    return `
        <div class="mission-image-container">
            <img src="${mission.image}" alt="image ${mission.name}">
        </div>
        <div class="mission-details">
            <h2>${mission.name}</h2>
            <p>
                <strong>Agence:</strong> ${agencies}<br>
                <strong>Objectif:</strong> ${mission.objective}<br>
                <strong>Date:</strong> ${mission.launchDate}
            </p>

            <button class="favorite-btn" data-id="${mission.id}">
                <i class="${favoriteClass}"></i>
                <span class="favorite-text">${isFavorite ? "Bien Ajoutée" : "Ajouter aux favoris"}</span>
            </button>

            <button class="action-btn edit-btn" data-id="${mission.id}"><i class="fas fa-edit"></i> Modifier</button>
            <button class="action-btn delete-btn" data-id="${mission.id}"><i class="fas fa-trash"></i> Supprimer</button>
        </div>
    `;
}

function displayMissions(list) {
    missionsContainer.innerHTML = ""; 
    
    list.forEach(mission => {
        const card = document.createElement("div");
        card.className = "mission-card";
        card.setAttribute("data-id", mission.id);
        
        card.innerHTML = createMissionCardHTML(mission);

        missionsContainer.appendChild(card);
    });

    attachEventListenersToCards(); 

    if (list.length === 0) {
        missionsContainer.innerHTML = '<p class="no-results">Aucune mission trouvée selon vos critères.</p>';
    }
}

function attachEventListenersToCards() {
    missionsContainer.querySelectorAll(".mission-card").forEach(card => {
        const id = Number(card.getAttribute("data-id"));
        
        card.querySelector(".edit-btn").addEventListener("click", () => editMission(id));
        card.querySelector(".delete-btn").addEventListener("click", () => deleteMission(id));
        card.querySelector(".favorite-btn").addEventListener("click", () => toggleFavorite(id));
    });
}
function createMiniCardHTML(mission) {
    const agencies = Array.isArray(mission.agency) ? mission.agency.join(", ") : mission.agency;
    
    return `
        <div class="mini-mission-card">
            <img src="${mission.image}" alt="${mission.name}" class="mini-mission-img">
            <div class="mini-mission-details">
                <h4>${mission.name}</h4>
                <p>${agencies}</p>
            </div>
            <span class="mini-mission-close" data-id="${mission.id}">&times;</span>
        </div>
    `;
}

function filterMissions() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedAgency = agencyFilter.value;
    const selectedYear = yearFilter.value;

    const currentActiveTab = document.querySelector(".active-tab").id;

    let missionsToFilter = [...missions];

    if (currentActiveTab === "tab-favorites") {
        const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
        missionsToFilter = missionsToFilter.filter(mission => favorites.includes(Number(mission.id)));
    }

    const filtered = missionsToFilter.filter(mission => {
        const agencies = Array.isArray(mission.agency) ? mission.agency.join(", ") : mission.agency;

        const matchesText =
            mission.name.toLowerCase().includes(searchText) ||
            agencies.toLowerCase().includes(searchText) ||
            mission.objective.toLowerCase().includes(searchText) || 
            mission.launchDate.startsWith(searchText);

        const matchesAgency = selectedAgency === "all" || (Array.isArray(mission.agency) ? mission.agency.includes(selectedAgency) : mission.agency === selectedAgency);

        const matchesYear = !selectedYear || mission.launchDate.startsWith(selectedYear);

        return matchesText && matchesAgency && matchesYear;
    });

    displayMissions(filtered);
}

function openMissionModal(title) {
    if (missionSection) {
        if (missionModalTitle) {
            missionModalTitle.textContent = title;
        }
        missionSection.style.display = 'flex'; 
    }
}

missionForm.addEventListener("submit", e => {
    e.preventDefault();

    const id = document.getElementById("mission-id").value;
    const name = document.getElementById("mission-name").value;
    const agencyInput = document.getElementById("mission-agency").value;
    const agency = agencyInput.split(',').map(a => a.trim()).filter(a => a.length > 0); 
    
    const objective = document.getElementById("mission-objective").value;
    const launchDate = document.getElementById("mission-launchDate").value;
    const image = document.getElementById("mission-image").value;

    if (id) {
        const index = missions.findIndex(m => Number(m.id) === Number(id));
        missions[index] = { id: Number(id), name, agency, objective, launchDate, image };
    } else {
        const newId = missions.length > 0 ? Math.max(...missions.map(m => Number(m.id))) + 1 : 1;
        missions.push({ id: newId, name, agency, objective, launchDate, image });
    }

    localStorage.setItem("missions", JSON.stringify(missions));
    displayMissions(missions); 
   closeMissionModal();
    
});

function editMission(id) {
    const mission = missions.find(m => Number(m.id) === Number(id));
    if (!mission) return;
    
    document.getElementById("mission-id").value = mission.id;
    document.getElementById("mission-name").value = mission.name;
    document.getElementById("mission-agency").value = Array.isArray(mission.agency) ? mission.agency.join(", ") : mission.agency;
    document.getElementById("mission-objective").value = mission.objective;
    document.getElementById("mission-launchDate").value = mission.launchDate;
    document.getElementById("mission-image").value = mission.image;
openMissionModal("Modifier la Mission Spatiale");
}

function deleteMission(id) {
    if (confirm("Voulez-vous vraiment supprimer cette mission ?")) {
        missions = missions.filter(m => Number(m.id) !== Number(id)); 
        
        let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
        favorites = favorites.filter(favId => Number(favId) !== Number(id));
        localStorage.setItem("favorites", JSON.stringify(favorites));
        
        localStorage.setItem("missions", JSON.stringify(missions));
        updateFavoritesCount();
        displayMissions(missions);
    }
}

function toggleFavorite(id) {
    id = Number(id);
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    favorites = favorites.map(Number);

    if (favorites.includes(id)) {
        favorites = favorites.filter(favId => favId !== id);
    } else {
        favorites.push(id);
    }

    localStorage.setItem("favorites", JSON.stringify(favorites));
    updateFavoritesCount();

    const card = document.querySelector(`.mission-card[data-id="${id}"]`);
    if (card) {
        const starIcon = card.querySelector(".favorite-btn i");
        const starText = card.querySelector(".favorite-text");
        if (favorites.includes(id)) {
            starIcon.classList.remove("far");
            starIcon.classList.add("fas");
            starText.textContent = "Bien Ajoutée";
        } else {
            starIcon.classList.remove("fas");
            starIcon.classList.add("far");
            starText.textContent = "Ajouter aux favoris";
        }
    }
    
    if (document.getElementById("tab-favorites").classList.contains("active-tab")) {
        const favoriteMissions = missions.filter(mission => favorites.includes(Number(mission.id)));
        displayMissions(favoriteMissions);
    }
  if (favoritesPopup && favoritesPopup.style.display === "block") {
        updateMiniPopupContent(favorites);
    }
}
function updateMiniPopupContent(currentFavorites) {
    const favoriteMissions = missions.filter(mission => currentFavorites.includes(Number(mission.id)));
    
    if (favoritesPopupList) {
        if (favoriteMissions.length > 0) {
             favoritesPopupList.innerHTML = favoriteMissions.map(createMiniCardHTML).join('');
        } else {
             favoritesPopupList.innerHTML = '<p class="no-favorites">Aucune mission favorite.</p>';
        }
        attachMiniPopupListeners();
    }
}

function updateFavoritesCount() {
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    document.getElementById("favorites-count").textContent = favorites.length;
}

searchInput.addEventListener("input", filterMissions);
agencyFilter.addEventListener("change", filterMissions);
yearFilter.addEventListener("change", filterMissions);

function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active-tab"));
    document.getElementById(tabId).classList.add("active-tab");

    if (tabId === "tab-all") {
        displayMissions(missions);
    } else if (tabId === "tab-favorites") {
        filterMissions(); 
    }
}

tabAll.addEventListener("click", () => switchTab("tab-all"));

if (addMissionBtn) {
    addMissionBtn.addEventListener("click", () => {
        closeMissionModal(); 
        openMissionModal("Ajouter une Nouvelle Mission");
    });
}

if (closeMissionModalBtn) {
    closeMissionModalBtn.addEventListener('click', closeMissionModal);
}

if (missionSection) {
    missionSection.addEventListener('click', (e) => {
        if (e.target.id === 'mission-section') {
            closeMissionModal();
        }
    });
}
tabFavorites.addEventListener("click", (e) => {
  e.stopPropagation(); 
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    const favoriteMissions = missions.filter(mission => favorites.includes(Number(mission.id)));
   if (favoritesPopupList) {
        if (favoriteMissions.length > 0) {
            favoritesPopupList.innerHTML = favoriteMissions.map(createMiniCardHTML).join('');
        } else {
            favoritesPopupList.innerHTML = '<p class="no-favorites">Aucune mission favorite.</p>';
        }
        
        attachMiniPopupListeners();
    }

    if (favoritesPopup) {
         if (favoritesPopup.style.display === "block") {
             favoritesPopup.style.display = "none";
         } else {
             favoritesPopup.style.display = "block";
         }
    }
    
   
});

function attachMiniPopupListeners() {
    if (favoritesPopupList) {
        favoritesPopupList.querySelectorAll(".mini-mission-close").forEach(closeBtn => {
            closeBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const id = Number(e.target.getAttribute("data-id"));
                toggleFavorite(id); 
            });
        });
    }
}

document.addEventListener('click', (e) => {
    if (favoritesPopup && favoritesPopup.style.display === "block" && !favoritesPopup.contains(e.target) && !tabFavorites.contains(e.target)) {
        favoritesPopup.style.display = "none";
    }
});

document.addEventListener("DOMContentLoaded", loadMissions);

function closeMissionModal() {
    if (missionSection) {
        missionSection.style.display = 'none';
    }
    missionForm.reset(); 
    document.getElementById("mission-id").value = "";
}
