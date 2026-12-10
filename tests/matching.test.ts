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
    assert.equal(isCorrect(x.answer, x), true, `#${x.id} : « ${x.answer} »`);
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
