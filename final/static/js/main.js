// ==========================================
// 1. ESTRUCTURAS DE DATOS EN JAVASCRIPT
// ==========================================
class Node {
    constructor(data) {
        this.data = data;
        this.next = null;
    }
}

class ClinicalStack {
    constructor() {
        this.top = null;
        this.size = 0;
    }
    push(data) {
        const newNode = new Node(data);
        if (this.top !== null) {
            newNode.next = this.top;
        }
        this.top = newNode;
        this.size++;
    }
    pop() {
        if (this.top === null) return null;
        const poppedNode = this.top;
        this.top = this.top.next;
        this.size--;
        return poppedNode.data;
    }
}

const historyStack = new ClinicalStack();

let listaHistorial = [];
let ordenActual = 'tiempo';
let pacienteSesion = "";

// ==========================================
// 2. CONTROL DE ACCESO
// ==========================================
const loginForm = document.getElementById('loginForm');
const loginSection = document.getElementById('loginSection');
const dashboardSection = document.getElementById('dashboardSection');
const logoutBtn = document.getElementById('logoutBtn');
const activeMedic = document.getElementById('activeMedic');

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const patientName = document.getElementById('username').value;

    if (patientName.trim() !== '') {
        pacienteSesion = patientName.trim();
        activeMedic.innerText = pacienteSesion;
        loginSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
    } else {
        alert('Por favor, ingrese un nombre válido para continuar.');
    }
});

logoutBtn.addEventListener('click', () => {
    loginForm.reset();
    pacienteSesion = "";
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('treeView').classList.add('hidden');
    document.getElementById('searchInput').value = ""; // Limpiar buscador al salir
    dashboardSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
});

// ==========================================
// 3. EVENTOS Y LLAMADA A PYTHON
// ==========================================
const imageInput = document.getElementById('imageInput');
const imagePreview = document.getElementById('imagePreview');
const uploadForm = document.getElementById('uploadForm');
const analyzeBtn = document.getElementById('analyzeBtn');
const popBtn = document.getElementById('popBtn');
const sortControls = document.getElementById('sortControls');
const searchInput = document.getElementById('searchInput'); // Nueva variable del buscador

imageInput.addEventListener('change', () => {
    if (imageInput.files && imageInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            imagePreview.style.display = 'block';
        };
        reader.readAsDataURL(imageInput.files[0]);
    }
});

uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!imageInput.files || imageInput.files.length === 0) {
        alert('Por favor, seleccione un archivo de imagen antes de continuar.');
        return;
    }
    
    const file = imageInput.files[0];
    analyzeBtn.disabled = true;
    analyzeBtn.innerText = "Calculando...";
    document.getElementById('treeView').classList.remove('hidden');
    
    document.getElementById('nodeRoot').className = "tree-node active-branch";
    document.getElementById('nodeIA').className = "tree-node";
    document.getElementById('nodeResultado').className = "tree-node";
    document.getElementById('treeOutput').innerText = "Analizando píxeles...";

    const formData = new FormData();
    formData.append('image', file);

    try {
        setTimeout(() => {
            document.getElementById('nodeIA').className = "tree-node active-branch";
        }, 500);

        const response = await fetch('/predict', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.status === "error" && data.error_clinico) {
            document.getElementById('nodeResultado').className = "tree-node";
            document.getElementById('treeOutput').innerHTML = `<span style="color:orange; font-weight:bold;">Rechazado</span>`;
            alert(data.mensaje);
            return;
        }

        if (response.ok) {
            document.getElementById('nodeResultado').className = "tree-node active-branch";
            const colorStatus = data.condicion === 'Sano' ? 'green' : 'red';
            document.getElementById('treeOutput').innerHTML = `<span style="color:${colorStatus}">${data.condicion}</span> (${data.confianza})`;

            const newRecord = {
                timestamp: new Date().toLocaleTimeString(),
                filename: file.name,
                condicion: data.condicion,
                diagnostico: data.diagnostico,
                confianza: data.confianza,
                paciente: pacienteSesion
            };

            historyStack.push(newRecord);
            listaHistorial.push(newRecord);
            
            renderHistory();
        } else {
            alert('Error en el Servidor IA: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('No se pudo establecer conexión con Python.');
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerText = "Ejecutar Diagnóstico Computarizado";
    }
});

popBtn.addEventListener('click', () => {
    const removed = historyStack.pop();
    if (removed) {
        listaHistorial.pop();
        alert(`Se eliminó del historial el reporte: ${removed.filename}`);
        renderHistory();
    }
});

// ==========================================
// 4. LÓGICA DE BÚSQUEDA Y ORDENAMIENTO
// ==========================================

// Evento que se dispara cada vez que el usuario escribe en el buscador
searchInput.addEventListener('input', () => {
    renderHistory();
});

document.getElementById('sortTimeBtn').addEventListener('click', (e) => {
    ordenActual = 'tiempo';
    updateActiveButton(e.target);
    renderHistory();
});

document.getElementById('sortDescBtn').addEventListener('click', (e) => {
    ordenActual = 'desc';
    updateActiveButton(e.target);
    renderHistory();
});

document.getElementById('sortAscBtn').addEventListener('click', (e) => {
    ordenActual = 'asc';
    updateActiveButton(e.target);
    renderHistory();
});

function updateActiveButton(activeBtn) {
    document.querySelectorAll('.sort-btn').forEach(btn => btn.classList.remove('active'));
    activeBtn.classList.add('active');
}

// Dibujar la Lista en la interfaz con filtros aplicados
function renderHistory() {
    const historyContainer = document.getElementById('historyContainer');
    historyContainer.innerHTML = '';

    if (listaHistorial.length === 0) {
        historyContainer.innerHTML = `<p style="color: #94a3b8; font-style: italic;">No se registran evaluaciones en su historial actual.</p>`;
        popBtn.classList.add('hidden');
        sortControls.classList.add('hidden');
        searchInput.classList.add('hidden'); // Ocultar buscador si no hay datos
        return;
    }

    popBtn.classList.remove('hidden');
    sortControls.classList.remove('hidden');
    searchInput.classList.remove('hidden'); // Mostrar buscador si hay datos

    // 1. OBTENER EL TÉRMINO DE BÚSQUEDA Y FILTRAR
    const textoBuscado = searchInput.value.toLowerCase().trim();
    
    let recordsAVisualizar = listaHistorial.filter(record => 
        record.paciente.toLowerCase().includes(textoBuscado)
    );

    // Mensaje si no hay coincidencias en la búsqueda
    if (recordsAVisualizar.length === 0) {
        historyContainer.innerHTML = `<p style="color: #94a3b8; font-style: italic;">No se encontraron diagnósticos para el paciente: "${searchInput.value}".</p>`;
        return;
    }

    // 2. ORDENAR LOS RESULTADOS FILTRADOS
    if (ordenActual === 'desc') {
        recordsAVisualizar.sort((a, b) => parseFloat(b.confianza) - parseFloat(a.confianza));
    } else if (ordenActual === 'asc') {
        recordsAVisualizar.sort((a, b) => parseFloat(a.confianza) - parseFloat(b.confianza));
    } else {
        recordsAVisualizar.reverse(); // Orden cronológico original
    }

    // 3. RENDERIZAR TARJETAS
    recordsAVisualizar.forEach(record => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'history-item';
        const badgeClass = record.condicion === 'Sano' ? 'badge-sano' : 'badge-lesion';

        itemDiv.innerHTML = `
            <strong>🕒 Hora:</strong> ${record.timestamp} | 📄 <strong>Archivo:</strong> ${record.filename}<br>
            <strong>👤 Paciente:</strong> <span style="background-color: #fef08a; padding: 2px 4px; border-radius: 4px;">${record.paciente}</span><br>
            <strong>🔍 Conclusión:</strong> <span class="status-badge ${badgeClass}">${record.condicion}</span> 
            <span style="font-weight:bold; color:#0369a1;">(${record.confianza})</span><br>
            <strong>📋 Detalle:</strong> ${record.diagnostico}
        `;
        historyContainer.appendChild(itemDiv);
    });
}