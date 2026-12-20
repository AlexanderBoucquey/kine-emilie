// Opent de behandeling uit de link (bv. therapy.html#manuele-therapie) en scrolt ernaartoe.
// Een anker kan ook een groep zijn (data-groep), zoals #revalidatie: dan gaan alle items van die groep open.
function openBehandelingUitHash(scroll) {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!hash) return;

    const items = Array.from(document.querySelectorAll('details.behandeling-item'))
        .filter(item => item.id === hash || item.dataset.groep === hash);
    if (items.length === 0) return;

    items.forEach(item => { item.open = true; });
    if (scroll) items[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Schikt de foto's van een behandeling in volle rijen: elke rij vult de hele breedte,
// de foto's in een rij zijn even hoog en houden hun eigen verhouding (niets wordt bijgesneden).
// De rijen worden zo verdeeld dat ze ongeveer even hoog zijn, dus ook de laatste rij sluit mooi aan.
function lijnFotosUit(container) {
    const breedte = Math.floor(container.getBoundingClientRect().width);
    if (!breedte || breedte === container._breedte) return;   // dichtgeklapt of niets veranderd
    container._breedte = breedte;
    container.classList.add('uitgelijnd');

    const stijl = getComputedStyle(container);
    const gap = parseFloat(stijl.columnGap) || 0;
    const doelHoogte = parseFloat(stijl.getPropertyValue('--rij-hoogte')) || 240;
    const fotos = Array.from(container.querySelectorAll('img'));
    const verhouding = fotos.map(f => (+f.getAttribute('width') || 1) / (+f.getAttribute('height') || 1));
    const n = fotos.length;

    // Aantal rijen waarbij de rijhoogte het dichtst bij de doelhoogte komt (tussenruimtes meegerekend).
    const totaal = verhouding.reduce((a, b) => a + b, 0);
    const schatHoogte = k => (breedte * k - gap * (n - k)) / totaal;
    const x = totaal * doelHoogte / breedte;
    const kandidaten = [Math.floor(x), Math.ceil(x)].map(k => Math.min(n, Math.max(1, k)));
    const rijen = kandidaten.reduce((beste, k) =>
        Math.abs(Math.log(schatHoogte(k) / doelHoogte)) < Math.abs(Math.log(schatHoogte(beste) / doelHoogte)) ? k : beste);

    // Verdeel de foto's (in volgorde) over de rijen, zo gelijk mogelijk.
    const som = [0];
    verhouding.forEach(r => som.push(som[som.length - 1] + r));
    const doel = totaal / rijen;
    const kost = Array.from({ length: n + 1 }, () => Array(rijen + 1).fill(Infinity));
    const knip = Array.from({ length: n + 1 }, () => Array(rijen + 1).fill(0));
    kost[0][0] = 0;
    for (let j = 1; j <= rijen; j++) {
        for (let i = j; i <= n; i++) {
            for (let p = j - 1; p < i; p++) {
                const c = kost[p][j - 1] + (som[i] - som[p] - doel) ** 2;
                if (c < kost[i][j]) { kost[i][j] = c; knip[i][j] = p; }
            }
        }
    }
    const grenzen = [];
    for (let i = n, j = rijen; j > 0; j--) { const p = knip[i][j]; grenzen.unshift([p, i]); i = p; }

    const maxHoogte = doelHoogte * 1.8;   // een rij met weinig foto's wordt niet gigantisch
    for (const [van, tot] of grenzen) {
        const vrij = breedte - gap * (tot - van - 1);
        const volleHoogte = vrij / (som[tot] - som[van]);
        const hoogte = Math.min(volleHoogte, maxHoogte);
        let gebruikt = 0;
        for (let t = van; t < tot; t++) {
            const laatste = t === tot - 1 && hoogte === volleHoogte;
            const w = laatste ? vrij - gebruikt : Math.floor(verhouding[t] * hoogte);
            gebruikt += w;
            fotos[t].style.width = w + 'px';
            fotos[t].style.height = Math.round(hoogte) + 'px';
        }
    }
}

const fotoObserver = new ResizeObserver(entries => entries.forEach(e => lijnFotosUit(e.target)));
document.querySelectorAll('.behandeling-fotos').forEach(c => fotoObserver.observe(c));

openBehandelingUitHash(false);
// De header wordt pas na het laden ingevoegd en duwt de inhoud omlaag: scroll daarna opnieuw.
document.addEventListener('header-geladen', () => openBehandelingUitHash(true));
window.addEventListener('hashchange', () => openBehandelingUitHash(true));
