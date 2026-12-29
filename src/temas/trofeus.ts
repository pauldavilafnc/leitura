import semana from '../../public/trofeus/semana.webp';
import semanaP from '../../public/trofeus/semana-pedra.webp';
import semanaL from '../../public/trofeus/semana-luz.webp';
import mes from '../../public/trofeus/mes.webp';
import mesP from '../../public/trofeus/mes-pedra.webp';
import mesL from '../../public/trofeus/mes-luz.webp';
import trimestre from '../../public/trofeus/trimestre.webp';
import trimestreP from '../../public/trofeus/trimestre-pedra.webp';
import trimestreL from '../../public/trofeus/trimestre-luz.webp';
import semestre from '../../public/trofeus/semestre.webp';
import semestreP from '../../public/trofeus/semestre-pedra.webp';
import semestreL from '../../public/trofeus/semestre-luz.webp';
import ano from '../../public/trofeus/ano.webp';
import anoP from '../../public/trofeus/ano-pedra.webp';
import anoL from '../../public/trofeus/ano-luz.webp';
import dia from '../../public/trofeus/dia.webp';
import diaP from '../../public/trofeus/dia-pedra.webp';
import diaL from '../../public/trofeus/dia-luz.webp';
import type { TipoDesafio } from '../tipos/modelos';
/** Esculpidos em 3D por ferramentas/trofeus.c. `luz` são 12 quadros empilhados do reflexo correndo pelo relevo. */
export type TipoTrofeu = 'dia' | TipoDesafio;
export const TROFEUS: Record<TipoTrofeu, { metal: string; pedra: string; luz: string }> = {
  dia: { metal: dia, pedra: diaP, luz: diaL }, semana: { metal: semana, pedra: semanaP, luz: semanaL }, mes: { metal: mes, pedra: mesP, luz: mesL }, trimestre: { metal: trimestre, pedra: trimestreP, luz: trimestreL }, semestre: { metal: semestre, pedra: semestreP, luz: semestreL }, ano: { metal: ano, pedra: anoP, luz: anoL },
};
