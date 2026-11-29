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
    new Etudiant({ nom: "Mohamed", age: 21, niveau: "L1" })
];

console.log(etudiants.map((etudiant) => etudiant.info()).join("\n"));