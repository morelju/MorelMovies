import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCorrect } from "../lib/matching.ts";

const questions = JSON.parse(readFileSync(new URL("../data/questions.json", import.meta.url), "utf8"));
const q = (id: number) => questions.find((x: { id: number }) => x.id === id);

const ok = (id: number, answers: string[]) =>
  answers.forEach((a) => assert.equal(isCorrect(a, q(id)), true, `#${id} devrait accepter « ${a} »`));
const ko = (id: number, answers: string[]) =>
  answers.forEach((a) => assert.equal(isCorrect(a, q(id)), false, `#${id} devrait refuser « ${a} »`));

test("chaque réponse officielle est acceptée", () => {
  for (const x of questions) {
    for (const a of x.accept) assert.equal(isCorrect(a, x), true, `#${x.id} : « ${a} »`);
  }
});

test("variantes acceptées", () => {
  ok(1, ["count basie", "Basie", "Count Basy"]);
  ok(3, ["echecs", "Les Échecs", "le jeu d'echec"]);
  ok(5, ["15", "quinze"]);
  ok(6, ["orson welles", "Orson Wells", "welles"]);
  ok(11, ["fosse aux lions", "la fosse au lion"]);
  ok(13, ["leonard de vinci", "De Vinci"]);
  ok(35, ["Autriche et Allemagne", "frontiere austro allemande"]);
  ok(48, ["les électeurs", "aux electeurs"]);
  ok(50, ["une tache en forme de madone sur les fesses", "la madone"]);
  ok(63, ["CIA", "C.I.A.", "la cia"]);
  ok(70, ["La vie de Brian", "monty python sacré graal", "Créatures féroces"]);
  ok(79, ["chauve-souris", "des chauves souris"]);
  ok(81, ["pilote et basketteur", "basketteur et pilote", "copilote et joueur de basket"]);
  ok(46, ["10", "dix pesos"]);
});

test("mauvaises réponses refusées", () => {
  ko(5, ["10", "16", ""]);
  ko(6, ["Orson", "Peter Falk"]);
  ko(14, ["Gene Wilder"]);
  ko(25, ["4", "six"]);
  ko(33, ["2"]);
  ko(81, ["pilote"]);
  ko(35, ["Allemagne"]);
  ko(75, ["un lion"]);
  ko(76, ["le rouge"]);
  ko(70, ["Les dents de la mer"]);
});

const byText = (s: string) => {
  const found = questions.filter((x: { question: string }) => x.question.includes(s));
  assert.equal(found.length, 1, `question introuvable ou ambiguë : ${s}`);
  return found[0];
};
const okT = (s: string, answers: string[]) =>
  answers.forEach((a) => assert.equal(isCorrect(a, byText(s)), true, `« ${s} » devrait accepter « ${a} »`));
const koT = (s: string, answers: string[]) =>
  answers.forEach((a) => assert.equal(isCorrect(a, byText(s)), false, `« ${s} » devrait refuser « ${a} »`));

test("questions du fichier Excel", () => {
  okT("Combien de fois Claude Gensac", ["7", "7 fois", "sept fois"]);
  koT("Combien de fois Claude Gensac", ["12"]);
  okT("vrai nom de …. Mel Brooks", ["Kaminsky", "mel kaminski"]);
  okT("Spaceballs\" n'est pas un film", ["faux", "Faux", "non"]);
  koT("Spaceballs\" n'est pas un film", ["vrai"]);
  okT("au moins 3 films d’Hitchcock", ["psychose, les oiseaux et vertigo", "Rebecca psycho birds"]);
  koT("au moins 3 films d’Hitchcock", ["psychose et les oiseaux"]);
  okT("au moins 4 films de la série", ["st tropez, se marie, new york, gendarmettes"]);
  koT("au moins 4 films de la série", ["le gendarme et les gendarmettes"]);
  okT("à 20 prêt", ["160", "175"]);
  koT("à 20 prêt", ["200", "100"]);
  okT("japonais hurle de douleur", ["Hollywoooooood", "heullywood"]);
  okT("la machine à écrire tombe en panne", ["plus de R", "la touche r ne marche plus"]);
  koT("la machine à écrire tombe en panne", ["elle est cassée"]);
  okT("Anakin Skywalker devient", ["III", "épisode 3", "la revanche des sith"]);
  okT("Drew Barrimore", ["E.T.", "ET", "et l'extraterrestre"]);
  okT("Quel acteur interprête le rôle phare dans \"il faut sauver", ["Tom Hanks", "hanks"]);
});
