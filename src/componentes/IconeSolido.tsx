/** Ícones da navegação: formas cheias e angulosas, com cortes em negativo, no espírito de brasões. */
const estrela = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? 7.300 : 10; return `${i ? 'L' : 'M'}${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; }).join('') + 'z';
const F = {
  inicio: 'M2.500 21V9.200l1.800-1.700V3h2.900v2.300h2.200V3h5.200v2.300h2.200V3h2.900v4.500l1.800 1.700V21h-6.200v-5.200c0-2.300-1.100-4.100-3.300-5.600-2.200 1.500-3.300 3.300-3.300 5.600V21z',
  livros: 'M7.400 2.500H20.500v14.200H7.300c-1.100 0-1.700.5-1.700 1.200s.6 1.200 1.700 1.200h13.200v2.400H7.100C4.700 21.500 3 20 3 17.900V6.700C3 4 4.700 2.500 7.400 2.500zM13.200 5l-3.300 4.600 3.300 4.600 3.300-4.600z',
  // o aro e a agulha são separados: só a agulha gira
  explorar: 'M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21zM12 4.900a7.100 7.100 0 1 1 0 14.200 7.100 7.100 0 0 1 0-14.200z|M17 7l-3.100 6.900-6.900 3.100 3.100-6.900zM12 10.700a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z',
  mais: 'M12 2l2.200 3v4.800H19l3 2.200-3 2.200h-4.800V19L12 22l-2.200-3v-4.800H5L2 12l3-2.200h4.800V5z',
  notas: 'M21.500 2.300C13.400 2.700 7.700 6.900 6.200 13.200L4.300 19.700l1.500.8 2-3.700c5.600.2 9.200-2.200 10.700-6l-3.300.1 4.700-2.700c1.100-2 1.600-4 1.600-5.900zM17.600 6.300 8.300 15.200l-.7-.8zM10.500 19.500h11V22h-13z',
  estatisticas: 'M3 21.500v-7.300l2.500-3.400L8 14.200v7.300zM9.500 21.500V6.200L12 2.500l2.500 3.700v15.300zM16 21.500V10.700l2.500-3.500 2.500 3.500v10.800z',
  lembretes: 'M12 1.800l1.500 2c3 .7 4.900 3.200 4.900 6.700v4.300l2.900 3.600H2.700l2.900-3.600v-4.300c0-3.500 1.900-6 4.900-6.700zM9 20h6l-3 2.700z',
  desafios: 'M6 2.500h12v2.300h3.700v3.400c0 3-2 4.900-4.700 5.200-.9 1.500-2.200 2.500-3.700 2.800V19h3.200v2.500h-9V19h3.200v-2.800c-1.500-.3-2.800-1.300-3.700-2.800C4.300 13.100 2.300 11.200 2.300 8.200V4.800H6zM4.500 7v1.200c0 1.300.6 2.200 1.600 2.700C6 10 6 8.500 6 7zM18 7c0 1.500 0 3-.1 3.900 1-.5 1.600-1.400 1.600-2.700V7zM12 5.200 9.800 8.500l2.200 3.300 2.200-3.300z',
  ajustes: estrela + 'M12 8.200 8.200 12l3.800 3.800 3.800-3.800z',
} as const;
export type NomeSolido = keyof typeof F;
/** As três torres são desenhadas separadas, para cada uma poder crescer. */
const partes = (n: NomeSolido) => (n === 'estatisticas' ? F[n].split(/(?<=z)/) : F[n].split('|'));
export const IconeSolido = ({ n, t = 25 }: { n: NomeSolido; t?: number }) => <svg className="solido" data-i={`n-${n}`} width={t} height={t} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">{partes(n).map((d, k) => <path key={d} d={d} className={n === 'explorar' && k ? 'agulha' : undefined} />)}</svg>;
