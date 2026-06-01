/**
 * FinanzApp - Lógica de Programación Frontend
 * Cumplimiento estricto de los criterios de evaluación 2.1.1 al 2.1.4
 */

// --- 1. ESTADO DE LA APLICACIÓN (Criterio 2.1.3) ---
let transacciones = [];
let filtroActual = 'todos';
let idEdicionActual = null; // Almacena el ID del objeto que se está modificando

// --- 2. ELEMENTOS DEL DOM ---
const formulario = document.getElementById('finance-form');
const inputDescripcion = document.getElementById('description');
const inputMonto = document.getElementById('amount');
const selectTipo = document.getElementById('type');
const listaTransaccionesDOM = document.getElementById('transaction-list');

// Elementos de métricas
const totalIngresosDOM = document.getElementById('total-ingresos');
const totalGastosDOM = document.getElementById('total-gastos');
const balanceNetoDOM = document.getElementById('balance-neto');

// --- 3. FUNCIONES DE VALIDACIÓN Y SEGURIDAD (Criterio 2.1.2) ---

/**
 * Sanitiza un string para prevenir ataques XSS básicos
 * @param {string} str 
 * @returns {string} String limpio de etiquetas HTML perjudiciales
 */
function sanitizarEntrada(str) {
    const mapa = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        "/": '&#x2F;'
    };
    return str.replace(/[&<>"'/]/g, (match) => mapa[match]);
}

/**
 * Muestra visualmente los errores en el formulario
 */
function mostrarError(idElemento, mensaje) {
    const contenedorError = document.getElementById(`error-${idElemento}`);
    if (contenedorError) {
        contenedorError.textContent = mensaje;
    }
}

/**
 * Limpia los mensajes de error previos
 */
function limpiarErrores() {
    ['description', 'amount', 'type'].forEach(id => {
        mostrarError(id, '');
    });
}

/**
 * Valida de forma exhaustiva el formulario de registro y limpia formatos de miles
 * @returns {boolean} True si pasa todas las reglas de negocio y seguridad
 */
function validarFormulario(descripcion, montoRaw, tipo) {
    let esValido = true;
    limpiarErrores();

    // Regla 1: Descripción obligatoria y longitud adecuada 
    if (!descripcion || descripcion.trim() === "") {
        mostrarError('description', 'La descripción es un campo obligatorio.');
        esValido = false;
    } else if (descripcion.length > 40) {
        mostrarError('description', 'La descripción no puede superar los 40 caracteres.');
        esValido = false;
    }

    // --- LÓGICA PARA LIMPIAR PUNTOS DE MILES ---
    const montoLimpio = montoRaw.replace(/\./g, '').replace(/\s/g, '');
    const montoNumerico = parseFloat(montoLimpio);

    // Regla 2: Monto numérico, obligatorio y positivo 
    if (!montoRaw || isNaN(montoNumerico)) {
        mostrarError('amount', 'Debe ingresar un monto válido.');
        esValido = false;
    } else if (montoNumerico <= 0) {
        mostrarError('amount', 'El monto debe ser un número mayor a cero.');
        esValido = false;
    }

    // Regla 3: Tipo obligatorio 
    if (!tipo) {
        mostrarError('type', 'Debe seleccionar si corresponde a un Ingreso o un Gasto.');
        esValido = false;
    }

    return esValido;
}

// --- 4. CONTROL DE DATOS Y MÉTODOS DE ARREGLOS (Criterio 2.1.3) ---

/**
 * Calcula y actualiza las métricas en pantalla usando métodos de orden superior (.reduce)
 */
function actualizarMetricas() {
    const totalIngresos = transacciones
        .filter(t => t.tipo === 'ingreso')
        .reduce((acumulador, t) => acumulador + t.monto, 0);

    const totalGastos = transacciones
        .filter(t => t.tipo === 'gasto')
        .reduce((acumulador, t) => acumulador + t.monto, 0);

    const balanceNeto = totalIngresos - totalGastos;

    // Actualización del DOM de forma dinámica
    totalIngresosDOM.textContent = `$${totalIngresos.toLocaleString('es-CL')}`;
    totalGastosDOM.textContent = `$${totalGastos.toLocaleString('es-CL')}`;
    balanceNetoDOM.textContent = `$${balanceNeto.toLocaleString('es-CL')}`;

    // Estilo semántico condicional para el balance general
    if (balanceNeto < 0) {
        balanceNetoDOM.className = 'text-danger';
    } else {
        balanceNetoDOM.className = 'text-success';
    }
}

/**
 * Agrega una nueva transacción estructurada como Objeto al Arreglo principal
 */
function agregarTransaccion(descripcion, monto, tipo) {
    try {
        const nuevaTransaccion = {
            id: Date.now().toString(),
            descripcion: sanitizarEntrada(descripcion.trim()),
            monto: parseFloat(monto),
            tipo: tipo
        };

        transacciones.push(nuevaTransaccion);
        actualizarInterfaz();
    } catch (error) {
        console.error("Error en la estructura de datos:", error);
    }
}

/**
 * Elimina un nodo específico del arreglo por su ID único, solicitando confirmación
 * @param {string} id 
 */
function eliminarTransaccion(id) {
    const confirmar = confirm("¿Estás seguro de que deseas eliminar esta transacción? Esta acción no se puede deshacer.");
    
    if (confirmar) {
        transacciones = transacciones.filter(t => t.id !== id);
        actualizarInterfaz();
    }
}

/**
 * Carga los datos de una transacción en el formulario para permitir su modificación
 * @param {string} id 
 */
function cargarDatosEdicion(id) {
    const transaccion = transacciones.find(t => t.id === id);
    if (!transaccion) return;

    inputDescripcion.value = transaccion.descripcion;
    inputMonto.value = transaccion.monto.toLocaleString('es-CL');
    selectTipo.value = transaccion.tipo;

    idEdicionActual = id;
    const botonSubmit = formulario.querySelector('button[type="submit"]');
    botonSubmit.textContent = "Guardar Cambios";
    botonSubmit.classList.add('btn-editing');
    
    inputDescripcion.focus();
}

/**
 * Guarda los datos modificados en el arreglo reemplazando los anteriores
 */
function guardarModificacion(descripcion, montoLimpio, tipo) {
    transacciones = transacciones.map(t => {
        if (t.id === idEdicionActual) {
            return {
                ...t,
                descripcion: sanitizarEntrada(descripcion.trim()),
                monto: parseFloat(montoLimpio),
                tipo: tipo
            };
        }
        return t;
    });

    idEdicionActual = null;
    const botonSubmit = formulario.querySelector('button[type="submit"]');
    botonSubmit.textContent = "Agregar Transacción";
    botonSubmit.classList.remove('btn-editing');
    
    actualizarInterfaz();
}

// --- 5. MANIPULACIÓN DEL DOM (Criterio 2.1.1 y 2.1.4) ---

/**
 * Renderiza los elementos en pantalla de acuerdo al filtro activo
 */
function renderizarLista() {
    listaTransaccionesDOM.innerHTML = '';

    const transaccionesFiltradas = transacciones.filter(t => {
        if (filtroActual === 'todos') return true;
        return t.tipo === filtroActual;
    });

    transaccionesFiltradas.forEach(t => {
        const li = document.createElement('li');
        li.className = `transaction-item ${t.tipo}`;
        
        li.innerHTML = `
            <div>
                <strong>${t.descripcion}</strong>
                <span style="margin-left: 15px; color: #777;">$${t.monto.toLocaleString('es-CL')}</span>
            </div>
            <div class="action-buttons">
                <button class="btn-edit" data-id="${t.id}">Editar</button>
                <button class="btn-delete" data-id="${t.id}">Eliminar</button>
            </div>
        `;

        listaTransaccionesDOM.appendChild(li);
    });
}

/**
 * Orquestador principal de actualización de interfaz
 */
function actualizarInterfaz() {
    renderizarLista();
    actualizarMetricas();
}

// --- 6. ASIGNACIÓN DE EVENTOS Y CONTROLADORES ---

// Envío del Formulario (Creación o Edición)
formulario.addEventListener('submit', (e) => {
    e.preventDefault();

    const desc = inputDescripcion.value;
    const montoRaw = inputMonto.value;
    const tipo = selectTipo.value;

    if (validarFormulario(desc, montoRaw, tipo)) {
        const montoLimpio = montoRaw.replace(/\./g, '').replace(/\s/g, '');
        
        if (idEdicionActual) {
            guardarModificacion(desc, montoLimpio, tipo);
        } else {
            // CORREGIDO: Se cambió 'montoLimplio' por 'montoLimpio'
            agregarTransaccion(desc, montoLimpio, tipo);
        }
        
        formulario.reset();
        limpiarErrores();
    }
});

// Captura delegada de clics en la lista para Eliminar Y Editar (Centralizado)
listaTransaccionesDOM.addEventListener('click', (e) => {
    const idTransaccion = e.target.getAttribute('data-id');
    
    if (e.target.classList.contains('btn-delete')) {
        eliminarTransaccion(idTransaccion);
    } else if (e.target.classList.contains('btn-edit')) {
        cargarDatosEdicion(idTransaccion);
    }
});

// Controladores para los botones de filtrado dinámico de la UI
document.querySelectorAll('.btn-filter').forEach(boton => {
    boton.addEventListener('click', (e) => {
        document.querySelector('.btn-filter.active').classList.remove('active');
        e.target.classList.add('active');
        
        filtroActual = e.target.getAttribute('data-filter');
        renderizarLista();
    });
});
// Captura de pulsaciones de teclas (Criterio 2.1.1 - Eventos de teclado)
window.addEventListener('keydown', (e) => {
    // Si el usuario presiona la tecla 'Escape' (ESC), se cancela la edición y se limpia el formulario
    if (e.key === 'Escape') {
        if (idEdicionActual) {
            // Cancelar modo edición
            idEdicionActual = null;
            const botonSubmit = formulario.querySelector('button[type="submit"]');
            botonSubmit.textContent = "Agregar Transacción";
            botonSubmit.classList.remove('btn-editing');
        }
        formulario.reset();
        limpiarErrores();
        console.log("Formulario reiniciado mediante evento de teclado (Escape).");
    }
});