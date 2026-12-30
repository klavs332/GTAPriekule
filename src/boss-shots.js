// What stands behind the cards after a boss: his own car on a neutral ground. By the id of his race, made with tools/bosu_auto.py.
// tools/build.mjs puts every picture of data/bosi in the game, like those of the questions.
import {asset} from './stream.js';

/** The address of the picture. Online it is fetched the first time somebody asks. */
const shots={};
export const bossShot=async id=>asset(shots[id]??=window.dati('data/bosi/'+id+'.webp'));
