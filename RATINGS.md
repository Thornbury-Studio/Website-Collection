# Manager ratings

Every hub card shows ten dots in its chrome bar. The dots are a human judgement of the finished site, 1 to 10.

| Rating | Dots lit | Colour |
|---|---|---|
| 1 to 4 | that many | red |
| 5 to 6 | that many | yellow |
| 7 to 10 | that many | green |

The unlit dots stay visible. A site nobody has rated shows ten unlit dots. A site whose `data-facet` is `experimental` has no dots: the bar says EXPERIMENTAL and it cannot be rated.

## Who may rate

Only manager machines: BENCH and HELM. Not DECK, not an AI helper on its own judgement, not a subagent. A rating is a human's call, passed through a manager machine.

## How

```
node scripts/ratings.mjs set <slug> <1-10>
node scripts/ratings.mjs unset <slug>
node scripts/ratings.mjs check
```

`set` refuses on any machine that is not a manager (it reads `HUB_MACHINE`, else the Admin-Hub clone's `.machine`), re-renders the dots, and prints the trailer the commit message must end with:

```
Rated-by: BENCH
```

Never hand-edit the dots or `data-rating`. `.github/workflows/ratings.yml` fails a push that changes a rating without a `Rated-by:` trailer naming BENCH or HELM, or whose dots do not match the `data-rating` on the card.

## Current ratings

wellness-hollin (HOLLIN): 3/10.
ski-colnoir (COL NOIR): 7/10. Case study: `Websites/Case-Studies/COL-NOIR_vs_Matterhorn-Paradise.md`.
crater (CRATER): 6/10 (briefly 5/10, back to 6/10 by the boss). Case study: `Websites/Case-Studies/CRATER_vs_Coffee-Collective.md`.
phones-mango-b (MANGO UMBRA): 4/10. Case study: `Websites/Case-Studies/MANGO-UMBRA_vs_Radian.md`.
forge-hamon (HAMON): 4/10 (first 3/10, raised by the boss). Case study: `Websites/Case-Studies/HAMON_vs_Sen-Knife.md`.
interior-chalkline (CHALK—LINE): 6/10. Case study: `Websites/Case-Studies/CHALKLINE_vs_Samara.md`.
lettering-bardsley (BARDSLEY): 1/10. Case study: `Websites/Case-Studies/BARDSLEY_review.md`.
