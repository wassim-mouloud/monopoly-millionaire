# Your own pictures

Put photos in this folder and they replace the drawn artwork. Add `.jpg`,
`.jpeg`, `.png`, `.webp` or `.svg` to the names below, for example
`diamond-ridge.jpg`. Anything you leave out keeps its drawing.

Photos only change how things look. The game still uses the prices and rents in
`src/engine/board.ts` and the card effects in `src/engine/cards.ts`, so it shows
its own card wording under your card photos. If you rename a property or card
there, rename its picture to match.

## Table and board

| File name | Shown on |
| --- | --- |
| `table` | The table on the start screen |
| `board-center` | The middle of the board |
| `go` | GO corner |
| `jail` | Jail corner |
| `free-parking` | Free Parking corner |
| `go-to-jail` | Go To Jail corner |
| `chance-space` | Every Chance space |
| `lifestyle-space` | Every Millionaire Lifestyle space |

## A joke on a friend

`troll` is a photo of a friend. For one of their turns it takes the place of the
M on every bill, and later it comes with a jackpot of nothing. Their name and the
wording are in `src/prank.ts`. Git ignores this photo, so it stays off GitHub.

## Movers

PNGs with a transparent background look best, side-on and facing right. Each one
stands on a base in its player's color.

| File name | Shown on |
| --- | --- |
| `rowboat` | Rowboat |
| `speedboat` | Speedboat |
| `superyacht` | Superyacht |
| `car` | Car |
| `jet` | Jet |
| `private-jet` | Private Jet |

## Paper money

Twice as wide as they are tall.

| File name | Shown on |
| --- | --- |
| `bill-1k` | M1k bill |
| `bill-5k` | M5k bill |
| `bill-10k` | M10k bill |
| `bill-20k` | M20k bill |
| `bill-50k` | M50k bill |
| `bill-100k` | M100k bill |

## Properties

The picture goes on the board space, and the deed photo replaces the whole title
deed card.

| Property | Board picture | Title deed |
| --- | --- | --- |
| Copper Lane | `copper-lane` | `deed-copper-lane` |
| Bargain Row | `bargain-row` | `deed-bargain-row` |
| Harbor Walk | `harbor-walk` | `deed-harbor-walk` |
| Breeze Street | `breeze-street` | `deed-breeze-street` |
| Lagoon Lane | `lagoon-lane` | `deed-lagoon-lane` |
| Gallery Street | `gallery-street` | `deed-gallery-street` |
| Blossom Avenue | `blossom-avenue` | `deed-blossom-avenue` |
| Couture Court | `couture-court` | `deed-couture-court` |
| Vineyard Way | `vineyard-way` | `deed-vineyard-way` |
| Sunset Terrace | `sunset-terrace` | `deed-sunset-terrace` |
| Marina Drive | `marina-drive` | `deed-marina-drive` |
| Style Square | `style-square` | `deed-style-square` |
| Party Plaza | `party-plaza` | `deed-party-plaza` |
| Showtime Boulevard | `showtime-boulevard` | `deed-showtime-boulevard` |
| Champagne Circle | `champagne-circle` | `deed-champagne-circle` |
| Golden Mile | `golden-mile` | `deed-golden-mile` |
| Opera Square | `opera-square` | `deed-opera-square` |
| Skyline Avenue | `skyline-avenue` | `deed-skyline-avenue` |
| Penthouse Place | `penthouse-place` | `deed-penthouse-place` |
| Emerald Heights | `emerald-heights` | `deed-emerald-heights` |
| Platinum Point | `platinum-point` | `deed-platinum-point` |
| Diamond Ridge | `diamond-ridge` | `deed-diamond-ridge` |

## Card backs

| File name | Shown on |
| --- | --- |
| `chance-back` | Chance |
| `lifestyle-back` | Millionaire Lifestyle |
| `fortune-back` | Fortune |
| `card-back` | Any deck without its own back |

## Card fronts

| Deck | Card | File name |
| --- | --- | --- |
| Chance | Open a Restaurant | `card-open-a-restaurant` |
| Chance | Stock Tip | `card-stock-tip` |
| Chance | Talent Show | `card-talent-show` |
| Chance | Advance to GO | `card-advance-to-go` |
| Chance | Dream Address | `card-dream-address` |
| Chance | Opening Night | `card-opening-night` |
| Chance | Test Drive | `card-test-drive` |
| Chance | Investment Matures | `card-investment-matures` |
| Chance | Inheritance | `card-inheritance` |
| Chance | Speeding Fine | `card-speeding-fine` |
| Chance | Property Repairs | `card-property-repairs` |
| Chance | Get Out of Jail Free | `card-get-out-of-jail-free` |
| Chance | Go to Jail | `card-go-to-jail` |
| Chance | Winning Bet | `card-winning-bet` |
| Millionaire Lifestyle | Entrepreneur Award | `card-entrepreneur-award` |
| Millionaire Lifestyle | Harbor Bonds | `card-harbor-bonds` |
| Millionaire Lifestyle | Art Auction | `card-art-auction` |
| Millionaire Lifestyle | Racehorse | `card-racehorse` |
| Millionaire Lifestyle | Magazine Cover | `card-magazine-cover` |
| Millionaire Lifestyle | Vintage Cellar | `card-vintage-cellar` |
| Millionaire Lifestyle | Charity Gala | `card-charity-gala` |
| Millionaire Lifestyle | Yacht Refit | `card-yacht-refit` |
| Millionaire Lifestyle | Designer Wardrobe | `card-designer-wardrobe` |
| Millionaire Lifestyle | Host a Party | `card-host-a-party` |
| Millionaire Lifestyle | Dinner Is on You | `card-dinner-is-on-you` |
| Millionaire Lifestyle | Red Carpet Ride | `card-red-carpet-ride` |
| Millionaire Lifestyle | Friends in High Places | `card-friends-in-high-places` |
| Millionaire Lifestyle | Tax Scandal | `card-tax-scandal` |
| Fortune | Weekend Away! | `card-weekend-away` |
| Fortune | Windfall | `card-windfall` |
| Fortune | Insider Deal | `card-insider-deal` |
| Fortune | Toast of the Town | `card-toast-of-the-town` |
| Fortune | Shopping Spree | `card-shopping-spree` |
| Fortune | Not Today! | `card-not-today` |
| Fortune | Quiet Takeover | `card-quiet-takeover` |
| Fortune | Straight Swap | `card-straight-swap` |
| Fortune | Secret Stash | `card-secret-stash` |
