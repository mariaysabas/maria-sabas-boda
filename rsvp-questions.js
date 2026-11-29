// Preguntas del formulario de confirmación (confirmacion.html). El panel de administración
// usa esta misma lista para los títulos de las columnas del Excel.

// =================================================================
// PREGUNTAS DEL FORMULARIO — editad libremente esta lista.
// type: "radio" (una opción), "checkbox" (varias), "text" (una línea) o "textarea" (párrafo).
// required: true si es obligatoria. help: texto pequeño de ayuda (opcional).
// Los campos que acaban en _en son la versión en inglés (si falta, se muestra el español).
// El texto de "label" es el título de la columna en el Excel. El "id" es cómo se guarda la
// respuesta: si cambiáis el id de una pregunta que ya tiene respuestas, esas respuestas
// dejarán de aparecer en su columna (el label sí se puede cambiar sin problema).
// En las opciones, lo que se guarda (y sale en el Excel) es siempre el texto en español.
// =================================================================
export const QUESTIONS = [
  {
    id: "transporte",
    label: "Transporte",
    label_en: "Transport",
    help: "Habrá autobús entre Salamanca y el Palacio Carrascalino. ¿Lo vais a usar?",
    help_en: "There will be a bus between Salamanca and Palacio Carrascalino. Will you be using it?",
    type: "radio",
    options: ["Autobús de ida y vuelta", "Solo ida", "Solo vuelta", "Iremos por nuestra cuenta"],
    options_en: ["Bus there and back", "Only there", "Only back", "We'll make our own way"],
    required: true
  },
  {
    id: "cancion",
    label: "Una canción que no puede faltar",
    label_en: "A song that has to be played",
    type: "text",
    required: false
  },
  {
    id: "comentarios",
    label: "¿Algo más que debamos saber?",
    label_en: "Anything else we should know?",
    type: "textarea",
    required: false
  }
];

export const MAX_ATTENDEES = 8;
