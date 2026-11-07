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
    new Etudiant({ nom: "rayan", age: 23, niveau: "L2" }),
    new Etudiant({ nom: "adem", age: 23, niveau: "L1" })
];
console.log(etudiants.map((etudiant) => etudiant.info()).join("\n"));
class Stagiaire extends Etudiant{
constructor(nom,age,stage){
super({ nom, age });
this.stage=stage; }
info(){return `Stagiaire: ${this.nom} | Âge: ${this.age} ans | Niveau: ${this.niveau} | Stage: ${this.stage}`;
}
}
const stagiaire = new Stagiaire("Lina", 21, "Développement web");
console.log(stagiaire.info());