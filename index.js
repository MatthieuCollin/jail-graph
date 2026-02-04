const filesBayeux = [
  "assets/bases de données_délits(Bayeux 1851).csv",
  "assets/bases de données_délits(Bayeux 1856).csv",
  "assets/bases de données_délits(Bayeux 1861).csv",
];

const filesLiseux = [
  "assets/bases de données_délits(Lisieux 1851).csv",
  "assets/bases de données_délits(Lisieux 1856).csv",
  "assets/bases de données_délits(Lisieux 1861).csv",
];

const data = {bayeux: {}, lisieux: {}};
let chartInstance = null;
let filters = [];
let dateFilter = { active: false, field: '', startDate: '', endDate: '' };

function parseCSV(text) {
  nullColumns = ["1856 Bayeux", "2Y/2/20", "2Y/2/19", "Bayeux 1851", "Bayeux 1861", "2Y/2/22", "2Y/5/9", "Lisieux 1851", "1856 Lisieux", "Lisieux 1861", "2Y/5/11", "2Y/5/10", "2Mi/650/R3"];
  const [header, ...lines] = text.trim().split("\n");
  const keys = header.split(";").map((k) =>{
    if (nullColumns.includes(k.trim())) {
      return;
    }
    return formalizeFieldName(k.trim());
  });

  return lines.map(line => {
    const values = line.split(";");
    return Object.fromEntries(
      keys.map((k, i) => [k, values[i]?.trim() || ""])
    );
  });
}

function extractYear(filename) {
  const match = filename.match(/(\d{4})/);
  return match ? match[1] : null;
}

async function loadCSVsBayeux() {
  for (const file of filesBayeux) {
    const res = await fetch(file);
    const text = await res.text();
    const year = extractYear(file);
    const fileData = parseCSV(text);
    data.bayeux[year] = fileData;
  }
}

async function loadCSVsLiseux() {
  for (const file of filesLiseux) {
    const res = await fetch(file);
    const text = await res.text();
    const year = extractYear(file);
    const fileData = parseCSV(text);
    data.lisieux[year] = fileData;
  }

  console.log("DATA FINAL 👉", data);
  populateFilterSelect();
  createChart();
}

function populateFilterSelect() {
  const allKeys = new Set();
  
  Object.values(data.bayeux).forEach(yearData => {
    if (yearData.length > 0) {
      Object.keys(yearData[0]).forEach(key => allKeys.add(key));
    }
  });
  
  Object.values(data.lisieux).forEach(yearData => {
    if (yearData.length > 0) {
      Object.keys(yearData[0]).forEach(key => allKeys.add(key));
    }
  });

  const select = document.getElementById('filterSelect');
  select.innerHTML = '<option value="">-- Sélectionner un champ --</option>';
  
  Array.from(allKeys).sort().forEach(key => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = key;
    select.appendChild(option);
  });
}

function addFilter() {
  const field = document.getElementById('filterSelect').value;
  const value = document.getElementById('filterInput').value.trim();
  
  if (!field || !value) {
    alert('Veuillez sélectionner un champ et entrer une valeur');
    return;
  }
  
  const exists = filters.some(f => f.field === field && f.value === value);
  if (exists) {
    alert('Ce filtre existe déjà');
    return;
  }
  
  filters.push({ field, value });
  displayFilters();
  createChart();
  
  document.getElementById('filterSelect').value = '';
  document.getElementById('filterInput').value = '';
}

function removeFilter(index) {
  filters.splice(index, 1);
  displayFilters();
  createChart();
}

function displayFilters() {
  const container = document.getElementById('activeFilters');
  let html = '';
  
  // Afficher les autres filtres
  html += filters.map((filter, index) => `
    <div class="filter-tag">
      <strong>${filter.field}:</strong> "${filter.value}"
      <button class="remove-filter" onclick="removeFilter(${index})">✕</button>
    </div>
  `).join('');
  
  if (!dateFilter.active && filters.length === 0) {
    html = '<p style="color: #999;">Aucun filtre actif</p>';
  }
  
  container.innerHTML = html;
}

function resetAllFilters() {
  filters = [];
  dateFilter = { active: false, field: '', startDate: '', endDate: '' };
  document.getElementById('filterSelect').value = '';
  document.getElementById('filterInput').value = '';
  document.getElementById('dateFieldSelect').value = '';
  document.getElementById('startDate').value = '';
  document.getElementById('endDate').value = '';
  displayFilters();
  createChart();
}

loadCSVsBayeux();
loadCSVsLiseux();

function createChart() {
  const ctx = document.getElementById('myChart');
  
  if (chartInstance) {
    chartInstance.destroy();
  }

  // Fonction pour filtrer les données avec tous les filtres actifs
  const filterData = (yearData) => {
    let filteredData = yearData;
    
    // Appliquer les filtres texte
    if (filters.length > 0) {
      filteredData = filteredData.filter(row => {
        return filters.every(filter => {
          const value = row[filter.field]?.toLowerCase() || '';
          return value.includes(filter.value.toLowerCase());
        });
      });
    }
    
    return filteredData;
  };

  const totalFilters = filters.length + (dateFilter.active ? 1 : 0);
  const labelText = totalFilters > 0
    ? `Nombre de délits (${totalFilters} filtre${totalFilters > 1 ? 's' : ''})`
    : 'Nombre de délits';

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Bayeux 1851', 'Bayeux 1856', 'Bayeux 1861', 'Lisieux 1851', 'Lisieux 1856', 'Lisieux 1861'],
      datasets: [{
        label: labelText,
        data: [
          filterData(data.bayeux['1851'] || []).length,
          filterData(data.bayeux['1856'] || []).length,
          filterData(data.bayeux['1861'] || []).length,
          filterData(data.lisieux['1851'] || []).length,
          filterData(data.lisieux['1856'] || []).length,
          filterData(data.lisieux['1861'] || []).length
        ],
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }]
    },
    options: {
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

function formalizeFieldName(fieldName) {
  switch(fieldName) {
    case 'Inculpation':
    case 'Délit':
    case 'Condamnation':
      return 'Délit';
    case 'Lieux de résidence':
    case "Lieux d'habitation":
      return 'Lieux de résidence';
    case 'Transféré.e':
    case "Transféré.e ?":
      return 'Transféré.e';
    case 'Vêtement porté':
    case "Vêtements":
      return 'Vêtements';
    case 'Remarques':
    case "Remarque":
      return 'Remarques';
    case 'Marié.e':
    case "Marié.e ?":
      return 'Marié.e';
    default:
      return fieldName;
  }
}