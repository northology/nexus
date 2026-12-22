import { outcomeText, roundOf, topicOf, type Topic } from '../../../core/concept-text.ts';
import type { GateView as Gate } from '../../../core/types.ts';
import type { Client } from '../api/client.ts';
import { DESIGN_SUBS, formatHash, keepBuild, type Route } from '../lib/route.ts';
import { isImagePath } from '../lib/studio.ts';
import { ConceptFrame } from './ConceptFrame.tsx';

/**
 * A concept page preview: renders a direct lazy `<img>` for raster pages or a scaled-down 1280x800 lazy, unbridged,
 * sandboxed `<ConceptFrame>` for HTML pages, taking no focus, clicks, or reading. Reused by `<ConceptGateCard />`
 * and Design Studio's `Chosen` view.
 */
export function ConceptThumb({
  build,
  page,
  pages,
  client,
}: {
  build: string;
  page: string;
  pages: ReadonlySet<string>;
  client: Client;
}) {
  return (
    <span className="cthumb-box" aria-hidden="true" inert>
      {pages.has(page) ? (
        isImagePath(page) ? (
          <img className="cthumb-img" src={client.fileUrl(build, page)} alt="" loading="lazy" />
        ) : (
          <ConceptFrame src={client.fileUrl(build, page)} className="cthumb" thumb />
        )
      ) : (
        <span className="cthumb-missing">Page missing</span>
      )}
    </span>
  );
}

export interface ConceptGateCardProps {
  build: string;
  gate: Gate;
  pages: ReadonlySet<string>;
  client: Client;
  route: Route;
  topic?: Topic | undefined;
}

/**
 * Quiet ruled summary card rendered in `Build › Gate` for `concept-pick` gates.
 * Shows option labels + static/lazy thumbnails and hands off to Design Studio (`#/design/~round`)
 * with zero inline voting controls, checkboxes, or comparator toolbars.
 */
export function ConceptGateCard({ build, gate, pages, client, route, topic }: ConceptGateCardProps) {
  const options = gate.request.options ?? [];
  const round = roundOf(gate, 1);
  const decided = round.outcome.kind !== 'open';
  const topicName = topic?.name ?? topicOf(gate.request);
  const roundHref = formatHash({
    category: 'design',
    sub: DESIGN_SUBS.round,
    params: { ...keepBuild(route), build, round: gate.name },
  });
  const chosenHref = formatHash({
    category: 'design',
    sub: DESIGN_SUBS.chosen,
    params: { ...keepBuild(route), build, topic: topicName },
  });

  return (
    <section className="cgate-card" data-answered={decided ? 'true' : undefined} aria-label="Concept round summary">
      <div className="cgate-head">
        <span className="cgate-count mono">
          {options.length} {options.length === 1 ? 'option' : 'options'}
        </span>
        <span className="cgate-status">{decided ? outcomeText(round) : 'Review and vote in Design Studio'}</span>
      </div>

      {client.singlePort() && (
        <p className="single-port-note mono" role="status">
          Single-port mode: previews sandboxed on cockpit origin
        </p>
      )}

      {options.length > 0 && (
        <ul className="cgate-strip" aria-label="Round options">
          {options.map((o) => {
            const isKept = decided ? round.kept.includes(o.name) : undefined;
            return (
              <li key={o.name} className="cgate-opt" data-kept={isKept !== undefined ? String(isKept) : undefined}>
                <ConceptThumb build={build} page={o.page} pages={pages} client={client} />
                <span className="cgate-opt-label">
                  {o.label}
                  {decided && <span className="visually-hidden">{isKept ? ', kept' : ', dropped'}</span>}
                </span>
                {o.source && <span className="src mono">{o.source}</span>}
              </li>
            );
          })}
        </ul>
      )}

      <div className="cgate-actions">
        <a className={decided ? 'btn ghost' : 'btn'} href={roundHref}>
          Open in Design Studio →
        </a>
        {decided && (
          <a className="cgate-secondary" href={chosenHref}>
            See it in Chosen
          </a>
        )}
      </div>
    </section>
  );
}
