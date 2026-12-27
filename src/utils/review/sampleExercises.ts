import type { Exercise } from "./exercises";

/** Made-up questions about support vector machines, one per minigame, to try them in development. */
export const SAMPLE_EXERCISES: Exercise[] = [
  {
    id: "choice",
    kind: "choice",
    prompt: "¿Qué busca un SVM al separar dos clases?",
    options: [
      "La frontera que deja el mayor margen entre las clases",
      "La frontera que pasa por el centro de todos los datos",
      "El grupo de datos con más vecinos cercanos",
      "La media de cada clase",
    ],
    correct: [0],
    explanation: "Entre todas las fronteras posibles, el SVM elige la que queda más lejos de los puntos más cercanos de cada clase.",
  },
  {
    id: "choice-many",
    kind: "choice",
    prompt: "¿Qué afirmaciones sobre SVM son verdaderas?",
    options: [
      "Es un algoritmo de aprendizaje supervisado",
      "Sirve para clasificación y para regresión",
      "Solo puede separar datos con una línea recta",
      "Se entrena con datos sin etiquetas",
      "Funciona bien con conjuntos de datos pequeños o medianos",
    ],
    correct: [0, 1, 4],
    explanation: "Aprende de datos etiquetados y, gracias a los kernels, también puede trazar fronteras curvas.",
  },
  {
    id: "output",
    kind: "choice",
    prompt: "¿Qué imprime este código?",
    code: {
      language: "python",
      source: "import numpy as np\n\nw = np.array([2, -1])\nb = -1\nx = np.array([3, 2])\n\nprint(np.sign(w @ x + b))",
    },
    options: ["1", "-1", "3", "0"],
    correct: [0],
    explanation: "w @ x es 2·3 + (-1)·2 = 4. Al sumar b queda 3, y el signo de 3 es 1: el punto cae en la clase positiva.",
  },
  {
    id: "word-bank",
    kind: "word-bank",
    prompt: "Completa el texto con las palabras del banco.",
    segments: [
      "Con un margen ",
      " no se permite ningún error de clasificación. Con un margen ",
      " se toleran algunos, y el parámetro ",
      " controla cuánto se penalizan.",
    ],
    answers: ["duro", "blando", "C"],
    distractors: ["neutro", "gamma"],
    explanation: "El margen duro exige una separación perfecta. El blando acepta errores a cambio de generalizar mejor, y C regula ese equilibrio.",
  },
  {
    id: "typed",
    kind: "typed",
    prompt: "Escribe de memoria las palabras que faltan.",
    segments: ["Los puntos más cercanos a la frontera se llaman vectores de ", ". Para separar datos que no son lineales se usa un ", "."],
    answers: [["soporte"], ["kernel", "núcleo"]],
    explanation: "Los vectores de soporte definen la frontera. El kernel permite separar los datos como si tuvieran más dimensiones.",
  },
  {
    id: "match",
    kind: "match",
    prompt: "Une cada concepto con su definición.",
    pairs: [
      { term: "Hiperplano", definition: "Frontera que separa las clases" },
      { term: "Margen", definition: "Espacio entre la frontera y los puntos más cercanos" },
      { term: "Kernel", definition: "Función que mide la similitud entre dos puntos" },
      { term: "C", definition: "Cuánto se penalizan los errores" },
    ],
    explanation: "El hiperplano se elige para que el margen sea máximo. El kernel y C son dos decisiones que cambian mucho el resultado.",
  },
  {
    id: "order",
    kind: "order",
    prompt: "Ordena los pasos para entrenar un SVM.",
    items: [
      "Cargar los datos",
      "Separar los datos en entrenamiento y prueba",
      "Ajustar el escalado con los datos de entrenamiento",
      "Entrenar el SVM con los datos escalados",
      "Evaluar el modelo con los datos de prueba",
    ],
    explanation: "El escalado se ajusta después de separar los datos, para que nada del conjunto de prueba influya en el entrenamiento.",
  },
  {
    id: "order-code",
    kind: "order",
    prompt: "Ordena las líneas para que el programa funcione.",
    language: "python",
    items: [
      "from sklearn.svm import SVC",
      'modelo = SVC(kernel="linear")',
      "modelo.fit(X_train, y_train)",
      "predicciones = modelo.predict(X_test)",
      "print(predicciones)",
    ],
    explanation: "Primero se importa la clase, luego se crea el modelo y se entrena. Solo un modelo entrenado puede predecir.",
  },
  {
    id: "categorize",
    kind: "categorize",
    prompt: "¿Cada problema es de clasificación o de regresión?",
    groups: [
      { name: "Clasificación", items: ["Detectar si un correo es spam", "Reconocer un dígito escrito a mano", "Decidir si un tumor es benigno"] },
      { name: "Regresión", items: ["Estimar el precio de una casa", "Predecir la temperatura de mañana", "Calcular cuánto durará un viaje"] },
    ],
    explanation: "Si la respuesta es una categoría, es clasificación. Si es una cantidad continua, es regresión.",
  },
  {
    id: "find-bug",
    kind: "find-bug",
    prompt: "Este código se ejecuta, pero prepara mal los datos. Elige la línea del error.",
    code: {
      language: "python",
      source:
        'scaler = StandardScaler()\nX_train = scaler.fit_transform(X_train)\nX_test = scaler.fit_transform(X_test)\nmodelo = SVC(kernel="rbf")\nmodelo.fit(X_train, y_train)',
    },
    bugLine: 2,
    fix: "X_test = scaler.transform(X_test)",
    explanation: "Los datos de prueba se escalan con lo aprendido del entrenamiento. Con fit_transform, el escalado se vuelve a ajustar con los propios datos de prueba.",
  },
  {
    id: "flashcards",
    kind: "flashcards",
    prompt: "Intenta recordar la respuesta antes de voltear cada tarjeta.",
    cards: [
      { front: "¿Qué es un vector de soporte?", back: "Un punto de entrenamiento que queda en el margen o lo invade, y que por eso define la frontera." },
      { front: "¿Qué pasa si C es muy grande?", back: "El modelo casi no tolera errores: el margen se estrecha y puede sobreajustarse." },
      { front: "¿Cuándo conviene un kernel?", back: "Cuando una frontera lineal no separa bien los datos." },
    ],
    explanation: "Las tarjetas que no recordaste son las que más conviene repetir.",
  },
  {
    id: "explain",
    kind: "explain",
    prompt: "¿Para qué sirve un kernel en un SVM? Explícalo como si se lo contaras a un amigo.",
    modelAnswer:
      "Cuando una línea recta no separa los datos, el kernel permite trabajar como si tuvieran más dimensiones, donde sí se pueden separar. Lo logra calculando similitudes entre puntos, sin transformar los datos de verdad.",
    keyPoints: [
      "Se usa cuando los datos no se separan linealmente",
      "Trabaja como si los datos tuvieran más dimensiones",
      "No hace falta calcular esa transformación",
    ],
    explanation: "Explicar una idea sin mirar los apuntes deja claro qué parte todavía no dominas.",
  },
];
