import Etudiant, { Etablissement, info } from './etudiant.js';

const etudiants = [];
const form = document.querySelector('#form-etudiant');
const nomInput = document.querySelector('#nom');
const ageInput = document.querySelector('#age');
const liste = document.querySelector('#liste-etudiants');
const message = document.querySelector('#message');

document.querySelector('#etablissement').textContent = `Établissement : ${Etablissement}`;

function afficherEtudiants() {
    liste.replaceChildren();

    if (etudiants.length === 0) {
        const element = document.createElement('li');
        element.textContent = 'Aucun étudiant pour le moment.';
        liste.append(element);
        return;
    }

    etudiants.forEach((etudiant, index) => {
        const element = document.createElement('li');
        const details = document.createElement('span');
        const supprimer = document.createElement('button');

        details.textContent = info(etudiant);
        supprimer.type = 'button';
        supprimer.textContent = 'Supprimer';
        supprimer.addEventListener('click', () => {
            etudiants.splice(index, 1);
            afficherEtudiants();
            message.textContent = `${etudiant.nom} a été supprimé.`;
        });

        element.append(details, supprimer);
        liste.append(element);
    });
}

form.addEventListener('submit', (event) => {
    event.preventDefault();

    const nom = nomInput.value.trim();
    const age = Number(ageInput.value);
    if (!nom || !Number.isInteger(age) || age < 0) {
        message.textContent = 'Saisissez un nom et un âge entier positif ou nul.';
        return;
    }

    etudiants.push(new Etudiant(nom, age));
    afficherEtudiants();
    message.textContent = `${nom} a été ajouté.`;
    form.reset();
    nomInput.focus();
});

afficherEtudiants();