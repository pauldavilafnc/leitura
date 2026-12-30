import { AVATARES, enderecoAvatar, type AvatarPronto } from '../dados/avatares';
/** Grade de imagens prontas para o perfil. */
export const EscolherAvatar = ({ atual, usar }: { atual?: string; usar: (a: AvatarPronto) => void }) => <div className="avatares" role="group" aria-label="Imagens prontas">{AVATARES.map((a) => <button key={a.id} type="button" aria-label={a.nome} aria-pressed={atual === a.id} onClick={() => usar(a)}><img src={enderecoAvatar(a)} alt="" draggable={false} /></button>)}</div>;
