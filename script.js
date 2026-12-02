// ===== Les éléments de la page =====
const ecran = document.getElementById("ecran");
const operation = document.getElementById("operation");
const boutons = document.querySelectorAll(".btn");
const boutonMode = document.getElementById("bouton-mode");
const listeHistorique = document.getElementById("liste-historique");
const boutonEffacerHistorique = document.getElementById("effacer-historique");

// ===== Les variables =====
let expression = "";          // ce que l'utilisateur écrit, ex : "2+sin(30)"
let resultatAffiche = false;  // vrai quand l'écran montre un résultat
let mode = "DEG";             // DEG (degrés) ou RAD (radians)
let historique = [];          // liste des anciens calculs

const operateurs = ["+", "-", "×", "÷", "^"];

// ===== Affichage =====
function afficher() {
  ecran.textContent = expression === "" ? "0" : expression;
}

// Après un résultat : on efface tout pour recommencer un nouveau calcul
function recommencer() {
  if (resultatAffiche) {
    expression = "";
    operation.textContent = "";
    resultatAffiche = false;
  }
}

// Après un résultat : on garde le résultat pour continuer le calcul
function continuer() {
  if (resultatAffiche) {
    operation.textContent = "";
    resultatAffiche = false;
  }
}

// ===== Ajouter un chiffre ou un point =====
function ajouterChiffre(valeur) {
  recommencer();

  if (valeur === ".") {
    // On regarde le nombre en cours (après le dernier signe)
    const nombre = expression.split(/[^0-9.]/).pop();

    if (nombre.includes(".")) return;      // pas deux points dans un nombre
    if (nombre === "") expression += "0";  // ".5" devient "0.5"
  }

  expression += valeur;
  afficher();
}

// ===== Ajouter un opérateur (+ - × ÷ ^) =====
function ajouterOperateur(valeur) {
  continuer();

  const dernier = expression.slice(-1);

  if (expression === "" || dernier === "(") {
    // On peut commencer par "-" (nombre négatif), pas par les autres
    if (valeur !== "-") return;
  } else if (expression === "-") {
    return;
  } else if (operateurs.includes(dernier)) {
    // Deux opérateurs de suite : on remplace l'ancien
    expression = expression.slice(0, -1);
  }

  expression += valeur;
  afficher();
}

// ===== Ajouter une fonction, une constante ou une parenthèse =====
function ajouterTexte(texte) {
  if (texte !== ")") recommencer();
  expression += texte;
  afficher();
}

// ===== Pourcentage =====
function ajouterPourcent() {
  continuer();
  // Le % est possible après un chiffre, une parenthèse fermée, π ou e
  if (/[0-9)πe]$/.test(expression)) {
    expression += "%";
  }
  afficher();
}

// ===== Effacer =====
function effacerTout() {
  expression = "";
  operation.textContent = "";
  resultatAffiche = false;
  afficher();
}

function effacerDernier() {
  if (resultatAffiche) {
    effacerTout();
    return;
  }
  // Efface un caractère, ou "sin(" en entier
  expression = expression.replace(/(sin\(|cos\(|tan\(|log\(|ln\(|√\(|.)$/, "");
  afficher();
}

// ===== Les fonctions mathématiques =====

// En mode DEG, on convertit les degrés en radians
function versRadians(x) {
  return mode === "DEG" ? (x * Math.PI) / 180 : x;
}

function sinus(x)      { return Math.sin(versRadians(x)); }
function cosinus(x)    { return Math.cos(versRadians(x)); }
function tangente(x)   { return Math.tan(versRadians(x)); }
function logarithme(x) { return Math.log10(x); }   // log
function neperien(x)   { return Math.log(x); }     // ln
function racine(x)     { return Math.sqrt(x); }    // √

// Change le texte écrit à l'écran en un calcul que JavaScript comprend
function convertir(texte) {
  return texte
    // Multiplication cachée : 2π devient 2×π, 3(4) devient 3×(4)
    .replace(/(\d|π|e|\)|%)(?=\(|π|e|sin|cos|tan|log|ln|√)/g, "$1×")
    .replace(/(π|e|\)|%)(?=\d)/g, "$1×")
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("^", "**")
    .replaceAll("%", "/100")
    .replaceAll("e", "(Math.E)")
    .replaceAll("π", "(Math.PI)")
    .replaceAll("√(", "racine(");
}

// ===== Calculer le résultat =====
function calculer() {
  if (expression === "") return;

  let texte = expression;

  // On enlève les opérateurs à la fin ("5+" devient "5")
  while (operateurs.includes(texte.slice(-1))) {
    texte = texte.slice(0, -1);
  }

  // On ferme automatiquement les parenthèses oubliées
  const manquantes = texte.split("(").length - texte.split(")").length;
  for (let i = 0; i < manquantes; i++) {
    texte += ")";
  }

  try {
    // On calcule le texte, en donnant à JavaScript nos fonctions
    const formule = convertir(texte);
    const calcul = new Function(
      "sin", "cos", "tan", "log", "ln", "racine",
      "return " + formule
    );
    const resultat = calcul(sinus, cosinus, tangente, logarithme, neperien, racine);

    if (typeof resultat !== "number" || isNaN(resultat)) {
      afficherErreur("Erreur");
      return;
    }
    if (!isFinite(resultat)) {
      afficherErreur("Calcul impossible");
      return;
    }

    // On arrondit : 0.1+0.2 donne 0.3 (et pas 0.30000000000000004)
    const arrondi = parseFloat(resultat.toFixed(10));
    let texteResultat = String(arrondi);

    // On évite l'écriture 1e-7 (le "e" est la constante e dans notre calculatrice)
    if (texteResultat.includes("e")) {
      if (Math.abs(arrondi) < 1) {
        texteResultat = arrondi.toFixed(10);
      } else {
        afficherErreur("Nombre trop grand");
        return;
      }
    }

    ajouterHistorique(texte, texteResultat);
    operation.textContent = texte + " =";
    expression = texteResultat;
    resultatAffiche = true;
    afficher();
  } catch (erreur) {
    afficherErreur("Erreur");
  }
}

function afficherErreur(message) {
  expression = "";
  operation.textContent = "";
  ecran.textContent = message;
  resultatAffiche = true;
}

// ===== Historique =====
function ajouterHistorique(calcul, resultat) {
  historique.unshift({ calcul: calcul, resultat: resultat }); // en premier
  historique = historique.slice(0, 20);                       // max 20 calculs
  afficherHistorique();
}

function afficherHistorique() {
  listeHistorique.innerHTML = "";

  if (historique.length === 0) {
    const vide = document.createElement("li");
    vide.className = "vide";
    vide.textContent = "Aucun calcul";
    listeHistorique.appendChild(vide);
    return;
  }

  historique.forEach(function (element) {
    const ligne = document.createElement("li");

    const calcul = document.createElement("span");
    calcul.className = "calcul";
    calcul.textContent = element.calcul + " =";

    const resultat = document.createElement("span");
    resultat.className = "resultat";
    resultat.textContent = element.resultat;

    ligne.appendChild(calcul);
    ligne.appendChild(resultat);

    // Un clic sur une ligne remet son résultat à l'écran
    ligne.addEventListener("click", function () {
      expression = element.resultat;
      operation.textContent = "";
      resultatAffiche = true;
      afficher();
    });

    listeHistorique.appendChild(ligne);
  });
}

boutonEffacerHistorique.addEventListener("click", function () {
  historique = [];
  afficherHistorique();
});

// ===== Les boutons de la page =====
boutons.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    const action = bouton.dataset.action;
    const valeur = bouton.dataset.valeur;

    if (action === "effacer-tout") {
      effacerTout();
    } else if (action === "effacer-dernier") {
      effacerDernier();
    } else if (action === "pourcent") {
      ajouterPourcent();
    } else if (action === "calculer") {
      calculer();
    } else if (action === "mode") {
      mode = mode === "DEG" ? "RAD" : "DEG";
      boutonMode.textContent = mode;
    } else if (bouton.classList.contains("chiffre")) {
      ajouterChiffre(valeur);
    } else if (bouton.classList.contains("operateur")) {
      ajouterOperateur(valeur);
    } else {
      ajouterTexte(valeur);
    }
  });
});

// ===== Le clavier de l'ordinateur =====
document.addEventListener("keydown", function (event) {
  if (event.ctrlKey || event.metaKey) return;

  const touche = event.key;

  if (/^[0-9]$/.test(touche)) ajouterChiffre(touche);
  else if (touche === "." || touche === ",") ajouterChiffre(".");
  else if (touche === "+" || touche === "-" || touche === "^") ajouterOperateur(touche);
  else if (touche === "*") ajouterOperateur("×");
  else if (touche === "/") {
    event.preventDefault();
    ajouterOperateur("÷");
  }
  else if (touche === "(" || touche === ")") ajouterTexte(touche);
  else if (touche === "%") ajouterPourcent();
  else if (touche === "Enter" || touche === "=") {
    event.preventDefault();
    calculer();
  }
  else if (touche === "Backspace") effacerDernier();
  else if (touche === "Escape" || touche === "Delete") effacerTout();
});

// ===== Au démarrage =====
afficherHistorique();