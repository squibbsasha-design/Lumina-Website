Drop icon PNGs here to display them on the site.

Every icon in the site is now looked up in this folder FIRST, then the online
CDN (enka.network), then a letter-tile fallback.

Just name each file after its icon id, e.g.:
  UI_ItemIcon_108695.png
  UI_MonsterIcon_Slime_Fire_01.png

The icons the online CDN is missing are listed in ../data/missing-icons.json
(377 entries as of the last check). Grab them from a community asset pack or an
extracted game client and drop them in — the site will pick them up instantly.

(Characters/weapons/artifacts already load from the CDN; only files placed here
that match a real icon name are ever used.)
