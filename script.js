class Etudiant {
  constructor({ nom, age, niveau = "L1" }) {
    this.nom = nom;
    this.age = age;
    this.niveau = niveau;
  }

  info() {
    return `Étudiant: ${this.nom} | Âge: ${this.age} ans | Niveau: ${this.niveau}`;
  }
}

const etudiants = [
  new Etudiant({ nom: "Rami", age: 23, niveau: "L2" }),
  new Etudiant({ nom: "Mohamed", age: 21, niveau: "L1" }),
  new Etudiant({ nom: "Yasmine", age: 22, niveau: "L3" })
];

const container = document.getElementById("liste-etudiants");

container.innerHTML = etudiants
  .map(
    (etudiant) => `
      <div class="student-card">
        <strong>${etudiant.nom}</strong>
        <div>Âge : ${etudiant.age} ans</div>
        <small>Niveau : ${etudiant.niveau}</small>
      </div>
    `
  )
  .join("");

console.log(etudiants.map((etudiant) => etudiant.info()).join("\n"));
