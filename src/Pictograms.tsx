import { useState } from 'react';
import catalogue from '../pictos.json';

const byId = new Map(catalogue.map(({ id, mot }) => [id, mot]));

function Pictogram({ id, label }: { id: string; label: string }) {
  const [missing, setMissing] = useState(false);
  return (
    <span className="pictogram">
      {!missing && <img src={`/liste-fermee-pictos/liste-fermee/pictos/${id}.svg`} width="44" height="44" alt="" onError={() => setMissing(true)} />}
      <span>{label}</span>
    </span>
  );
}

export function Pictograms({ ids }: { ids: string[] }) {
  return (
    <span className="pictograms">
      {ids.map((id) => {
        const label = byId.get(id);
        return label ? <Pictogram id={id} label={label} key={id} /> : null;
      })}
    </span>
  );
}
